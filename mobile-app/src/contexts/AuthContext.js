import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../config/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const userData = await fetchMe();
        if (userData) {
          const normalized = normalizeUser(userData);
          setUser(normalized);
          await AsyncStorage.setItem('user', JSON.stringify(normalized));
        }
      } else {
        // Fallback to stored user
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            setUser(normalizeUser(parsed));
          } catch (err) {
            console.warn('Invalid stored user');
          }
        }
      }
    } catch (error) {
      console.error('Init auth error:', error);
    } finally {
      setLoading(false);
    }
  };

  const normalizeUser = (userData) => {
    const normalized = { ...userData };
    if (normalized.type && !normalized.role) normalized.role = normalized.type;
    if (normalized.role && !normalized.type) normalized.type = normalized.role;
    return normalized;
  };

  const fetchMe = async () => {
    try {
      const response = await axiosInstance.get('/api/users/me');
      const userData = normalizeUser(response.data);
      setUser(userData);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      return userData;
    } catch (error) {
      console.error('Fetch me error:', error);
      return null;
    }
  };

  const login = async (email, password, userType) => {
    try {
      const requestedRole = userType === 'user' ? 'citizen' : userType;
      const response = await axiosInstance.post('/api/auth/login', {
        email,
        password,
        role: requestedRole,
      });

      if (response.data.token) {
        await AsyncStorage.setItem('token', response.data.token);
      }
      if (response.data.user) {
        const normalized = normalizeUser(response.data.user);
        setUser(normalized);
        await AsyncStorage.setItem('user', JSON.stringify(normalized));
      }
      return { success: true, user: response.data.user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      return { success: false, error: errorMessage };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axiosInstance.post('/api/auth/register', userData);
      
      if (response.data.token) {
        await AsyncStorage.setItem('token', response.data.token);
      }
      if (response.data.user) {
        const normalized = normalizeUser(response.data.user);
        setUser(normalized);
        await AsyncStorage.setItem('user', JSON.stringify(normalized));
      }
      return { success: true, user: response.data.user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Registration failed';
      const errors = error.response?.data?.errors;
      return { success: false, error: errorMessage, errors };
    }
  };

  const logout = async () => {
    try {
      setUser(null);
      await AsyncStorage.multiRemove(['token', 'user']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const saveProfile = async (updates) => {
    try {
      const response = await axiosInstance.put('/api/users/me', updates);
      const userData = normalizeUser(response.data);
      setUser(userData);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      return { success: true, user: userData };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Update failed';
      const errors = error.response?.data?.errors;
      return { success: false, error: errorMessage, errors };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const response = await axiosInstance.post('/api/users/me/change-password', {
        currentPassword,
        newPassword,
      });
      return { success: true, message: response.data.message };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Change password failed';
      return { success: false, error: errorMessage };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const response = await axiosInstance.post('/api/auth/forgot-password', { email });
      return { success: true, data: response.data };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Request failed';
      return { success: false, error: errorMessage };
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      const response = await axiosInstance.post('/api/auth/reset-password', {
        token,
        newPassword,
      });
      if (response.data.token) {
        await AsyncStorage.setItem('token', response.data.token);
      }
      if (response.data.user) {
        const normalized = normalizeUser(response.data.user);
        setUser(normalized);
        await AsyncStorage.setItem('user', JSON.stringify(normalized));
      }
      return { success: true, data: response.data };
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Reset failed';
      return { success: false, error: errorMessage };
    }
  };

  const updateUser = async (updatedData) => {
    const updatedUser = { ...user, ...updatedData };
    const normalized = normalizeUser(updatedUser);
    setUser(normalized);
    await AsyncStorage.setItem('user', JSON.stringify(normalized));
  };

  const addPoints = (points) => {
    if (user && user.role === 'citizen') {
      const updatedUser = { ...user, points: (user.points || 0) + points };
      const normalized = normalizeUser(updatedUser);
      setUser(normalized);
      AsyncStorage.setItem('user', JSON.stringify(normalized));
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    fetchMe,
    updateUser,
    saveProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    addPoints,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
