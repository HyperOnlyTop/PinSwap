import React, { useEffect, useState } from 'react';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const ManualApprovalTab = ({ token }) => {
  const [pendingManualCollections, setPendingManualCollections] = useState([]);
  const [loadingManualCollections, setLoadingManualCollections] = useState(false);
  const [manualError, setManualError] = useState('');
  const [manualPage, setManualPage] = useState(1);
  const [manualLimit] = useState(20);
  const [manualTotal, setManualTotal] = useState(0);

  useEffect(() => {
    loadPendingManualCollections(manualPage);
    // eslint-disable-next-line
  }, [manualPage]);

  const loadPendingManualCollections = async (page = 1) => {
    setLoadingManualCollections(true);
    setManualError('');
    try {
      // fetch pending collections (server-side paginated)
      const res = await fetch(`${API}/api/admin/collections?status=pending&page=${page}&limit=${manualLimit}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Không thể tải danh sách thu gom thủ công');
      const data = await res.json();
      setPendingManualCollections(Array.isArray(data.items) ? data.items : []);
      setManualTotal(Number(data.total) || 0);
      setManualPage(Number(data.page) || page);
    } catch (err) {
      setManualError(err.message || 'Lỗi tải danh sách');
      setPendingManualCollections([]);
    } finally {
      setLoadingManualCollections(false);
    }
  };

  const approveManualCollection = async (id) => {
    if (!window.confirm('Xác nhận duyệt lần thu gom này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/collections/${id}/admin-approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Duyệt thất bại');
      await loadPendingManualCollections();
      alert('Đã duyệt thành công!');
    } catch (err) {
      alert(err.message || 'Lỗi duyệt');
    }
  };

  const businessApproveManualCollection = async (id) => {
    if (!window.confirm('Doanh nghiệp xác nhận duyệt lần thu gom này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/collections/${id}/business-approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Duyệt thất bại');
      await loadPendingManualCollections();
      alert('Doanh nghiệp đã duyệt thành công!');
    } catch (err) {
      alert(err.message || 'Lỗi duyệt');
    }
  };

  const businessRejectManualCollection = async (id) => {
    if (!window.confirm('Doanh nghiệp xác nhận từ chối lần thu gom này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/collections/${id}/business-reject`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Từ chối thất bại');
      await loadPendingManualCollections();
      alert('Doanh nghiệp đã từ chối.');
    } catch (err) {
      alert(err.message || 'Lỗi từ chối');
    }
  };

  const adminRejectManualCollection = async (id) => {
    if (!window.confirm('Admin xác nhận từ chối lần thu gom này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/collections/${id}/admin-reject`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Từ chối thất bại');
      await loadPendingManualCollections();
      alert('Admin đã từ chối.');
    } catch (err) {
      alert(err.message || 'Lỗi từ chối');
    }
  };

  return (
    <div className="manual-approval-content">
      <div className="content-header">
        <h2>Duyệt thu gom thủ công</h2>
      </div>
      {manualError && <div style={{ color: 'red', marginBottom: 8 }}>{manualError}</div>}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Ảnh minh chứng</th>
              <th>Loại pin</th>
              <th>Hình thức</th>
              <th>Số lượng</th>
              <th>Ngày gửi</th>
              <th>Doanh nghiệp duyệt</th>
              <th>Admin duyệt</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loadingManualCollections && <tr><td colSpan={8}>Đang tải...</td></tr>}
            {!loadingManualCollections && pendingManualCollections.length === 0 && <tr><td colSpan={8}>Không có bản ghi chờ duyệt.</td></tr>}
            {!loadingManualCollections && pendingManualCollections.map((col) => (
              <tr key={col._id || col.id}>
                <td>{col.user?.name || col.user?.email || 'Ẩn danh'}</td>
                <td>
                  {(() => {
                      const photos = [];
                      if (col.photoUrl) photos.push(col.photoUrl);
                      if (Array.isArray(col.photos) && col.photos.length) photos.push(...col.photos);
                      // normalize URLs (strip query) and keep first occurrence to dedupe visually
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
                              <img src={p} alt={`minh chứng ${i+1}`} style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                            </a>
                          ))}
                        </div>
                      );
                  })()}
                </td>
                <td>
                  {Array.isArray(col.items) && col.items.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {col.items.map((it, idx) => (
                        <div key={idx}>{(it.pinType || it.type || '—')} x{it.quantity || 0}{it.points ? ` (${it.points}đ)` : ''}</div>
                      ))}
                    </div>
                  ) : (col.pinType ? `${col.pinType}` : '—')}
                </td>
                <td>
                  {(() => {
                    const m = (col.method || '').toString();
                    if (!m) return '—';
                    const map = { manual: 'Thủ công', scan: 'Quét', auto: 'Tự động' };
                    return map[m] || m;
                  })()}
                </td>
                <td>{Array.isArray(col.items) && col.items.length ? col.items.reduce((s, it) => s + (Number(it.quantity) || 0), 0) : (col.quantity || 0)}</td>
                <td>{col.date ? (col.date.slice ? col.date.slice(0, 10) : new Date(col.date).toISOString().slice(0, 10)) : ''}</td>
                <td>
                  {col.status === 'completed' ? (
                    <span style={{ color: 'green' }}>Đã duyệt</span>
                  ) : (col.businessApproved ? (
                    <span style={{ color: 'green' }}>Đã duyệt</span>
                  ) : (
                    <>
                      <button className="btn btn-outline" onClick={() => businessApproveManualCollection(col._id || col.id)}>Duyệt</button>
                      <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={() => businessRejectManualCollection(col._id || col.id)}>Từ chối</button>
                    </>
                  ))}
                </td>
                <td>
                  {col.status === 'completed' ? (
                    <span style={{ color: 'green' }}>Đã duyệt</span>
                  ) : (col.adminApproved ? (
                    <span style={{ color: 'green' }}>Đã duyệt</span>
                  ) : (
                    <>
                      <button className="btn btn-outline" onClick={() => approveManualCollection(col._id || col.id)}>Duyệt</button>
                      <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={() => adminRejectManualCollection(col._id || col.id)}>Từ chối</button>
                    </>
                  ))}
                </td>
                <td>
                  {col.status === 'completed' ? <span style={{ color: 'blue' }}>Đã cộng điểm</span> : <span style={{ color: '#888' }}>Chờ duyệt</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <div>Hiển thị trang {manualPage} / {Math.max(1, Math.ceil(manualTotal / manualLimit))} — tổng {manualTotal} bản ghi</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={() => setManualPage((p) => Math.max(1, p - 1))} disabled={manualPage <= 1}>Trước</button>
            <button className="btn btn-outline" onClick={() => setManualPage((p) => (p * manualLimit < manualTotal ? p + 1 : p))} disabled={manualPage * manualLimit >= manualTotal}>Tiếp</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManualApprovalTab;
