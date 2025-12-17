import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function GoogleLoginButton({ onSuccess }) {
  const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const { fetchMe } = useAuth();

  return (
    <GoogleLogin
      onSuccess={async (credentialResponse) => {
        try {
          const idToken = credentialResponse?.credential;
          if (!idToken) throw new Error('Missing credential');
          const res = await axios.post(`${API}/api/auth/google`, { idToken });
          if (res.status === 200 && res.data.token) {
            localStorage.setItem('token', res.data.token);
            if (res.data.user) {
              localStorage.setItem('user', JSON.stringify(res.data.user));
            }
            // fetch fresh user
            await fetchMe();
            toast.success('Đăng nhập bằng Google thành công');
            if (onSuccess) onSuccess(res.data.user);
          } else {
            toast.error('Đăng nhập Google thất bại');
          }
        } catch (err) {
          console.error('GoogleLoginButton error', err && err.message);
          toast.error('Đăng nhập bằng Google thất bại');
        }
      }}
      onError={() => {
        toast.error('Đăng nhập bằng Google thất bại');
      }}
    />
  );
}
