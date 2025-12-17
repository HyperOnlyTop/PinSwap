import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import './ImageStats.css';

const ImageStats = () => {
  const { user } = useAuth();
  const token = localStorage.getItem('token');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && token) {
      fetchImageStats();
    }
  }, [user, token]);

  const fetchImageStats = async () => {
    try {
      setLoading(true);
      const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const res = await fetch(`${API}/api/scan/image-stats`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Lỗi khi tải thống kê');
      }
      
      const data = await res.json();
      console.log('Stats data:', data);
      setStats(data);
    } catch (err) {
      console.error('Fetch stats error:', err);
      toast.error('Không thể tải thống kê ảnh: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="image-stats">
        <div className="container">
          <div className="text-center">
            <h2>Vui lòng đăng nhập để xem thống kê</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="image-stats">
      <div className="container">
        <div className="page-header">
          <h1>Thống kê ảnh</h1>
          <p>Xem lịch sử ảnh được thu gom của bạn</p>
        </div>

        {loading ? (
          <div className="text-center">
            <p>Đang tải thống kê...</p>
          </div>
        ) : stats ? (
          <>
            <div className="stats-overview">
              <div className="stat-card">
                <div className="stat-value">{stats.totalImages || 0}</div>
                <div className="stat-label">Tổng ảnh được gửi</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{stats.uniqueImages || 0}</div>
                <div className="stat-label">Ảnh duy nhất</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{stats.duplicateCount || 0}</div>
                <div className="stat-label">Ảnh bị từ chối (trùng lặp)</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {stats.totalImages > 0 
                    ? ((stats.duplicateCount || 0) / stats.totalImages * 100).toFixed(1) 
                    : '0'
                  }%
                </div>
                <div className="stat-label">Tỷ lệ trùng lặp</div>
              </div>
            </div>

            {stats.imageHistory && stats.imageHistory.length > 0 && (
              <div className="image-history">
                <h2>Lịch sử ảnh gửi lên</h2>
                <div className="history-table">
                  <div className="table-header">
                    <div className="col col-date">Ngày giờ</div>
                    <div className="col col-status">Trạng thái</div>
                    <div className="col col-hash">Mã hash</div>
                  </div>
                  {stats.imageHistory.map((item, idx) => (
                    <div key={idx} className="table-row">
                      <div className="col col-date">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </div>
                      <div className="col col-status">
                        <span className={`badge badge-${item.isDuplicate ? 'danger' : 'success'}`}>
                          {item.isDuplicate ? '❌ Trùng lặp' : '✓ Chấp nhận'}
                        </span>
                      </div>
                      <div className="col col-hash">
                        <code>{item.hash.substring(0, 16)}...</code>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="stats-info">
              <h3>ℹ️ Về hệ thống kiểm tra trùng lặp</h3>
              <ul>
                <li>Hệ thống sử dụng thuật toán SHA256 để tạo dấu vân tay duy nhất cho mỗi ảnh</li>
                <li>Nếu ảnh đã được sử dụng trước đó, nó sẽ bị từ chối tự động</li>
                <li>Điều này giúp đảm bảo tính trung thực trong quá trình thu gom pin</li>
                <li>Bạn có thể chụp ảnh mới hoặc chọn ảnh khác để tiếp tục</li>
              </ul>
            </div>

            <div className="stats-actions">
              <button 
                className="btn btn-secondary" 
                onClick={fetchImageStats}
              >
                🔄 Làm mới dữ liệu
              </button>
            </div>
          </>
        ) : (
          <div className="text-center">
            <p>Không có dữ liệu thống kê</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageStats;
