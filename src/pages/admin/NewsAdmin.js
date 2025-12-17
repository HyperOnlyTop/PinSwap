import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import './NewsAdmin.css';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const NewsAdmin = () => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', thumbnail: '', images: '' });
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const [page, setPage] = useState(0);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/news?limit=${limit}&skip=${page * limit}`);
      const data = await res.json();
      if (Array.isArray(data.items)) {
        setNews(data.items);
        setTotal(data.total || 0);
        setHasMore(data.hasMore || false);
      } else if (Array.isArray(data)) {
        setNews(data);
        setTotal(data.length);
        setHasMore(false);
      }
    } catch (err) {
      console.error('fetchNews', err);
      toast.error('Không thể tải tin tức');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNews(); }, [page, limit]);

  const openCreate = () => { setEditingId(null); setForm({ title: '', content: '', thumbnail: '' }); };
  const openEdit = (n) => { setEditingId(n._id); setForm({ title: n.title || '', content: n.content || '', thumbnail: n.thumbnail || '', images: (n.images && n.images.join(', ')) || '' }); };

  const submit = async (e) => {
    e && e.preventDefault();
    try {
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `${API}/api/news/${editingId}` : `${API}/api/news`;
      const payload = { ...form };
      // send images as array if provided as comma-separated
      if (payload.images && typeof payload.images === 'string') {
        payload.images = payload.images.split(',').map(s => s.trim()).filter(Boolean);
      }
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      toast.success(editingId ? 'Cập nhật tin tức' : 'Tạo tin tức thành công');
      fetchNews();
      setEditingId(null);
    } catch (err) {
      console.error('news submit', err);
      toast.error(err.message || 'Lỗi');
    }
  };

  const remove = async (id) => {
    if (!confirm('Xác nhận xóa tin tức này?')) return;
    try {
      const res = await fetch(`${API}/api/news/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      toast.success('Đã xóa');
      fetchNews();
    } catch (err) {
      console.error('delete news', err);
      toast.error(err.message || 'Lỗi');
    }
  };

  return (
    <div style={{ display: 'flex', gap: 20 }}>
      <div style={{ flex: 2 }}>
        <div className="content-header">
          <h2>Quản lý tin tức</h2>
          <button className="btn btn-primary" onClick={openCreate}><FaPlus /> Thêm tin</button>
        </div>

        <div className="news-admin-grid">
          {news.map(n => (
            <div key={n._id} className="news-admin-card">
              <div className="news-admin-thumb">
                {n.thumbnail ? <img src={n.thumbnail} alt="thumb" /> : <div className="thumb-placeholder">No Image</div>}
              </div>
              <div className="news-admin-info">
                <h4 className="news-admin-title">{n.title}</h4>
                <div className="news-admin-date">{(n.createdAt || '').slice(0,10)}</div>
                <div className="news-admin-actions">
                  <button className="btn-icon edit" onClick={() => openEdit(n)}><FaEdit /></button>
                  <button className="btn-icon delete" onClick={() => remove(n._id)}><FaTrash /></button>
                </div>
              </div>
            </div>
          ))}
          {/* Pagination Controls */}
          <div style={{ display: 'flex', justifyContent: 'center', margin: '18px 0', width: '100%' }}>
            <button
              className="btn btn-outline"
              onClick={() => setPage(page - 1)}
              disabled={page === 0}
              style={{ marginRight: 12 }}
            >
              Trang trước
            </button>
            <span style={{ alignSelf: 'center', fontWeight: 500 }}>
              Trang {page + 1} / {Math.max(1, Math.ceil(total / limit))}
            </span>
            <button
              className="btn btn-outline"
              onClick={() => setPage(page + 1)}
              disabled={!hasMore}
              style={{ marginLeft: 12 }}
            >
              Trang sau
            </button>
          </div>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <div className="settings-card">
          <h3>{editingId ? 'Chỉnh sửa tin' : 'Thêm tin mới'}</h3>
          <form onSubmit={submit}>
            <div className="form-group">
              <label>Tiêu đề</label>
              <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Thumbnail (URL)</label>
              <input className="form-input" value={form.thumbnail} onChange={e => setForm({ ...form, thumbnail: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Images (URLs, comma separated)</label>
              <input className="form-input" value={form.images} onChange={e => setForm({ ...form, images: e.target.value })} placeholder="https://..., https://..." />
            </div>
            <div className="form-group">
              <label>Nội dung</label>
              <textarea className="form-input" rows={6} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-success" type="submit">{editingId ? 'Lưu' : 'Tạo'}</button>
              {editingId && <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => { setEditingId(null); setForm({ title: '', content: '', thumbnail: '' }); }}>Hủy</button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewsAdmin;
