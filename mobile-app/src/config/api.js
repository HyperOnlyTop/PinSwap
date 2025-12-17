import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API base URL selection: prefer env variable `REACT_NATIVE_API_URL`, fallback to local dev IP when __DEV__
const ENV_API = process.env.REACT_NATIVE_API_URL || process.env.API_BASE_URL;
const DEV_FALLBACK = 'http://192.168.1.4:5000';
const API_BASE_URL = ENV_API || (__DEV__ ? DEV_FALLBACK : 'https://your-production-api.com');

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - thêm token vào header
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - xử lý lỗi
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response) {
      // Xử lý lỗi 403 (locked account)
      if (error.response.status === 403) {
        const message = error.response.data?.message || '';
        if (message.includes('khóa') || message.includes('locked') || message.includes('Locked')) {
          // Xóa token và user data
          await AsyncStorage.multiRemove(['token', 'user']);
          // Có thể navigate đến login screen ở đây nếu cần
        }
      }
      // Xử lý lỗi 401 (unauthorized)
      if (error.response.status === 401) {
        await AsyncStorage.multiRemove(['token', 'user']);
        // Provide clearer log for debugging
        console.warn('API 401 Unauthorized - token removed');
      }
      // Attach friendly message for UI
      error.userMessage = error.response.data?.message || `API error ${error.response.status}`;
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
export { API_BASE_URL };
