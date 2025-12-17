import React, { useEffect, useState } from 'react';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const CollectionsTab = ({ token }) => {
  const [collectionsStats, setCollectionsStats] = useState({ uniqueCollectors: 0, totalEvents: 0 });
  const [collectionsEvents, setCollectionsEvents] = useState([]);
  const [loadingCollections, setLoadingCollections] = useState(false);
  const [collectorsList, setCollectorsList] = useState([]);
  const [showCollectorModal, setShowCollectorModal] = useState(false);
  const [selectedCollector, setSelectedCollector] = useState(null);
  const [collectorsPage, setCollectorsPage] = useState(1);
  const [collectorsLimit, setCollectorsLimit] = useState(10);
  const [collectorsTotal, setCollectorsTotal] = useState(0);
  const [collectionsPage, setCollectionsPage] = useState(1);
  const [collectionsLimit, setCollectionsLimit] = useState(10);
  const [collectionsTotal, setCollectionsTotal] = useState(0);
  const [modalHistory, setModalHistory] = useState([]);
  const [modalPage, setModalPage] = useState(1);
  const [modalLimit, setModalLimit] = useState(10);
  const [modalTotal, setModalTotal] = useState(0);

  useEffect(() => {
    loadCollectionsStats();
    loadCollectorsPage(1, collectorsLimit);
    loadCollectionsPage(1, collectionsLimit);
    // eslint-disable-next-line
  }, []);

  const loadCollectorHistory = async (userId, page = 1, limit = modalLimit) => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/admin/collections?userId=${userId}&page=${page}&limit=${limit}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        setModalHistory([]);
        setModalTotal(0);
        return;
      }
      const data = await res.json();
      setModalHistory(Array.isArray(data.items) ? data.items.map((ev) => ({ ...ev, date: ev.date ? (ev.date.slice ? ev.date.slice(0, 10) : new Date(ev.date).toISOString().slice(0, 10)) : '' })) : []);
      setModalTotal(Number(data.total) || 0);
      setModalPage(Number(data.page) || page);
      setModalLimit(Number(data.limit) || limit);
    } catch (err) {
      console.error('loadCollectorHistory', err);
      setModalHistory([]);
      setModalTotal(0);
    }
  };

  const loadCollectionsStats = async () => {
    if (!token) return;
    setLoadingCollections(true);
    try {
      const res = await fetch(`${API}/api/admin/collections-stats`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        setCollectionsStats({ uniqueCollectors: 0, totalEvents: 0 });
        setCollectionsEvents([]);
        setCollectorsList([]);
        return;
      }
      const data = await res.json();
      setCollectionsStats({ uniqueCollectors: data.uniqueCollectors || 0, totalEvents: data.totalEvents || 0 });
      setCollectorsList(Array.isArray(data.collectors) ? data.collectors.map((c) => ({ ...c, lastDate: c.lastDate ? new Date(c.lastDate).toISOString().slice(0, 10) : '' })) : []);
      setCollectionsEvents(Array.isArray(data.events) ? data.events.map((ev) => ({ ...ev, date: ev.date ? (ev.date.slice ? ev.date.slice(0, 10) : new Date(ev.date).toISOString().slice(0, 10)) : '' })) : []);
    } catch (err) {
      console.error('loadCollectionsStats', err);
      setCollectionsStats({ uniqueCollectors: 0, totalEvents: 0 });
      setCollectionsEvents([]);
      setCollectorsList([]);
    } finally {
      setLoadingCollections(false);
    }
  };

  const loadCollectorsPage = async (page = 1, limit = collectorsLimit) => {
    if (!token) return;
    setLoadingCollections(true);
    try {
      const res = await fetch(`${API}/api/admin/collectors?page=${page}&limit=${limit}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        setCollectorsList([]);
        setCollectorsTotal(0);
        return;
      }
      const data = await res.json();
      setCollectorsList(Array.isArray(data.collectors) ? data.collectors.map((c) => ({ ...c, lastDate: c.lastDate ? new Date(c.lastDate).toISOString().slice(0, 10) : '' })) : []);
      setCollectorsTotal(Number(data.total) || 0);
      setCollectorsPage(Number(data.page) || page);
      setCollectorsLimit(Number(data.limit) || limit);
    } catch (err) {
      console.error('loadCollectorsPage', err);
      setCollectorsList([]);
      setCollectorsTotal(0);
    } finally {
      setLoadingCollections(false);
    }
  };

  const loadCollectionsPage = async (page = 1, limit = collectionsLimit, userId) => {
    if (!token) return;
    setLoadingCollections(true);
    try {
      const q = `?page=${page}&limit=${limit}` + (userId ? `&userId=${userId}` : '');
      const res = await fetch(`${API}/api/admin/collections${q}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        setCollectionsEvents([]);
        setCollectionsTotal(0);
        return;
      }
      const data = await res.json();
      setCollectionsEvents(Array.isArray(data.items) ? data.items.map((ev) => ({ ...ev, date: ev.date ? (ev.date.slice ? ev.date.slice(0, 10) : new Date(ev.date).toISOString().slice(0, 10)) : '' })) : []);
      setCollectionsTotal(Number(data.total) || 0);
      setCollectionsPage(Number(data.page) || page);
      setCollectionsLimit(Number(data.limit) || limit);
    } catch (err) {
      console.error('loadCollectionsPage', err);
      setCollectionsEvents([]);
      setCollectionsTotal(0);
    } finally {
      setLoadingCollections(false);
    }
  };

  const collectorPageCount = Math.max(1, Math.ceil(collectorsTotal / collectorsLimit));
  const collectionsPageCount = Math.max(1, Math.ceil(collectionsTotal / collectionsLimit));
  const modalPageCount = Math.max(1, Math.ceil(modalTotal / modalLimit));

  return (
    <div className="collections-admin">
      <div className="content-header">
        <h2>Thu gom pin - Thống kê</h2>
      </div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
        <div className="stat-card" style={{ padding: 12 }}>
          <div className="stat-content">
            <h3>{(collectionsStats.uniqueCollectors || 0).toLocaleString()}</h3>
            <p>Số người đã thu gom</p>
          </div>
        </div>
        <div className="stat-card" style={{ padding: 12 }}>
          <div className="stat-content">
            <h3>{(collectionsStats.totalEvents || 0).toLocaleString()}</h3>
            <p>Tổng số lần thu gom</p>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div className="activity-card">
            <h3>Danh sách người thu gom</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Người dùng</th>
                    <th>Số lần</th>
                    <th>Lần cuối</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCollections && <tr><td colSpan={4}>Đang tải...</td></tr>}
                  {!loadingCollections && collectorsList.length === 0 && <tr><td colSpan={4}>Chưa có người thu gom.</td></tr>}
                  {!loadingCollections && collectorsList.map((c) => (
                    <tr key={String(c.userId) || c.email || c.name}>
                      <td>{c.name || 'Khách'}</td>
                      <td>{c.count || 0}</td>
                      <td>{c.lastDate || ''}</td>
                      <td>
                        <button className="btn btn-outline" onClick={() => { setSelectedCollector(c); setModalPage(1); loadCollectorHistory(c.userId, 1); setShowCollectorModal(true); }}>Xem chi tiết</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <div>Hiển thị trang {collectorsPage} / {collectorPageCount}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select value={collectorsLimit} onChange={(e) => { const l = Number(e.target.value); setCollectorsLimit(l); loadCollectorsPage(1, l); }} className="form-input" style={{ width: 88 }}>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
                <button className="btn btn-outline" onClick={() => { if (collectorsPage <= 1) return; loadCollectorsPage(collectorsPage - 1, collectorsLimit); }} disabled={collectorsPage <= 1}>Trước</button>
                <button className="btn btn-outline" onClick={() => { if (collectorsPage >= collectorPageCount) return; loadCollectorsPage(collectorsPage + 1, collectorsLimit); }} disabled={collectorsPage >= collectorPageCount}>Tiếp</button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ flex: 2 }}>
          <div className="activity-card">
            <h3>Danh sách lần thu gom (mới nhất)</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Người dùng</th>
                    <th>Địa chỉ / Location</th>
                    <th>Ngày</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCollections && (
                    <tr><td colSpan={4}>Đang tải...</td></tr>
                  )}
                  {!loadingCollections && collectionsEvents.length === 0 && (
                    <tr><td colSpan={4}>Không có bản ghi thu gom.</td></tr>
                  )}
                  {!loadingCollections && collectionsEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td>{(ev.user && (ev.user.name || ev.user.email)) || ev.user || 'Khách'}</td>
                      <td style={{ maxWidth: 400, whiteSpace: 'normal' }}>{ev.location || '—'}</td>
                      <td>{ev.date}</td>
                      <td style={{ maxWidth: 420, whiteSpace: 'normal' }}>
                        {(ev.items || []).map((it, idx) => (<div key={idx}>{it.pinType} — {it.quantity} cái — {it.points || 0} điểm</div>))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <div>Hiển thị trang {collectionsPage} / {collectionsPageCount}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <select value={collectionsLimit} onChange={(e) => { const l = Number(e.target.value); setCollectionsLimit(l); loadCollectionsPage(1, l); }} className="form-input" style={{ width: 88 }}>
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
                <button className="btn btn-outline" onClick={() => { if (collectionsPage <= 1) return; loadCollectionsPage(collectionsPage - 1, collectionsLimit); }} disabled={collectionsPage <= 1}>Trước</button>
                <button className="btn btn-outline" onClick={() => { if (collectionsPage >= collectionsPageCount) return; loadCollectionsPage(collectionsPage + 1, collectionsLimit); }} disabled={collectionsPage >= collectionsPageCount}>Tiếp</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCollectorModal && selectedCollector && (
        <div className="modal" style={{ position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', padding: 16, borderRadius: 6, width: '80%', maxWidth: 900, maxHeight: '80%', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Chi tiết người thu gom</h3>
              <div>
                <button className="btn btn-secondary" onClick={() => { setShowCollectorModal(false); setSelectedCollector(null); }}>Đóng</button>
              </div>
            </div>

            <div style={{ marginTop: 12 }}>
              <div style={{ marginBottom: 8 }}><strong>Tên:</strong> {selectedCollector.name}</div>
              <div style={{ marginBottom: 8 }}><strong>Email:</strong> {selectedCollector.email || '—'}</div>
              <div style={{ marginBottom: 8 }}><strong>Số lần thu:</strong> {selectedCollector.count || 0}</div>

              <div style={{ marginTop: 12 }}>
                <h4>Lịch sử thu gom</h4>
                {modalHistory.length === 0 ? (
                  <div>Không có bản ghi thu gom cho người này.</div>
                ) : (
                  modalHistory.map((ev) => (
                    <div key={ev.id} style={{ padding: 8, borderBottom: '1px solid #eee' }}>
                      <div style={{ color: '#666', fontSize: 12 }}>{ev.date}</div>
                      <div style={{ marginTop: 6 }}><strong>Địa chỉ:</strong> {ev.location || '—'}</div>
                      <div style={{ marginTop: 6 }}>
                        {(ev.items || []).map((it, idx) => (<div key={idx}>{it.pinType} — {it.quantity} cái — {it.points || 0} điểm</div>))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                <div>Hiển thị trang {modalPage} / {modalPageCount}</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-outline" onClick={() => { if (modalPage <= 1) return; const p = modalPage - 1; setModalPage(p); loadCollectorHistory(selectedCollector.userId, p); }} disabled={modalPage <= 1}>Trước</button>
                  <button className="btn btn-outline" onClick={() => { if (modalPage >= modalPageCount) return; const p = modalPage + 1; setModalPage(p); loadCollectorHistory(selectedCollector.userId, p); }} disabled={modalPage >= modalPageCount}>Tiếp</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollectionsTab;
