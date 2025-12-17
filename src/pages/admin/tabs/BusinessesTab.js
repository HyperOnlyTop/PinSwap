import React, { useEffect, useState } from 'react';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const defaultBusinessForm = { userId: '', companyName: '', taxCode: '', verified: false };

const BusinessesTab = ({ token }) => {
  const [businessForm, setBusinessForm] = useState(defaultBusinessForm);
  const [editingBusinessId, setEditingBusinessId] = useState(null);
  const [businessesList, setBusinessesList] = useState([]);
  const [businessesPage, setBusinessesPage] = useState(1);
  const [businessesLimit, setBusinessesLimit] = useState(10);
  const [businessesTotal, setBusinessesTotal] = useState(0);
  const [businessesSearch, setBusinessesSearch] = useState('');
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);

  useEffect(() => {
    loadBusinessesPage(1, businessesLimit, businessesSearch);
   
  }, []);

  const handleEditBusiness = (b) => {
    setEditingBusinessId(b._id);
    setBusinessForm({
      userId: b.userId?._id || b.userId || '',
      companyName: b.companyName || '',
      taxCode: b.taxCode || '',
      verified: !!b.verified,
    });
  };

  const handleCancelEditBusiness = () => {
    setEditingBusinessId(null);
    setBusinessForm(defaultBusinessForm);
  };

  const loadBusinessesPage = async (page = 1, limit = businessesLimit, search = businessesSearch) => {
    setLoadingBusinesses(true);
    try {
      if (!token) {
        alert('Không có token. Vui lòng đăng nhập lại.');
        setBusinessesList([]);
        setBusinessesTotal(0);
        return;
      }
      const q = `?page=${page}&limit=${limit}` + (search ? `&search=${encodeURIComponent(search)}` : '');
      const res = await fetch(`${API}/api/admin/businesses${q}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        let text = '';
        try {
          text = await res.text();
        } catch (e) {
          // ignore
        }
        console.error('loadBusinessesPage bad response', res.status, text);
        alert('Lỗi khi tải danh sách doanh nghiệp: ' + (res.status || ''));
        setBusinessesList([]);
        setBusinessesTotal(0);
        return;
      }
      const data = await res.json();
      let items = data.businesses || (Array.isArray(data) ? data : []);
      if (search && items.length > 0) {
        const s = search.toLowerCase();
        const filtered = items.filter((it) => ((it.companyName || '') + ' ' + (it.userId?.name || '') + ' ' + (it.userId?.email || '')).toLowerCase().includes(s));
        if (filtered.length > 0) items = filtered;
      }
      setBusinessesList(items);
      setBusinessesTotal(data.total || items.length);
      setBusinessesPage(data.page || page);
      setBusinessesLimit(data.limit || limit);
    } catch (err) {
      console.error('loadBusinessesPage', err);
      alert('Lỗi khi tải danh sách doanh nghiệp');
      setBusinessesList([]);
      setBusinessesTotal(0);
    } finally {
      setLoadingBusinesses(false);
    }
  };

  const submitBusiness = async (e) => {
    e && e.preventDefault();
    try {
      const method = editingBusinessId ? 'PUT' : 'POST';
      const url = editingBusinessId ? `${API}/api/admin/businesses/${editingBusinessId}` : `${API}/api/admin/businesses`;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(businessForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadBusinessesPage(businessesPage, businessesLimit, businessesSearch);
      handleCancelEditBusiness();
    } catch (err) {
      console.error('submitBusiness', err);
      alert(err.message || 'Lỗi');
    }
  };

  const deleteBusiness = async (id) => {
    if (!confirm('Xác nhận xóa doanh nghiệp này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/businesses/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadBusinessesPage(businessesPage, businessesLimit, businessesSearch);
    } catch (err) {
      console.error('deleteBusiness', err);
      alert(err.message || 'Lỗi');
    }
  };

  const approveBusinessNow = async (id) => {
    try {
      const res = await fetch(`${API}/api/admin/businesses/${id}/approve`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadBusinessesPage(businessesPage, businessesLimit, businessesSearch);
    } catch (err) {
      console.error('approveBusinessNow', err);
      alert(err.message || 'Lỗi');
    }
  };

  const lockBusiness = async (id) => {
    if (!confirm('Bạn có chắc muốn khóa doanh nghiệp này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/businesses/${id}/lock`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadBusinessesPage(businessesPage, businessesLimit, businessesSearch);
      alert('Đã khóa doanh nghiệp thành công');
    } catch (err) {
      console.error('lockBusiness', err);
      alert(err.message || 'Lỗi');
    }
  };

  const unlockBusiness = async (id) => {
    try {
      const res = await fetch(`${API}/api/admin/businesses/${id}/unlock`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadBusinessesPage(businessesPage, businessesLimit, businessesSearch);
      alert('Đã mở khóa doanh nghiệp thành công');
    } catch (err) {
      console.error('unlockBusiness', err);
      alert(err.message || 'Lỗi');
    }
  };

  const pageCount = Math.max(1, Math.ceil(businessesTotal / businessesLimit));

  return (
    <div className="businesses-content" style={{ display: 'flex', gap: 20 }}>
      <div style={{ flex: 2 }}>
        <div className="content-header">
          <h2>Quản lý doanh nghiệp</h2>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              placeholder="Tìm theo tên hoặc email người liên hệ"
              value={businessesSearch}
              onChange={(e) => setBusinessesSearch(e.target.value)}
              className="form-input"
              style={{ width: 300 }}
            />
            <button className="btn btn-outline" onClick={() => loadBusinessesPage(1, businessesLimit, businessesSearch)} style={{ padding: '8px 12px' }} disabled={loadingBusinesses}>
              {loadingBusinesses ? 'Đang tải...' : 'Tìm'}
            </button>
            <button className="btn btn-primary" onClick={() => { handleCancelEditBusiness(); setBusinessesSearch(''); loadBusinessesPage(1, businessesLimit, ''); }}>
              <FaPlus /> Thêm doanh nghiệp
            </button>
          </div>
        </div>

        <div className="pending-section">
          <h3>Doanh nghiệp</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên doanh nghiệp</th>
                  <th>Người liên hệ</th>
                  <th>Mã số thuế</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {businessesList.map((business) => (
                  <tr key={business._id || business.id}>
                    <td>{business.companyName}</td>
                    <td>{business.userId ? (business.userId.name || business.userId.email) : ''}</td>
                    <td>{business.taxCode}</td>
                    <td>
                      <span className={`status-badge ${business.verified ? 'active' : 'pending'}`}>{business.verified ? 'Đã duyệt' : 'Chờ duyệt'}</span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        {!business.verified && <button className="btn btn-success btn-sm" onClick={() => approveBusinessNow(business._id)}>Duyệt</button>}
                        <button className="btn btn-outline btn-sm" onClick={() => handleEditBusiness(business)} style={{ marginLeft: 8 }}><FaEdit /></button>
                        {business.verified ? (
                          <button className="btn btn-warning btn-sm" onClick={() => lockBusiness(business._id)} style={{ marginLeft: 8 }} title="Khóa">🔒</button>
                        ) : (
                          <button className="btn btn-success btn-sm" onClick={() => unlockBusiness(business._id)} style={{ marginLeft: 8 }} title="Mở khóa">🔓</button>
                        )}
                        <button className="btn btn-danger btn-sm" onClick={() => deleteBusiness(business._id)} style={{ marginLeft: 8 }}><FaTrash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
            <div>Hiển thị trang {businessesPage} / {pageCount}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select value={businessesLimit} onChange={(e) => { const l = Number(e.target.value); setBusinessesLimit(l); loadBusinessesPage(1, l, businessesSearch); }} className="form-input" style={{ width: 88 }}>
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <button className="btn btn-outline" onClick={() => { if (businessesPage <= 1) return; loadBusinessesPage(businessesPage - 1, businessesLimit, businessesSearch); }} disabled={businessesPage <= 1}>Trước</button>
              <button className="btn btn-outline" onClick={() => { if (businessesPage >= pageCount) return; loadBusinessesPage(businessesPage + 1, businessesLimit, businessesSearch); }} disabled={businessesPage >= pageCount}>Tiếp</button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <div className="settings-card">
          <h3>{editingBusinessId ? 'Chỉnh sửa doanh nghiệp' : 'Thêm doanh nghiệp mới'}</h3>
          <form onSubmit={submitBusiness}>
            <div className="form-group">
              <label>User ID (tùy chọn)</label>
              <input className="form-input" value={businessForm.userId} onChange={(e) => setBusinessForm({ ...businessForm, userId: e.target.value })} placeholder="ObjectId của user (nếu có)" />
            </div>
            <div className="form-group">
              <label>Tên công ty</label>
              <input className="form-input" value={businessForm.companyName} onChange={(e) => setBusinessForm({ ...businessForm, companyName: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Mã số thuế</label>
              <input className="form-input" value={businessForm.taxCode} onChange={(e) => setBusinessForm({ ...businessForm, taxCode: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>
                <input type="checkbox" checked={businessForm.verified} onChange={(e) => setBusinessForm({ ...businessForm, verified: e.target.checked })} /> Đã duyệt
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-success">{editingBusinessId ? 'Lưu' : 'Tạo'}</button>
              {editingBusinessId && <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={handleCancelEditBusiness}>Hủy</button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BusinessesTab;
