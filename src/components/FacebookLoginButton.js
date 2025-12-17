import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function FacebookLoginButton({ onSuccess }) {
  const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const appId = process.env.REACT_APP_FACEBOOK_APP_ID || '';
  const { fetchMe } = useAuth();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!appId) return;
    // load Facebook SDK
    if (window.FB) {
      setLoaded(true);
      return;
    }
    window.fbAsyncInit = function () {
      window.FB.init({
        appId: appId,
        cookie: true,
        xfbml: false,
        version: 'v16.0'
      });
      // mark initialized so callers know FB.init completed
      window._fbInitialized = true;
      setLoaded(true);
    };

    const id = 'facebook-jssdk';
    if (document.getElementById(id)) return;
    const script = document.createElement('script');
    script.id = id;
    script.src = 'https://connect.facebook.net/en_US/sdk.js';
    document.body.appendChild(script);
  }, [appId]);

  const handleFBLogin = () => {
    // Enforce HTTPS for FB.login except on localhost (Facebook requires https)
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (window.location.protocol !== 'https:' && !isLocal) {
      toast.error('Facebook login requires HTTPS. Use https or run via ngrok/localhost.');
      return;
    }

    if (!loaded || !window.FB) {
      toast.error('Facebook SDK chưa sẵn sàng');
      return;
    }

    // If FB.init may not have completed yet, wait a short time for initialization
    const waitForInit = (timeout = 3000) => new Promise((resolve) => {
      const start = Date.now();
      const tick = () => {
        if (window._fbInitialized) return resolve(true);
        if (Date.now() - start > timeout) return resolve(false);
        setTimeout(tick, 100);
      };
      tick();
    });

    (async () => {
      const inited = await waitForInit(3000);
      if (!inited) {
        toast.error('Facebook SDK chưa khởi tạo xong, hãy thử lại sau');
        return;
      }
      window.FB.login((response) => {
      if (!response || !response.authResponse) {
        toast.error('Đăng nhập Facebook bị hủy hoặc thất bại');
        return;
      }
      const accessToken = response.authResponse.accessToken;

      // run async work in an IIFE so we don't pass an async function to FB.login
      (async () => {
        try {
          const res = await axios.post(`${API}/api/auth/facebook`, { accessToken });
          if (res.status === 200 && res.data.token) {
            localStorage.setItem('token', res.data.token);
            if (res.data.user) localStorage.setItem('user', JSON.stringify(res.data.user));
            await fetchMe();
            toast.success('Đăng nhập bằng Facebook thành công');
            if (onSuccess) onSuccess(res.data.user);
          } else {
            toast.error('Đăng nhập Facebook thất bại');
          }
        } catch (err) {
          console.error('FacebookLoginButton error', err && err.message);
          toast.error('Đăng nhập Facebook thất bại');
        }
      })();
    }, { scope: 'email,public_profile' });
    })();
  };

  return (
    <button className="btn btn-social facebook" onClick={handleFBLogin} disabled={!appId}>
      {/* simple icon can be handled by existing CSS */}
      Đăng nhập với Facebook
    </button>
  );
}
