import React, { useEffect, useState } from 'react';
import { FaUsers, FaBuilding, FaRecycle, FaGift, FaEdit, FaTrash } from 'react-icons/fa';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DashboardOverview = ({ token }) => {
  const [stats, setStats] = useState({ totalUsers: 0, totalBusinesses: 0, totalLocations: 0, totalNews: 0, totalPoints: 0 });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentCollections, setRecentCollections] = useState([]);

  useEffect(() => {
    loadAdminData();
     // eslint-disable-next-line
  }, []);

  const loadAdminData = async () => {
    try {
      const [sRes, usersRes, businessesRes] = await Promise.all([
        fetch(`${API}/api/admin/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/admin/users?limit=10`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/admin/businesses?pending=true`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (sRes.ok) setStats(await sRes.json());
      if (usersRes.ok) {
        const u = await usersRes.json();
        setRecentUsers(u.users || []);
      }
      if (businessesRes.ok) {
        const b = await businessesRes.json();
        // pending businesses not shown here but kept fetch to keep parity
      }

      try {
        const recentRes = await fetch(`${API}/api/admin/recent-collections`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (recentRes.ok) {
          const json = await recentRes.json();
          setRecentCollections((json.items || []).map((row, idx) => ({
            id: idx + '_' + (row.date || ''),
            user: row.user,
            pinType: row.pinType,
            quantity: row.quantity,
            points: row.points,
            date: row.date ? row.date.slice(0, 10) : '',
          })));
        } else setRecentCollections([]);
      } catch (err) {
        setRecentCollections([]);
      }
    } catch (err) {
      console.error('load admin dashboard', err);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ color: '#fff', fontSize: '3.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, background: 'rgba(52,152,219,0.18)', borderRadius: '50%' }}>
            <FaUsers />
          </div>
          <div className="stat-content">
            <h3>{(stats.totalUsers || 0).toLocaleString()}</h3>
            <p>Tổng người dùng</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ color: '#fff', fontSize: '3.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, background: 'rgba(39,174,96,0.18)', borderRadius: '50%' }}>
            <FaBuilding />
          </div>
          <div className="stat-content">
            <h3>{stats.totalBusinesses || 0}</h3>
            <p>Doanh nghiệp</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ color: '#fff', fontSize: '3.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, background: 'rgba(243,156,18,0.18)', borderRadius: '50%' }}>
            <FaRecycle />
          </div>
          <div className="stat-content">
            <h3>{(stats.totalLocations || 0).toLocaleString()}</h3>
            <p>Pin đã thu gom</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ color: '#fff', fontSize: '3.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, background: 'rgba(211,84,0,0.18)', borderRadius: '50%' }}>
            <FaGift />
          </div>
          <div className="stat-content">
            <h3>{stats.totalNews || 0}</h3>
            <p>Tin tức</p>
          </div>
        </div>
      </div>

      <div className="activity-section">
        <div className="activity-card">
          <h3>Người dùng mới</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Email</th>
                  <th>Loại</th>
                  <th>Ngày tham gia</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.map((u) => (
                  <tr key={u._id || u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`type-badge ${u.role || u.type}`}>
                        {u.role === 'citizen' || u.type === 'user' ? 'Người dân' : (u.role === 'business' ? 'Doanh nghiệp' : u.role)}
                      </span>
                    </td>
                    <td>{(u.createdAt || u.joinDate || '').slice(0, 10)}</td>
                    <td>
                      <span className={`status-badge ${u.status || 'active'}`}>
                        {(u.status === 'active' || u.status === undefined) ? 'Hoạt động' : u.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-icon edit" title="Chỉnh sửa">
                          <FaEdit />
                        </button>
                        {(u.status === 'locked') ? (
                          <button className="btn-icon unlock" title="Mở khóa">
                            🔓
                          </button>
                        ) : (
                          <button className="btn-icon lock" title="Khóa tài khoản">
                            🔒
                          </button>
                        )}
                        <button className="btn-icon delete" title="Xóa">
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="activity-card">
          <h3>Thu gom pin gần đây</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Loại pin</th>
                  <th>Số lượng</th>
                  <th>Điểm</th>
                  <th>Ngày</th>
                </tr>
              </thead>
              <tbody>
                {recentCollections.map((collection) => (
                  <tr key={collection.id}>
                    <td>{collection.user}</td>
                    <td>{collection.pinType}</td>
                    <td>{collection.quantity}</td>
                    <td>{collection.points}</td>
                    <td>{collection.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
