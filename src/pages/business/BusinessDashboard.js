import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import './BusinessDashboard.css';

const BusinessDashboard = () => {
  const { user, fetchMe } = useAuth();
  const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const [activeTab, setActiveTab] = useState('vouchers');
  const [businessVerified, setBusinessVerified] = useState(true);

  // Vouchers
  const [vouchers, setVouchers] = useState([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [voucherForm, setVoucherForm] = useState({ title: '', description: '', expiry: '', images: '', quantity: 0, pointsRequired: 0, status: 'active', discount: 0 });
  const [editingVoucherId, setEditingVoucherId] = useState(null);
  const [voucherImages, setVoucherImages] = useState([]);

  // Manual approvals
  const [pendingCollections, setPendingCollections] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);

  // Stats
  const [stats, setStats] = useState({ totalCollections: 0, totalPins: 0, totalPoints: 0 });

  useEffect(() => {
    if (!user || user.role !== 'business') return;
    if (activeTab === 'vouchers') loadVouchers();
    if (activeTab === 'manual') loadPendingCollections();
    if (activeTab === 'stats') loadStats();
  }, [activeTab, user]);

  const loadVouchers = async () => {
    setLoadingVouchers(true);
    try {
      const res = await fetch(`${API}/api/business/vouchers`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 404) {
        setVouchers([]);
        setBusinessVerified(false);
        return;
      }
      if (res.status === 403) {
        // business not verified or forbidden
        setVouchers([]);
        setBusinessVerified(false);
        return;
      }
      if (!res.ok) { setVouchers([]); return; }
      const json = await res.json();
      setVouchers(json.vouchers || []);
    } catch (err) {
      console.error('loadVouchers', err);
      setVouchers([]);
    } finally { setLoadingVouchers(false); }
  };

  const handleEditVoucher = (v) => {
    setEditingVoucherId(v._id || v.id);
    setVoucherForm({ title: v.title || '', description: v.description || '', expiry: v.expiry ? (new Date(v.expiry)).toISOString().slice(0,10) : '', images: (v.images && v.images.length) ? v.images.join(', ') : '', quantity: v.quantity || 0, pointsRequired: v.pointsRequired || 0, status: v.status || 'active', discount: v.discount || 0 });
    setVoucherImages((v.images && v.images.length) ? v.images.slice() : []);
  };

  const handleCancelEditVoucher = () => { setEditingVoucherId(null); setVoucherForm({ title: '', description: '', expiry: '', images: '', quantity: 0, pointsRequired: 0, status: 'active', discount: 0 }); setVoucherImages([]); };

  const submitVoucher = async (e) => {
    e && e.preventDefault();
    try {
      const method = editingVoucherId ? 'PUT' : 'POST';
      const url = editingVoucherId ? `${API}/api/business/vouchers/${editingVoucherId}` : `${API}/api/business/vouchers`;
      const payload = { ...voucherForm };
      if (!payload.expiry) delete payload.expiry;
      payload.images = voucherImages.slice();
      payload.pointsRequired = Number(payload.pointsRequired) || 0;
      payload.quantity = Number(payload.quantity) || 0;
      payload.discount = typeof payload.discount !== 'undefined' ? Number(payload.discount) : undefined;
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadVouchers();
      handleCancelEditVoucher();
    } catch (err) {
      console.error('submitVoucher', err);
      alert(err.message || 'Lỗi');
    }
  };

  // Upload image file to backend and append returned URL to voucherImages
  const uploadImageFile = async (file) => {
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API}/api/uploads`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      if (data.url) setVoucherImages(prev => [...prev, data.url]);
    } catch (err) {
      console.error('uploadImageFile', err);
      alert('Upload ảnh thất bại');
    }
  };

  const handleFileInput = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    uploadImageFile(f);
    e.target.value = '';
  };

  const removeImage = (url) => { setVoucherImages(prev => prev.filter(u => u !== url)); };

  const deleteVoucher = async (id) => {
    if (!confirm('Xác nhận xóa voucher này?')) return;
    try {
      const res = await fetch(`${API}/api/business/vouchers/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadVouchers();
    } catch (err) {
      console.error('deleteVoucher', err);
      alert(err.message || 'Lỗi');
    }
  };

  const loadPendingCollections = async () => {
    setLoadingPending(true);
    try {
      // include both manual and scan pending collections for this business
      const res = await fetch(`${API}/api/business/collections?status=pending`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) { setPendingCollections([]); return; }
      const json = await res.json();
      setPendingCollections(json.items || []);
    } catch (err) {
      console.error('loadPendingCollections', err);
      setPendingCollections([]);
    } finally { setLoadingPending(false); }
  };

  const approveCollection = async (id) => {
    if (!confirm('Xác nhận duyệt yêu cầu này?')) return;
    try {
      const res = await fetch(`${API}/api/business/collections/${id}/business-approve`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Duyệt thất bại');
      // If backend completed the collection, try to refresh user's profile to reflect new points
      if (data.collection && data.collection.status === 'completed') {
        try { if (typeof fetchMe === 'function') await fetchMe(); } catch (e) { console.warn('fetchMe failed', e); }
        alert('Đã duyệt và cộng điểm cho người dùng');
      } else {
        alert('Đã duyệt thành công');
      }
      await loadPendingCollections();
    } catch (err) {
      alert(err.message || 'Lỗi');
    }
  };

  const loadStats = async () => {
    try {
      // fetch completed collections and summarize
      const res = await fetch(`${API}/api/business/collections?status=completed`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) { setStats({ totalCollections: 0, totalPins: 0, totalPoints: 0 }); return; }
      const json = await res.json();
      const items = json.items || [];
      let totalPins = 0; let totalPoints = 0; let totalCollections = items.length;
      items.forEach(it => { totalPoints += Number(it.totalPoints || 0); totalPins += Number(it.quantity || 0); });
      setStats({ totalCollections, totalPins, totalPoints });
    } catch (err) {
      console.error('loadStats', err);
      setStats({ totalCollections: 0, totalPins: 0, totalPoints: 0 });
    }
  };

  if (!user || user.role !== 'business') return <div style={{ padding: 24 }}>Bạn cần đăng nhập bằng tài khoản doanh nghiệp để xem trang này.</div>;

  return (
    <div className="business-dashboard">
      {!businessVerified && (
        <div style={{ padding: 16, background: '#fff3cd', border: '1px solid #ffeeba', marginBottom: 12 }}>
          <strong>Tài khoản doanh nghiệp chưa được duyệt.</strong>
          <div>Vui lòng chờ admin duyệt tài khoản doanh nghiệp để kích hoạt quyền quản lý.</div>
        </div>
      )}
      <div className="business-header"><h2>Business Dashboard</h2></div>
      <div className="business-tabs">
        <button className={activeTab==='vouchers'? 'active':''} onClick={() => setActiveTab('vouchers')}>Quản lý Voucher</button>
        <button className={activeTab==='manual'? 'active':''} onClick={() => setActiveTab('manual')}>Duyệt thủ công</button>
        <button className={activeTab==='stats'? 'active':''} onClick={() => setActiveTab('stats')}>Thống kê</button>
      </div>

      <div className="business-content">
        {businessVerified && activeTab === 'vouchers' && (
          <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>Vouchers</h3>
                <div>
                  <button className="btn btn-primary" onClick={() => handleCancelEditVoucher()}>Thêm voucher</button>
                </div>
              </div>
              {editingVoucherId !== null || voucherForm.title ? (
                <div style={{ marginTop: 12, padding: 12, border: '1px solid #ddd', borderRadius: 6 }}>
                  <h4>{editingVoucherId ? 'Chỉnh sửa voucher' : 'Thêm voucher mới'}</h4>
                  <form onSubmit={submitVoucher}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label>Tiêu đề</label>
                        <input className="form-input" value={voucherForm.title} onChange={e => setVoucherForm({ ...voucherForm, title: e.target.value })} required />
                      </div>
                      <div>
                        <label>Điểm yêu cầu</label>
                        <input className="form-input" type="number" value={voucherForm.pointsRequired || 0} onChange={e => setVoucherForm({ ...voucherForm, pointsRequired: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label>Mô tả</label>
                        <textarea className="form-input" value={voucherForm.description} onChange={e => setVoucherForm({ ...voucherForm, description: e.target.value })} />
                      </div>
                      <div>
                        <label>Giảm giá (%)</label>
                        <input className="form-input" type="number" value={voucherForm.discount || 0} onChange={e => setVoucherForm({ ...voucherForm, discount: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label>Hạn (ngày)</label>
                        <input className="form-input" type="date" value={voucherForm.expiry} onChange={e => setVoucherForm({ ...voucherForm, expiry: e.target.value })} />
                      </div>
                      <div>
                        <label>Số lượng</label>
                        <input className="form-input" type="number" value={voucherForm.quantity} onChange={e => setVoucherForm({ ...voucherForm, quantity: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label>Ảnh</label>
                        <input type="file" onChange={handleFileInput} />
                        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>{voucherImages.map(u => (
                          <div key={u} style={{ position: 'relative' }}>
                            <img src={u} alt="img" style={{ width: 80, height: 50, objectFit: 'cover' }} />
                            <button type="button" className="btn btn-danger" style={{ position: 'absolute', right: 0, top: 0 }} onClick={() => removeImage(u)}>x</button>
                          </div>
                        ))}</div>
                      </div>
                      <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8 }}>
                        <button className="btn btn-success" type="submit">{editingVoucherId ? 'Lưu' : 'Tạo'}</button>
                        {editingVoucherId && <button type="button" className="btn btn-secondary" onClick={handleCancelEditVoucher}>Hủy</button>}
                      </div>
                    </div>
                  </form>
                </div>
              ) : null}

              {loadingVouchers ? <div>Đang tải...</div> : (
                <table className="data-table" style={{ marginTop: 12 }}>
                  <thead><tr><th>Tiêu đề</th><th>Mô tả</th><th>Điểm</th><th>Hạn</th><th>Hành động</th></tr></thead>
                  <tbody>
                    {vouchers.map(v => (
                      <tr key={v._id}>
                        <td>{v.title}</td>
                        <td>{v.description}</td>
                        <td>{v.pointsRequired}</td>
                        <td>{v.expiry ? (new Date(v.expiry)).toISOString().slice(0,10) : '—'}</td>
                        <td>
                          <button className="btn" onClick={() => handleEditVoucher(v)}>Sửa</button>
                          <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={() => deleteVoucher(v._id || v.id)}>Xóa</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
          </div>
        )}

        {businessVerified && activeTab === 'manual' && (
          <div>
            <h3>Yêu cầu thu gom thủ công</h3>
            {loadingPending ? <div>Đang tải...</div> : (
              <table className="data-table">
                <thead><tr><th>Người gửi</th><th>Ảnh</th><th>Loại</th><th>Số lượng</th><th>Ngày</th><th>Hành động</th></tr></thead>
                <tbody>
                  {pendingCollections.map(c => (
                    <tr key={c._id}>
                      <td>{(c.user && (c.user.name || c.user.email)) || 'Ẩn danh'}</td>
                      <td>{(() => {
                        const photos = [];
                        if (c.photoUrl) photos.push(c.photoUrl);
                        if (Array.isArray(c.photos) && c.photos.length) photos.push(...c.photos);
                        const map = new Map();
                        photos.filter(Boolean).forEach((p) => {
                          try {
                            const u = new URL(p);
                            const key = `${u.origin}${u.pathname}`;
                            if (!map.has(key)) map.set(key, p);
                          } catch (e) {
                            const key = p.split('?')[0];
                            if (!map.has(key)) map.set(key, p);
                          }
                        });
                        const uniquePhotos = Array.from(map.values());
                        if (!uniquePhotos.length) return '—';
                        return (
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            {uniquePhotos.map((p, i) => (
                              <a key={i} href={p} target="_blank" rel="noopener noreferrer">
                                <img src={p} alt={`photo ${i+1}`} style={{ width: 80, height: 50, objectFit: 'cover' }} />
                              </a>
                            ))}
                          </div>
                        );
                      })()}</td>
                        <td>
                          {Array.isArray(c.items) && c.items.length ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {c.items.map((it, idx) => (
                                <div key={idx}>{(it.pinType || it.type || '—')} x{it.quantity || 0}{it.points ? ` (${it.points}đ)` : ''}</div>
                              ))}
                            </div>
                          ) : (c.pinType || '—')}
                        </td>
                        <td>{Array.isArray(c.items) && c.items.length ? c.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0) : (c.quantity || 0)}</td>
                      <td>{c.date ? (c.date.slice ? c.date.slice(0,10) : new Date(c.date).toISOString().slice(0,10)) : ''}</td>
                      <td>{c.status === 'completed' ? <span style={{ color: 'blue' }}>Đã cộng điểm</span> : (c.businessApproved ? <span style={{ color: 'green' }}>Đã duyệt</span> : <button className="btn" onClick={() => approveCollection(c._id)}>Duyệt</button>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {businessVerified && activeTab === 'stats' && (
          <div>
            <h3>Thống kê thu gom</h3>
            <div style={{ display: 'flex', gap: 24 }}>
              <div><strong>{stats.totalCollections}</strong><div>Số lần thu</div></div>
              <div><strong>{stats.totalPins}</strong><div>Tổng số pin</div></div>
              <div><strong>{stats.totalPoints}</strong><div>Tổng điểm</div></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BusinessDashboard;
