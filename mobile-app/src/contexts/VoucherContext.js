import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../config/api';

const VoucherContext = createContext();

export const useVoucher = () => {
  const context = useContext(VoucherContext);
  if (!context) {
    throw new Error('useVoucher must be used within a VoucherProvider');
  }
  return context;
};

export const VoucherProvider = ({ children }) => {
  const [vouchers, setVouchers] = useState([]);
  const [exchangeHistory, setExchangeHistory] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadVouchers();
    loadExchangeHistory();
  }, []);

  const loadVouchers = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('/api/vouchers');
      const data = response.data || {};
      const list = Array.isArray(data) ? data : (data.items || []);
      const mapped = list.map(v => ({
        id: v._id || v.id,
        title: v.title,
        name: v.title,
        description: v.description,
        quantity: v.quantity ?? v.available ?? 0,
        available: v.available ?? v.quantity ?? 0,
        status: v.status,
        expiry: v.expiry || v.createdAt,
        validUntil: v.expiry || v.createdAt,
        image: (v.images && v.images.length) ? v.images[0] : '',
        images: v.images || [],
        points: v.pointsRequired ?? v.points ?? 0,
        business: v.businessId ? (v.businessId.companyName || v.businessId.name || '') : '',
        raw: v
      }));
      setVouchers(mapped);
    } catch (err) {
      console.error('Failed to load vouchers', err);
    } finally {
      setLoading(false);
    }
  };

  const loadExchangeHistory = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) return;
      
      const response = await axiosInstance.get('/api/vouchers/history/me');
      const hist = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      setExchangeHistory(hist.map(h => ({
        id: h._id,
        voucherId: h.voucherId ? h.voucherId._id : h.voucherId,
        voucherName: h.voucherId ? (h.voucherId.title || '') : '',
        code: h.code,
        createdAt: h.createdAt,
        pointsUsed: h.pointsUsed || 0
      })));
    } catch (err) {
      console.error('Failed to load exchange history', err);
    }
  };

  const exchangeVoucher = async (voucherId) => {
    try {
      const response = await axiosInstance.post('/api/vouchers/exchange', { voucherId });
      const data = response.data;

      // Update local vouchers list: decrement quantity
      setVouchers(prev => prev.map(v => 
        v.id === voucherId 
          ? { ...v, available: (v.available || v.quantity || 0) - 1 } 
          : v
      ));

      // Append to history
      setExchangeHistory(prev => [{
        id: Date.now(),
        voucherId,
        voucherName: data.voucherName || '',
        code: data.code,
        createdAt: new Date().toISOString(),
        pointsUsed: data.pointsUsed || 0
      }, ...prev]);

      return { 
        success: true, 
        code: data.code, 
        remainingPoints: data.remainingPoints, 
        pointsUsed: data.pointsUsed || 0 
      };
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Đổi voucher thất bại';
      return { success: false, error: errorMessage };
    }
  };

  const createVoucher = (voucherData) => {
    const newVoucher = { id: Date.now().toString(), ...voucherData };
    setVouchers(prev => [...prev, newVoucher]);
    return newVoucher;
  };

  const updateVoucher = (id, updates) => {
    setVouchers(prev => prev.map(v => v.id === id ? { ...v, ...updates } : v));
  };

  const deleteVoucher = (id) => {
    setVouchers(prev => prev.filter(v => v.id !== id));
  };

  const getVoucherById = (id) => {
    return vouchers.find(voucher => voucher.id === id);
  };

  const getBusinessById = (id) => {
    return businesses.find(business => business.id === id);
  };

  const value = {
    vouchers,
    exchangeHistory,
    businesses,
    loading,
    exchangeVoucher,
    createVoucher,
    updateVoucher,
    deleteVoucher,
    getVoucherById,
    getBusinessById,
    loadVouchers,
    loadExchangeHistory,
  };

  return (
    <VoucherContext.Provider value={value}>
      {children}
    </VoucherContext.Provider>
  );
};
