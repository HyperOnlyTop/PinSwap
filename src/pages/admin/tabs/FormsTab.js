import React, { useEffect, useState } from 'react';
import { FaTrash } from 'react-icons/fa';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const FormsTab = ({ token }) => {
  const [formsList, setFormsList] = useState([]);
  const [formsPage, setFormsPage] = useState(1);
  const [formsLimit, setFormsLimit] = useState(20);
  const [formsTotal, setFormsTotal] = useState(0);
  const [loadingForms, setLoadingForms] = useState(false);

  useEffect(() => {
    loadFormsPage(1, formsLimit);
    // eslint-disable-next-line
  }, []);

  const loadFormsPage = async (page = 1, limit = 20, type) => {
    if (!token) return;
    setLoadingForms(true);
    try {
      const q = `?page=${page}&limit=${limit}` + (type ? `&type=${encodeURIComponent(type)}` : '');
      const res = await fetch(`${API}/api/forms${q}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        setFormsList([]);
        setFormsTotal(0);
        return;
      }
      const data = await res.json();
      setFormsList(Array.isArray(data.items) ? data.items : []);
      setFormsTotal(Number(data.total) || 0);
      setFormsPage(Number(data.page) || page);
      setFormsLimit(Number(data.limit) || limit);
    } catch (err) {
      console.error('loadFormsPage error', err);
      setFormsList([]);
      setFormsTotal(0);
    } finally {
      setLoadingForms(false);
    }
  };

  const updateFormStatus = async (id, status) => {
    if (!confirm(`Set status to "${status}"?`)) return;
    try {
      const res = await fetch(`${API}/api/forms/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Update failed');
      await loadFormsPage(formsPage, formsLimit);
      alert('Updated');
    } catch (err) {
      alert(err.message || 'Error');
    }
  };

  const deleteForm = async (id) => {
    if (!confirm('Delete this form submission?')) return;
    try {
      const res = await fetch(`${API}/api/forms/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Delete failed');
      await loadFormsPage(formsPage, formsLimit);
      alert('Deleted');
    } catch (err) {
      alert(err.message || 'Error');
    }
  };

  const pageCount = Math.max(1, Math.ceil(formsTotal / formsLimit));

  return (
    <div>
      <div className="content-header">
        <h2>Quản lý Forms</h2>
      </div>
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Submitted At</th>
              <th>Contact</th>
              <th>Data</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {formsList.map((f) => (
              <tr key={f._id || f.id}>
                <td>{f.type}</td>
                <td>{f.createdAt ? (f.createdAt.slice ? f.createdAt.slice(0, 10) : new Date(f.createdAt).toISOString().slice(0, 10)) : ''}</td>
                <td>{f.contact ? `${f.contact.name || ''} ${f.contact.email ? `<${f.contact.email}>` : ''}` : ''}</td>
                <td style={{ maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{JSON.stringify(f.data)}</td>
                <td><span className={`status-badge ${f.status === 'reviewed' ? 'active' : f.status === 'rejected' ? 'rejected' : 'pending'}`}>{f.status}</span></td>
                <td>
                  <div className="action-buttons">
                    {f.status !== 'reviewed' && <button className="btn btn-success btn-sm" onClick={() => updateFormStatus(f._id, 'reviewed')}>Mark Reviewed</button>}
                    {f.status !== 'rejected' && <button className="btn btn-warning btn-sm" onClick={() => updateFormStatus(f._id, 'rejected')} style={{ marginLeft: 8 }}>Reject</button>}
                    <button className="btn btn-danger btn-sm" onClick={() => deleteForm(f._id)} style={{ marginLeft: 8 }}><FaTrash /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
        <div>Hiển thị trang {formsPage} / {pageCount}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select value={formsLimit} onChange={(e) => { const l = Number(e.target.value); setFormsLimit(l); loadFormsPage(1, l); }} className="form-input" style={{ width: 88 }}>
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
          </select>
          <button className="btn btn-outline" onClick={() => { if (formsPage <= 1) return; loadFormsPage(formsPage - 1, formsLimit); }} disabled={formsPage <= 1}>Trước</button>
          <button className="btn btn-outline" onClick={() => { if (formsPage >= pageCount) return; loadFormsPage(formsPage + 1, formsLimit); }} disabled={formsPage >= pageCount}>Tiếp</button>
        </div>
      </div>
    </div>
  );
};

export default FormsTab;
