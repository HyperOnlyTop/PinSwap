import React, { useEffect, useState } from 'react';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const defaultVoucherForm = {
  businessId: '',
  title: '',
  description: '',
  expiry: '',
  images: '',
  quantity: 0,
  pointsRequired: 0,
  status: 'active',
};

const VouchersTab = ({ token }) => {
  const [vouchersPage, setVouchersPage] = useState(1);
  const [vouchersLimit, setVouchersLimit] = useState(8);
  const [vouchersTotal, setVouchersTotal] = useState(0);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [vouchers, setVouchers] = useState([]);
  const [allBusinesses, setAllBusinesses] = useState([]);
  const [voucherForm, setVoucherForm] = useState(defaultVoucherForm);
  const [editingVoucherId, setEditingVoucherId] = useState(null);
  const [voucherImages, setVoucherImages] = useState([]);

  useEffect(() => {
    loadVouchersPage(1, vouchersLimit);
    loadBusinesses();
     // eslint-disable-next-line
  }, []);

  const loadBusinesses = async () => {
    try {
      const bres = await fetch(`${API}/api/admin/businesses`, { headers: { Authorization: `Bearer ${token}` } });
      if (bres.ok) {
        const jb = await bres.json();
        if (jb.businesses && Array.isArray(jb.businesses)) setAllBusinesses(jb.businesses);
        else if (Array.isArray(jb)) setAllBusinesses(jb);
      }
    } catch (err) {
      // ignore
    }
  };

  const loadVouchersPage = async (page = 1, limit = 8) => {
    setLoadingVouchers(true);
    try {
      const res = await fetch(`${API}/api/admin/vouchers?page=${page}&limit=${limit}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.vouchers) {
        setVouchers(data.vouchers);
        setVouchersTotal(data.total || data.vouchers.length || 0);
        setVouchersPage(data.page || page);
        setVouchersLimit(data.limit || limit);
      }
    } catch (err) {
      setVouchers([]);
      setVouchersTotal(0);
    } finally {
      setLoadingVouchers(false);
    }
  };

  const handleEditVoucher = (v) => {
    setEditingVoucherId(v._id);
    setVoucherForm({
      businessId: v.businessId?._id || v.businessId || '',
      title: v.title || '',
      description: v.description || '',
      expiry: v.expiry ? new Date(v.expiry).toISOString().slice(0, 10) : '',
      images: (v.images && v.images.length) ? v.images.join(', ') : '',
      quantity: v.quantity || 0,
      pointsRequired: v.pointsRequired || 0,
      status: v.status || 'active',
    });
    setVoucherImages((v.images && v.images.length) ? v.images.slice() : []);
  };

  const handleCancelEditVoucher = () => {
    setEditingVoucherId(null);
    setVoucherForm(defaultVoucherForm);
    setVoucherImages([]);
  };

  const submitVoucher = async (e) => {
    e && e.preventDefault();
    try {
      const method = editingVoucherId ? 'PUT' : 'POST';
      const url = editingVoucherId ? `${API}/api/admin/vouchers/${editingVoucherId}` : `${API}/api/admin/vouchers`;
      const payload = { ...voucherForm };
      if (!payload.expiry) delete payload.expiry;
      payload.images = voucherImages.slice();
      payload.pointsRequired = Number(payload.pointsRequired) || 0;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadVouchersPage(vouchersPage, vouchersLimit);
      handleCancelEditVoucher();
    } catch (err) {
      console.error('submitVoucher', err);
      alert(err.message || 'Lỗi');
    }
  };

  const uploadImageFile = async (file) => {
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API}/api/uploads`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      if (data.url) {
        setVoucherImages((prev) => [...prev, data.url]);
      }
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

  const removeImage = (url) => {
    setVoucherImages((prev) => prev.filter((u) => u !== url));
  };

  const deleteVoucher = async (id) => {
    if (!confirm('Xác nhận xóa voucher này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/vouchers/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadVouchersPage(vouchersPage, vouchersLimit);
    } catch (err) {
      console.error('deleteVoucher', err);
      alert(err.message || 'Lỗi');
    }
  };

  const pageCount = Math.max(1, Math.ceil(vouchersTotal / vouchersLimit));

  return (
    <div className="vouchers-content" style={{ display: 'flex', gap: 20 }}>
      <div style={{ flex: 2 }}>
        <div className="content-header">
          <h2>Quản lý Voucher</h2>
          <button className="btn btn-primary" onClick={() => handleCancelEditVoucher()}><FaPlus /> Thêm voucher</button>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tiêu đề</th>
                <th>Doanh nghiệp</th>
                <th>Hạn</th>
                <th>Số lượng</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((v) => (
                <tr key={v._id || v.id}>
                  <td>{v.title}</td>
                  <td>{v.businessId ? (v.businessId.companyName || v.businessId._id) : ''}</td>
                  <td>{v.expiry ? new Date(v.expiry).toISOString().slice(0, 10) : ''}</td>
                  <td>{v.quantity}</td>
                  <td>{v.status}</td>
                  <td>
                    <button className="btn btn-outline" onClick={() => handleEditVoucher(v)}><FaEdit /></button>
                    <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={() => deleteVoucher(v._id || v.id)}><FaTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '24px 0 0 0', gap: 12 }}>
          <button
            className={'btn' + (vouchersPage <= 1 ? ' btn-grey' : ' btn-outline')}
            style={{ minWidth: 120, fontWeight: 600, fontSize: 16, padding: '8px 24px' }}
            onClick={() => vouchersPage > 1 && loadVouchersPage(vouchersPage - 1, vouchersLimit)}
            disabled={vouchersPage <= 1}
          >
            Trang trước
          </button>
          <span style={{ fontWeight: 500, fontSize: 16 }}>
            Trang {vouchersPage} / {pageCount}
          </span>
          <button
            className={'btn' + (vouchersPage >= pageCount ? ' btn-grey' : ' btn-green')}
            style={{ minWidth: 120, fontWeight: 600, fontSize: 16, padding: '8px 24px' }}
            onClick={() => vouchersPage < pageCount && loadVouchersPage(vouchersPage + 1, vouchersLimit)}
            disabled={vouchersPage >= pageCount}
          >
            Trang sau
          </button>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <div className="settings-card">
          <h3>{editingVoucherId ? 'Chỉnh sửa voucher' : 'Thêm voucher mới'}</h3>
          <form onSubmit={submitVoucher}>
            <div className="form-group">
              <label>Doanh nghiệp (tùy chọn)</label>
              <select className="form-input" value={voucherForm.businessId || ''} onChange={(e) => setVoucherForm({ ...voucherForm, businessId: e.target.value })}>
                <option value="">-- Không chọn --</option>
                {allBusinesses.map((b) => (
                  <option key={b._id || b.id} value={b._id || b.id}>{b.companyName || (b.userId?._id || b._id)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Tiêu đề</label>
              <input className="form-input" value={voucherForm.title} onChange={(e) => setVoucherForm({ ...voucherForm, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Mô tả</label>
              <textarea className="form-input" value={voucherForm.description} onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Hạn</label>
              <input className="form-input" type="date" value={voucherForm.expiry} onChange={(e) => setVoucherForm({ ...voucherForm, expiry: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Số lượng</label>
              <input className="form-input" type="number" value={voucherForm.quantity} onChange={(e) => setVoucherForm({ ...voucherForm, quantity: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Hình ảnh</label>
              <input className="form-input" type="file" accept="image/*" onChange={handleFileInput} />
              <div className="image-previews" style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                {voucherImages.map((url) => (
                  <div key={url} style={{ position: 'relative' }}>
                    <img src={url} alt="preview" style={{ width: 100, height: 60, objectFit: 'cover', borderRadius: 4 }} />
                    <button type="button" onClick={() => removeImage(url)} style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', borderRadius: 3, padding: '2px 6px', cursor: 'pointer' }}>x</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Điểm cần thiết để đổi</label>
              <input className="form-input" type="number" value={voucherForm.pointsRequired || 0} onChange={(e) => setVoucherForm({ ...voucherForm, pointsRequired: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Trạng thái</label>
              <select className="form-input" value={voucherForm.status} onChange={(e) => setVoucherForm({ ...voucherForm, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-success">{editingVoucherId ? 'Lưu' : 'Tạo'}</button>
              {editingVoucherId && <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={handleCancelEditVoucher}>Hủy</button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VouchersTab;
