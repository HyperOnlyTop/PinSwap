import React, { useEffect, useState } from 'react';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const defaultUserForm = { name: '', email: '', password: '', phone: '', address: '', role: 'citizen' };

const UsersTab = ({ token }) => {
  const [userForm, setUserForm] = useState(defaultUserForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersLimit, setUsersLimit] = useState(10);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersSearch, setUsersSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    loadUsersPage(1, usersLimit, usersSearch);
    // eslint-disable-next-line
  }, []);

  const handleEditUser = (u) => {
    setEditingUserId(u._id || u.id);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      phone: u.phone || '',
      address: u.address || '',
      role: u.role || u.type || 'citizen',
    });
  };

  const handleCancelEditUser = () => {
    setEditingUserId(null);
    setUserForm(defaultUserForm);
  };

  const loadUsersPage = async (page = 1, limit = usersLimit, search = usersSearch) => {
    setLoadingUsers(true);
    try {
      if (!token) {
        alert('Không có token. Vui lòng đăng nhập lại.');
        setUsersList([]);
        setUsersTotal(0);
        return;
      }
      const q = `?page=${page}&limit=${limit}` + (search ? `&search=${encodeURIComponent(search)}` : '');
      const res = await fetch(`${API}/api/admin/users${q}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        let text = '';
        try {
          text = await res.text();
        } catch (e) {
          // ignore
        }
        console.error('loadUsersPage bad response', res.status, text);
        alert('Lỗi khi tải danh sách người dùng: ' + (res.status || ''));
        setUsersList([]);
        setUsersTotal(0);
        return;
      }
      const data = await res.json();
      let items = data.users || (Array.isArray(data) ? data : []);
      if (search && items.length > 0) {
        const s = search.toLowerCase();
        const filtered = items.filter((it) => ((it.name || '') + ' ' + (it.email || '')).toLowerCase().includes(s));
        if (filtered.length > 0) items = filtered;
      }
      setUsersList(items);
      setUsersTotal(data.total || items.length);
      setUsersPage(data.page || page);
      setUsersLimit(data.limit || limit);
    } catch (err) {
      console.error('loadUsersPage', err);
      alert('Lỗi khi tải danh sách người dùng');
      setUsersList([]);
      setUsersTotal(0);
    } finally {
      setLoadingUsers(false);
    }
  };

  const submitUser = async (e) => {
    e && e.preventDefault();
    try {
      const method = editingUserId ? 'PUT' : 'POST';
      const url = editingUserId ? `${API}/api/admin/users/${editingUserId}` : `${API}/api/admin/users`;
      const payload = { ...userForm };
      if (editingUserId && !payload.password) delete payload.password;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadUsersPage(usersPage, usersLimit, usersSearch);
      handleCancelEditUser();
    } catch (err) {
      console.error('submitUser', err);
      alert(err.message || 'Lỗi');
    }
  };

  const deleteUser = async (id) => {
    if (!confirm('Xác nhận xóa người dùng này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/users/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadUsersPage(usersPage, usersLimit, usersSearch);
    } catch (err) {
      console.error('deleteUser', err);
      alert(err.message || 'Lỗi');
    }
  };

  const lockUser = async (id) => {
    if (!confirm('Bạn có chắc muốn khóa tài khoản này?')) return;
    try {
      const res = await fetch(`${API}/api/admin/users/${id}/lock`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadUsersPage(usersPage, usersLimit, usersSearch);
      alert('Đã khóa tài khoản thành công');
    } catch (err) {
      console.error('lockUser', err);
      alert(err.message || 'Lỗi');
    }
  };

  const unlockUser = async (id) => {
    try {
      const res = await fetch(`${API}/api/admin/users/${id}/unlock`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Error');
      await loadUsersPage(usersPage, usersLimit, usersSearch);
      alert('Đã mở khóa tài khoản thành công');
    } catch (err) {
      console.error('unlockUser', err);
      alert(err.message || 'Lỗi');
    }
  };

  const pageCount = Math.max(1, Math.ceil(usersTotal / usersLimit));

  return (
    <div className="users-content" style={{ display: 'flex', gap: 20 }}>
      <div style={{ flex: 2 }}>
        <div className="content-header">
          <h2>Quản lý người dùng</h2>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              placeholder="Tìm theo tên hoặc email"
              value={usersSearch}
              onChange={(e) => setUsersSearch(e.target.value)}
              className="form-input"
              style={{ width: 260 }}
            />
            <button className="btn btn-outline" onClick={() => loadUsersPage(1, usersLimit, usersSearch)} style={{ padding: '8px 12px' }} disabled={loadingUsers}>
              {loadingUsers ? 'Đang tải...' : 'Tìm'}
            </button>
            <button className="btn btn-primary" onClick={() => { handleCancelEditUser(); setUsersSearch(''); loadUsersPage(1, usersLimit, ''); }}>
              <FaPlus /> Thêm người dùng
            </button>
          </div>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Email</th>
                <th>Loại</th>
                <th>Trạng thái</th>
                <th>Ngày</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {usersList.map((u) => (
                <tr key={u._id || u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role || u.type}</td>
                  <td>
                    <span className={`status-badge ${u.status === 'locked' ? 'locked' : 'active'}`}>
                      {u.status === 'locked' ? 'Đã khóa' : 'Hoạt động'}
                    </span>
                  </td>
                  <td>{(u.createdAt || '').slice(0, 10)}</td>
                  <td>
                    <button className="btn btn-outline" onClick={() => handleEditUser(u)}><FaEdit /></button>
                    {u.status === 'locked' ? (
                      <button className="btn btn-success" style={{ marginLeft: 8 }} onClick={() => unlockUser(u._id || u.id)} title="Mở khóa">🔓</button>
                    ) : (
                      <button className="btn btn-warning" style={{ marginLeft: 8 }} onClick={() => lockUser(u._id || u.id)} title="Khóa">🔒</button>
                    )}
                    <button className="btn btn-danger" style={{ marginLeft: 8 }} onClick={() => deleteUser(u._id || u.id)}><FaTrash /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <div>Hiển thị trang {usersPage} / {pageCount}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select value={usersLimit} onChange={(e) => { const l = Number(e.target.value); setUsersLimit(l); loadUsersPage(1, l, usersSearch); }} className="form-input" style={{ width: 88 }}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
            <button className="btn btn-outline" onClick={() => { if (usersPage <= 1) return; loadUsersPage(usersPage - 1, usersLimit, usersSearch); }} disabled={usersPage <= 1}>Trước</button>
            <button className="btn btn-outline" onClick={() => { if (usersPage >= pageCount) return; loadUsersPage(usersPage + 1, usersLimit, usersSearch); }} disabled={usersPage >= pageCount}>Tiếp</button>
          </div>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <div className="settings-card">
          <h3>{editingUserId ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}</h3>
          <form onSubmit={submitUser}>
            <div className="form-group">
              <label>Tên</label>
              <input className="form-input" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input className="form-input" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Mật khẩu {editingUserId ? '(để trống nếu không đổi)' : ''}</label>
              <input className="form-input" type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Loại</label>
              <select className="form-input" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                <option value="citizen">Người dân</option>
                <option value="business">Doanh nghiệp</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-success">{editingUserId ? 'Lưu' : 'Tạo'}</button>
              {editingUserId && <button type="button" className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={handleCancelEditUser}>Hủy</button>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UsersTab;
