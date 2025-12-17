import React, { useState } from 'react';
import axios from '../utils/axiosConfig';
import './PublicForms.css';

const emptyContact = { name: '', email: '', phone: '' };

function PublicForms() {
  const [type, setType] = useState('location');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  // location fields
  const [locationData, setLocationData] = useState({ name: '', address: '', lat: '', lng: '' });
  const [voucherData, setVoucherData] = useState({ title: '', description: '' });
  const [newsData, setNewsData] = useState({ title: '', body: '' });
  const [contact, setContact] = useState(emptyContact);

  const reset = () => {
    setLocationData({ name: '', address: '', lat: '', lng: '' });
    setVoucherData({ title: '', description: '' });
    setNewsData({ title: '', body: '' });
    setContact(emptyContact);
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      let data = {};
      if (type === 'location') data = { ...locationData };
      if (type === 'voucher') data = { ...voucherData };
      if (type === 'news') data = { ...newsData };

      const payload = { type, data, contact };

      const res = await axios.post('/api/forms', payload);
      setMessage(res.data?.message || 'Submitted successfully');
      reset();
    } catch (err) {
      console.error('submit error', err);
      const msg = err?.response?.data?.message || err.message || 'Submit failed';
      setMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="public-forms page-container">
      <h2>Public Requests</h2>
      <p>Submit a request to register a location, request a voucher, or submit news.</p>

      <div className="pf-tabs">
        <div className={`pf-tab ${type === 'location' ? 'active' : ''}`} onClick={() => setType('location')}>Bản đồ</div>
        <div className={`pf-tab ${type === 'voucher' ? 'active' : ''}`} onClick={() => setType('voucher')}>Voucher</div>
        <div className={`pf-tab ${type === 'news' ? 'active' : ''}`} onClick={() => setType('news')}>Tin tức</div>
      </div>

      <form className="pf-form" onSubmit={handleSubmit}>
        <div className="pf-card">
          {type === 'location' && (
            <>
              <div className="pf-field">
                <label>Tên</label>
                <input className="pf-input" value={locationData.name} onChange={(e) => setLocationData({ ...locationData, name: e.target.value })} required />
              </div>
              <div className="pf-field">
                <label>Địa chỉ</label>
                <input className="pf-input" value={locationData.address} onChange={(e) => setLocationData({ ...locationData, address: e.target.value })} required />
              </div>
              <div className="pf-field">
                <label>Latitude</label>
                <input className="pf-input" value={locationData.lat} onChange={(e) => setLocationData({ ...locationData, lat: e.target.value })} />
              </div>
              <div className="pf-field">
                <label>Longitude</label>
                <input className="pf-input" value={locationData.lng} onChange={(e) => setLocationData({ ...locationData, lng: e.target.value })} />
              </div>
            </>
          )}

          {type === 'voucher' && (
            <>
              <div className="pf-field">
                <label>Title</label>
                <input className="pf-input" value={voucherData.title} onChange={(e) => setVoucherData({ ...voucherData, title: e.target.value })} required />
              </div>
              <div className="pf-field">
                <label>Description</label>
                <textarea className="pf-input" value={voucherData.description} onChange={(e) => setVoucherData({ ...voucherData, description: e.target.value })} required />
              </div>
            </>
          )}

          {type === 'news' && (
            <>
              <div className="pf-field">
                <label>Tiêu đề</label>
                <input className="pf-input" value={newsData.title} onChange={(e) => setNewsData({ ...newsData, title: e.target.value })} required />
              </div>
              <div className="pf-field">
                <label>Nội dung</label>
                <textarea className="pf-input" value={newsData.body} onChange={(e) => setNewsData({ ...newsData, body: e.target.value })} required />
              </div>
            </>
          )}
        </div>

        <div className="pf-card">
          <h4 style={{ marginTop: 0 }}>Thông tin liên hệ (tùy chọn)</h4>
          <div className="pf-field">
            <label>Tên</label>
            <input className="pf-input" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
          </div>
          <div className="pf-field">
            <label>Email</label>
            <input className="pf-input" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
          </div>
          <div className="pf-field">
            <label>Điện thoại</label>
            <input className="pf-input" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
          </div>
        </div>

        <div className="pf-actions">
          <button className="btn-pf primary" type="submit" disabled={submitting}>{submitting ? 'Đang gửi...' : 'Gửi'}</button>
          <button className="btn-pf ghost" type="button" onClick={reset}>Đặt lại</button>
        </div>

        {message && <div className="pf-message">{message}</div>}
      </form>
    </div>
  );
}

export default PublicForms;
