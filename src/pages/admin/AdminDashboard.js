
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { FaUsers, FaBuilding, FaRecycle, FaGift, FaChartBar, FaCog, FaComments, FaCalendarAlt, FaEdit } from 'react-icons/fa';
import EventsAdmin from './EventsAdmin';
import LocationsAdmin from './LocationsAdmin';
import NewsAdmin from './NewsAdmin';
import DashboardOverview from './tabs/DashboardOverview';
import UsersTab from './tabs/UsersTab';
import BusinessesTab from './tabs/BusinessesTab';
import FormsTab from './tabs/FormsTab';
import CollectionsTab from './tabs/CollectionsTab';
import VouchersTab from './tabs/VouchersTab';
import ManualApprovalTab from './tabs/ManualApprovalTab';
import FeedbackTab from './tabs/FeedbackTab';
import './AdminDashboard.css';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [usersCache, setUsersCache] = useState({});

  const token = useMemo(() => (typeof window !== 'undefined' ? localStorage.getItem('token') : null), []);

  useEffect(() => {
    if (activeTab === 'feedback') {
      // preload cache for feedback to avoid flicker if token missing
      setUsersCache((prev) => ({ ...prev }));
    }
  }, [activeTab]);

  const cacheUserName = (id, name) => {
    if (!id) return;
    setUsersCache((prev) => ({ ...prev, [id]: name }));
  };

  const fetchAndCacheUser = async (id) => {
    if (!id) return;
    const key = String(id);
    if (usersCache[key]) return;
    try {
      const res = await fetch(`${API}/api/users/${key}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const u = await res.json();
      if (u && (u.name || u.email)) cacheUserName(key, u.name || u.email || key);
    } catch (err) {
      // ignore
    }
  };

  const displayUser = (userRef) => {
    if (!userRef) return 'Khách';
    if (typeof userRef === 'string' || typeof userRef === 'number') {
      const id = String(userRef);
      if (!usersCache[id]) fetchAndCacheUser(id);
      return usersCache[id] || id;
    }
    if (userRef.name) return userRef.name;
    if (userRef.email) return userRef.email;
    if (userRef._id) {
      const id = String(userRef._id);
      if (!usersCache[id]) fetchAndCacheUser(id);
      return usersCache[id] || id;
    }
    return 'Khách';
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="admin-dashboard">
        <div className="container">
          <div className="text-center">
            <h2>Bạn không có quyền truy cập trang này</h2>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', name: 'Tổng quan', icon: <FaChartBar /> },
    { id: 'users', name: 'Người dùng', icon: <FaUsers /> },
    { id: 'businesses', name: 'Doanh nghiệp', icon: <FaBuilding /> },
    { id: 'forms', name: 'Forms', icon: <FaEdit /> },
    { id: 'news', name: 'Tin tức', icon: <FaChartBar /> },
    { id: 'events', name: 'Sự kiện', icon: <FaCalendarAlt /> },
    { id: 'collections', name: 'Thu gom pin', icon: <FaRecycle /> },
    { id: 'manual-approval', name: 'Duyệt thủ công', icon: <FaEdit /> },
    { id: 'locations', name: 'Điểm thu gom', icon: <FaRecycle /> },
    { id: 'vouchers', name: 'Voucher', icon: <FaGift /> },
    { id: 'feedback', name: 'Phản hồi', icon: <FaComments /> },
    { id: 'settings', name: 'Cài đặt', icon: <FaCog /> },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardOverview token={token} />;
      case 'users':
        return <UsersTab token={token} />;
      case 'businesses':
        return <BusinessesTab token={token} />;
      case 'forms':
        return <FormsTab token={token} />;
      case 'news':
        return <NewsAdmin />;
      case 'events':
        return <EventsAdmin />;
      case 'collections':
        return <CollectionsTab token={token} />;
      case 'manual-approval':
        return <ManualApprovalTab token={token} />;
      case 'locations':
        return <LocationsAdmin />;
      case 'vouchers':
        return <VouchersTab token={token} />;
      case 'feedback':
        return <FeedbackTab token={token} displayUser={displayUser} />;
      default:
        return null;
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="container">
        <div className="page-header">
          <h1>Admin Dashboard</h1>
          <p>Quản lý hệ thống Pin Swap</p>
        </div>

        <div className="admin-content">
          <div className="admin-sidebar">
            <div className="sidebar-header">
              <h3>Quản lý</h3>
            </div>
            <nav className="sidebar-nav">
              {tabs.map((tab) => (
                <button key={tab.id} className={`nav-item ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
                  {tab.icon}
                  <span>{tab.name}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="admin-main">
            {renderTab()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
