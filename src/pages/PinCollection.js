import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePin } from '../contexts/PinContext';
import { FaCamera, FaList, FaQrcode, FaMapMarkerAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';
import PinScanner from '../components/PinScanner';
import DuplicateWarning from '../components/DuplicateWarning';
import './PinCollection.css';

const PinCollection = () => {
  const { user, fetchMe } = useAuth();
  const { pinTypes, manualPinTypes, addCollectionHistory } = usePin();
  const [activeTab, setActiveTab] = useState('scan');
  const [selectedPin, setSelectedPin] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [manualPhoto, setManualPhoto] = useState(null);
  const [manualPhotoPreview, setManualPhotoPreview] = useState(null);
  const [scanPhotoFile, setScanPhotoFile] = useState(null);
  const [scanPhotoPreviews, setScanPhotoPreviews] = useState([]);
  const [businessesList, setBusinessesList] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [duplicateError, setDuplicateError] = useState(null);
  const lastProcessedRef = useRef(null);
  const [qrResult, setQrResult] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);

  const handlePinSelect = (pin) => { setSelectedPin(pin); setQuantity(1); setScanResult(null); };
  const handleQuantityChange = (e) => { const v = parseInt(e.target.value, 10); if (!isNaN(v) && v > 0) setQuantity(v); };

  // Lấy vị trí hiện tại
  const getCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error('Trình duyệt không hỗ trợ định vị');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Try backend proxy first, fallback to direct coordinates if fails
          const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
          let address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          
          try {
            // Try backend geocoding endpoint if available
            const geocodeRes = await fetch(
              `${API}/api/geocode/reverse?lat=${latitude}&lon=${longitude}`,
              { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }
            );
            if (geocodeRes.ok) {
              const data = await geocodeRes.json();
              // Ensure address is a string, not an object
              if (typeof data.address === 'string') {
                address = data.address;
              } else if (data.address && typeof data.address === 'object') {
                // If backend returns address object, extract display_name or format it
                address = data.address.display_name || data.address.formatted || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
              } else {
                address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
              }
            } else {
              // Fallback: use coordinates directly (no CORS issue)
              address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            }
          } catch (proxyErr) {
            // If backend proxy fails, just use coordinates
            console.warn('Geocoding proxy failed, using coordinates:', proxyErr);
            address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          }
          
          setCurrentLocation({
            address: String(address), // Ensure it's always a string
            latitude,
            longitude
          });
          setLocationLoading(false);
        } catch (err) {
          // Nếu không lấy được địa chỉ, vẫn lưu tọa độ
          console.warn('Geocoding error:', err);
          setCurrentLocation({
            address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            latitude,
            longitude
          });
          setLocationLoading(false);
        }
      },
      (error) => {
        console.error('Geolocation error:', error);
        toast.error('Không thể lấy vị trí. Vui lòng cho phép truy cập vị trí.');
        setLocationLoading(false);
        setCurrentLocation({ address: 'Không xác định được vị trí', latitude: null, longitude: null });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Lấy vị trí khi component mount hoặc khi bắt đầu quét
  useEffect(() => {
    if (user && (activeTab === 'scan' || activeTab === 'manual')) {
      getCurrentLocation();
    }
    // load public businesses when manual tab available
    const loadBusinesses = async () => {
      try {
        const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
        const res = await fetch(`${API}/api/businesses`);
        if (!res.ok) return;
        const j = await res.json();
        setBusinessesList(Array.isArray(j.businesses) ? j.businesses : []);
      } catch (err) { console.warn('load businesses', err); }
    };
    loadBusinesses();
  }, [user, activeTab, getCurrentLocation]);

  const handleSubmitCollection = async () => {
    let payloadItems = [];
    let totalPoints = 0;
    if (scanResult && Array.isArray(scanResult.items) && scanResult.items.length) {
      payloadItems = scanResult.items.map(i => ({ pinType: i.pinType, quantity: Number(i.quantity), points: Number(i.points) }));
      totalPoints = Number(scanResult.totalPoints || payloadItems.reduce((s,i) => s + (i.points * i.quantity), 0));
    } else {
      if (!selectedPin) return toast.error('Vui lòng chọn loại pin');
      payloadItems = [{ pinType: selectedPin.name, quantity: Number(quantity), points: Number(selectedPin.points) }];
      totalPoints = selectedPin.points * quantity;
    }
    try {
      const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = localStorage.getItem('token'); if (!token) return toast.error('Vui lòng đăng nhập');
      const locationText = currentLocation?.address || 'Không xác định được vị trí';
      // If manual submission, require a photo and upload it first
      let photos = [];
      if (activeTab === 'manual') {
        if (!manualPhoto) return toast.error('Vui lòng chụp hoặc chọn ảnh để chờ duyệt');
        try {
          const form = new FormData();
          form.append('file', manualPhoto);
          const up = await fetch(`${API}/api/uploads`, { method: 'POST', body: form });
          const ju = await up.json();
          if (!up.ok) return toast.error(ju.message || 'Upload ảnh thất bại');
          if (ju.url) photos.push(ju.url);
        } catch (err) {
          console.error('upload manual photo', err);
          return toast.error('Lỗi upload ảnh');
        }
      } else if (activeTab === 'scan') {
        // if scan used and we have a captured file, upload it so admin can view
        if (scanPhotoFile) {
          try {
            const form = new FormData();
            form.append('file', scanPhotoFile);
            const up = await fetch(`${API}/api/uploads`, { method: 'POST', body: form });
            const ju = await up.json();
            if (!up.ok) {
              console.warn('scan photo upload failed', ju);
            } else if (ju.url) {
              photos.push(ju.url);
            }
          } catch (err) {
            console.error('upload scan photo', err);
          }
        }
      }

      const res = await fetch(`${API}/api/collections`, { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, 
        body: JSON.stringify({ 
          items: payloadItems, 
          totalPoints, 
          location: locationText, 
          method: activeTab,
          photos,
          businessId: selectedBusinessId || undefined,
          coordinates: currentLocation?.latitude && currentLocation?.longitude ? {
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude
          } : undefined
        }) 
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.message || 'Không thể lưu kết quả thu gom');
      if (data.collection) {
        if (data.collection.status === 'completed') {
          payloadItems.forEach(i => addCollectionHistory({ userId: user.id, pinType: i.pinType, quantity: i.quantity, points: i.points * i.quantity, location: locationText, date: (new Date()).toISOString().slice(0,10), status: 'completed' }));
          toast.success(`Thu gom thành công! Nhận được ${totalPoints} điểm`);
        } else if (data.collection.status === 'pending') {
          // Add to local requests for visibility
          if (typeof addCollectionHistory === 'function') {
            // do not mark as completed; maybe push to collectionRequests in context if exists
          }
          toast.success('Yêu cầu thu gom đã được gửi. Vui lòng chờ duyệt để nhận điểm');
        }
      }
      try { if (typeof fetchMe === 'function') await fetchMe(); } catch (e) { console.warn('fetchMe failed', e); }
      setSelectedPin(null); setQuantity(1); setScanResult(null);
      setManualPhoto(null); setManualPhotoPreview(null);
      setScanPhotoFile(null); setScanPhotoPreviews([]);
    } catch (err) { console.error('submit collection', err); toast.error('Lỗi khi lưu thu gom'); }
  };

  const handlePinDetected = useCallback((data) => {
    if (!data) {
      toast.error('Không phát hiện pin. Vui lòng thử lại.');
      return;
    }

    // Prevent duplicate processing using ref to track last processed data
    const dataKey = JSON.stringify({ 
      mdLen: data.mappedDetections?.length || 0,
      rLen: data.results?.length || 0,
      tp: data.totalPoints || 0
    });
    if (lastProcessedRef.current === dataKey) {
      return; // Skip duplicate call
    }
    lastProcessedRef.current = dataKey;

    // Handle aggregated mappedDetections from PinScanner
    if (Array.isArray(data.mappedDetections) && data.mappedDetections.length) {
      const map = {};
      let total = 0;
      data.mappedDetections.forEach((m) => {
        const name = (m.pinType && m.pinType.name) || m.label || 'Unknown';
        const pointsPer = (m.pinType && m.pinType.points) || 10;
        if (!map[name]) map[name] = { pinType: name, quantity: 0, points: pointsPer };
        map[name].quantity += 1;
        total += pointsPer;
      });
      setSelectedPin(null);
      setScanResult({ items: Object.values(map), totalPoints: total });
      toast.success('Phát hiện nhiều pin, vui lòng xác nhận thu gom');
      return;
    }

    // Handle results array
    if (Array.isArray(data.results) && data.results.length) {
      const last = data.results[data.results.length - 1];
      if (last && Array.isArray(last.detections) && last.detections.length) {
        const first = last.detections[0];
        const label = first && (first.label || first.class || first.name) ? String(first.label || first.class || first.name) : '';
        if (label) {
          let match = pinTypes.find(p => p.name && p.name.toLowerCase() === label.toLowerCase());
          if (!match) {
            match = pinTypes.find((p) => {
              const base = p.name ? p.name.toLowerCase().replace(/^pin\s*/i, '').trim() : '';
              return base === label.toLowerCase() || base.includes(label.toLowerCase()) || label.toLowerCase().includes(base);
            });
          }
          if (match) {
            setSelectedPin(match);
            setScanResult(match);
            toast.success('Quét pin thành công!');
            return;
          }
        }
      }
    }

    // Handle legacy detections array
    if (Array.isArray(data.detections) && data.detections.length) {
      const first = data.detections[0];
      const label = first && (first.label || first.class || first.name) ? String(first.label || first.class || first.name) : '';
      const ocrText = first && first.ocr ? String(first.ocr).trim() : '';

      if (label) {
        const labelLower = label.toLowerCase();
        let match = pinTypes.find((p) => p.name && p.name.toLowerCase() === labelLower);

        if (!match) {
          match = pinTypes.find((p) => {
            const base = p.name ? p.name.toLowerCase().replace(/^pin\s*/i, '').trim() : '';
            return base === labelLower || base.includes(labelLower) || labelLower.includes(base);
          });
        }

        if (!match) {
          match = pinTypes.find((p) => p.name && p.name.toLowerCase().includes(labelLower));
        }

        if (!match && ocrText) {
          const o = ocrText.toLowerCase();
          match = pinTypes.find((p) => p.name && (p.name.toLowerCase().includes(o) || o.includes(p.name.toLowerCase().replace(/^pin\s*/i, '').trim())));
        }

        if (match) {
          setSelectedPin(match);
          setScanResult(match);
          toast.success('Quét pin thành công!');
          return;
        }

        const provisionalName = label && !label.toLowerCase().startsWith('pin') ? `Pin ${label}` : label;
        const provisional = { id: 'detected', name: provisionalName, image: data?.crops?.[0] || '', points: 10 };
        setSelectedPin(provisional);
        setScanResult(provisional);
        toast.success('Phát hiện pin, vui lòng xác nhận loại pin');
        return;
      }
    }

    toast.error('Không phát hiện pin. Vui lòng thử lại.');
  }, [pinTypes]);

  const handleQRScan = async () => {
    try {
      const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = localStorage.getItem('token'); if (!token) return toast.error('Vui lòng đăng nhập');
      if (!currentLocation || !currentLocation.address) return toast.error('Không xác định được vị trí. Vui lòng bật vị trí trước khi quét QR.');
      setQrLoading(true);

      // Prepare a QR checkin collection: award a fixed bonus (50 points)
      const bonusPoints = 50;
      const payloadItems = [{ pinType: 'QR Checkin', quantity: 1, points: bonusPoints }];

      const res = await fetch(`${API}/api/collections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items: payloadItems, totalPoints: bonusPoints, location: currentLocation.address, method: 'qr', coordinates: currentLocation.latitude && currentLocation.longitude ? { latitude: currentLocation.latitude, longitude: currentLocation.longitude } : undefined })
      });
      const data = await res.json();
      if (!res.ok) {
        setQrLoading(false);
        return toast.error(data.message || 'Không thể thực hiện check-in QR');
      }

      // fetch aggregated stats for this location
      try {
        const qs = encodeURIComponent(currentLocation.address);
        const statRes = await fetch(`${API}/api/collections/location-stats?location=${qs}`, { headers: { Authorization: `Bearer ${token}` } });
        const statData = await statRes.json();
        if (statRes.ok) {
          setQrResult({ pointsAwarded: bonusPoints, totalCollections: statData.totalCollections || 0, totalPins: statData.totalPins || 0, totalPoints: statData.totalPoints || 0 });
        } else {
          setQrResult({ pointsAwarded: bonusPoints });
        }
      } catch (err) {
        console.warn('fetch location stats failed', err);
        setQrResult({ pointsAwarded: bonusPoints });
      }

      // refresh user profile
      try { if (typeof fetchMe === 'function') await fetchMe(); } catch (e) { console.warn('fetchMe failed', e); }

      toast.success(`Quét QR thành công! Nhận được ${bonusPoints} điểm`);
      setQrLoading(false);
    } catch (err) {
      console.error('handleQRScan', err);
      setQrLoading(false);
      toast.error('Lỗi khi thực hiện check-in QR');
    }
  };

  if (!user) return (<div className="pin-collection"><div className="container"><div className="text-center"><h2>Vui lòng đăng nhập để sử dụng tính năng này</h2></div></div></div>);

  return (
    <div className="pin-collection">
      <div className="container">
        <div className="page-header"><h1>Thu gom pin</h1><p>Chọn phương thức thu gom pin để tích điểm</p></div>
        <div className="tab-navigation">
          <button className={`tab-btn ${activeTab === 'scan' ? 'active' : ''}`} onClick={() => setActiveTab('scan')}><FaCamera /> Quét camera</button>
          <button className={`tab-btn ${activeTab === 'manual' ? 'active' : ''}`} onClick={() => setActiveTab('manual')}><FaList /> Chọn thủ công</button>
          <button className={`tab-btn ${activeTab === 'qr' ? 'active' : ''}`} onClick={() => setActiveTab('qr')}><FaQrcode /> Check-in QR</button>
        </div>

        <div className="tab-content">
          {activeTab === 'scan' && (
            <div className="scan-section">
              <DuplicateWarning 
                error={duplicateError} 
                onClose={() => setDuplicateError(null)} 
              />
              <div className="scan-area">
                <PinScanner 
                  onResult={(data) => {
                    // Kiểm tra nếu có lỗi duplicate từ PinScanner
                    if (data && data.error && !data.detections) {
                      setDuplicateError(data.error);
                      return;
                    }
                    // capture last file and previews if provided
                    if (data && data.lastFile) setScanPhotoFile(data.lastFile);
                    // combine preview URLs and any detection crops so we show all images
                    if (data) {
                      const combined = [];
                      if (data.previewUrls && Array.isArray(data.previewUrls)) combined.push(...data.previewUrls.filter(Boolean));
                      else if (data.previewUrl) combined.push(data.previewUrl);
                      if (Array.isArray(data.results) && data.results.length) {
                        data.results.forEach(r => {
                          if (r && Array.isArray(r.crops) && r.crops.length) combined.push(...r.crops.filter(Boolean));
                        });
                      }
                      // also include any crops sent at top-level (older API)
                      if (Array.isArray(data.crops) && data.crops.length) combined.push(...data.crops.filter(Boolean));
                      // dedupe by pathname (strip query) to avoid same image shown multiple times
                      const map = new Map();
                      combined.forEach(p => {
                        try { const u = new URL(p); map.set(`${u.origin}${u.pathname}`, map.get(`${u.origin}${u.pathname}`) || p); }
                        catch (e) { map.set(p.split('?')[0], map.get(p.split('?')[0]) || p); }
                      });
                      const unique = Array.from(map.values());
                      if (unique.length) setScanPhotoPreviews(unique);
                    }
                    handlePinDetected(data);
                  }} 
                />

                {scanPhotoPreviews && scanPhotoPreviews.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <h4>Ảnh đã quét</h4>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {scanPhotoPreviews.map((p, i) => (
                        <img key={i} src={p} alt={`scan-${i}`} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 6, cursor: 'pointer' }} onClick={() => window.open(p, '_blank')} />
                      ))}
                    </div>
                  </div>
                )}

                {scanResult && (
                  <div style={{ marginTop: 12 }}>
                    <h4>Loại pin đã nhận diện</h4>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {(scanResult.items && scanResult.items.length ? scanResult.items : [scanResult]).map((it, idx) => (
                        <div key={idx} onClick={() => { if (it.pinType) { const match = manualPinTypes.find(p => p.name === it.pinType || p.name === it.pinType); if (match) setSelectedPin(match); } }} style={{ padding: 8, borderRadius: 6, border: '1px solid #eee', background: '#fff', cursor: 'pointer' }}>
                          <div style={{ fontWeight: 700 }}>{it.pinType || it.name || it.label || 'Không xác định'}</div>
                          <div style={{ fontSize: 12, color: '#666' }}>{it.quantity ? `${it.quantity} cái` : ''} {it.points ? ` — ${it.points} điểm` : ''}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'manual' && (
            <div className="manual-section">
              <h3>Chọn loại pin</h3>
              <div className="pin-grid">
                {manualPinTypes.map(pin => (
                  <div key={pin.id} className={`pin-card ${selectedPin?.id === pin.id ? 'selected' : ''}`} onClick={() => handlePinSelect(pin)}>
                    <img src={pin.image} alt={pin.name} />
                    <h4>{pin.name}</h4>
                    <p>{pin.points} điểm</p>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12 }}>
                <label>Ảnh chứng minh (bắt buộc để chờ duyệt)</label>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <label>Gửi cho doanh nghiệp</label>
                    <select value={selectedBusinessId} onChange={e => setSelectedBusinessId(e.target.value)} className="form-input">
                      <option value="">-- Chọn doanh nghiệp (tùy chọn) --</option>
                      {businessesList.map(b => <option key={b._id} value={b._id}>{b.companyName}</option>)}
                    </select>
                  </div>
                  <input type="file" accept="image/*" onChange={e => {
                    const f = e.target.files && e.target.files[0];
                    if (!f) return; setManualPhoto(f);
                    const reader = new FileReader(); reader.onload = (ev) => setManualPhotoPreview(ev.target.result);
                    reader.readAsDataURL(f);
                  }} />
                  {manualPhotoPreview && (<img src={manualPhotoPreview} alt="preview" style={{ width: 100, height: 80, objectFit: 'cover', borderRadius: 6 }} />)}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'qr' && (
            <div className="qr-section">
              <div className="qr-area">
                <FaQrcode className="qr-icon" />
                <h3>Check-in tại điểm thu gom</h3>
                <p>Quét mã QR tại điểm thu gom để nhận điểm bonus</p>
                <button className="btn btn-primary" onClick={handleQRScan} disabled={qrLoading}>{qrLoading ? 'Đang xử lý...' : 'Quét mã QR'}</button>
                {qrResult && (
                  <div style={{ marginTop: 12, padding: 12, background: '#f1f7ee', borderRadius: 8 }}>
                    <strong>Quét thành công:</strong>
                    <div>- Điểm nhận được: {qrResult.pointsAwarded} điểm</div>
                    {typeof qrResult.totalCollections !== 'undefined' && (<div>- Lần thu tại điểm này: {qrResult.totalCollections}</div>)}
                    {typeof qrResult.totalPins !== 'undefined' && (<div>- Tổng số pin đã thu tại điểm: {qrResult.totalPins}</div>)}
                    {typeof qrResult.totalPoints !== 'undefined' && (<div>- Tổng điểm đã được cộng tại điểm: {qrResult.totalPoints}</div>)}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {(selectedPin || (scanResult && Array.isArray(scanResult.items) && scanResult.items.length)) && (
          <div className="collection-form">
           
            <div className="location-display" style={{ marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FaMapMarkerAlt style={{ color: '#28a745', fontSize: '20px' }} />
              <div style={{ flex: 1 }}>
                <strong style={{ display: 'block', marginBottom: '5px', color: '#333' }}>Vị trí hiện tại:</strong>
                {locationLoading ? (
                  <span style={{ color: '#666' }}>Đang lấy vị trí...</span>
                ) : currentLocation ? (
                  <span style={{ color: '#666', fontSize: '0.9rem' }}>
                    {typeof currentLocation.address === 'string' 
                      ? currentLocation.address 
                      : (currentLocation.address?.display_name || String(currentLocation.address || 'Không xác định'))}
                  </span>
                ) : (
                  <span style={{ color: '#999', fontSize: '0.9rem' }}>Chưa xác định được vị trí</span>
                )}
              </div>
              <button 
                type="button" 
                onClick={getCurrentLocation} 
                style={{ padding: '8px 12px', background: '#28a745', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}
                disabled={locationLoading}
              >
                {locationLoading ? 'Đang tải...' : 'Làm mới'}
              </button>
            </div>

           
            <div style={{ marginBottom: 12 }}>
              <label>Gửi cho doanh nghiệp</label>
              <select value={selectedBusinessId} onChange={e => setSelectedBusinessId(e.target.value)} className="form-input">
                <option value="">-- Chọn doanh nghiệp (tùy chọn) --</option>
                {businessesList.map(b => <option key={b._id} value={b._id}>{b.companyName}</option>)}
              </select>
            </div>

            {scanResult && Array.isArray(scanResult.items) && scanResult.items.length ? (
              <div className="aggregated-summary"><h3>Tổng hợp các pin phát hiện</h3><ul>{scanResult.items.map((it, idx) => (<li key={idx}>{it.pinType} — {it.quantity} cái — {it.points * it.quantity} điểm</li>))}</ul><h4>Tổng điểm: {scanResult.totalPoints} điểm</h4><button className="btn btn-primary btn-large" onClick={handleSubmitCollection}>Xác nhận thu gom ({scanResult.totalPoints} điểm)</button></div>
            ) : (
              <>
                <div className="selected-pin"><img src={selectedPin?.image} alt={selectedPin?.name} /><div className="pin-info"><h3>{selectedPin?.name}</h3><p>{selectedPin?.points} điểm/pin</p></div></div>
                <div className="quantity-section"><label htmlFor="quantity">Số lượng pin:</label><div className="quantity-controls"><button className="quantity-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button><input type="number" id="quantity" value={quantity} onChange={handleQuantityChange} min="1" /><button className="quantity-btn" onClick={() => setQuantity(quantity + 1)}>+</button></div></div>
                <button className="btn btn-primary btn-large" onClick={handleSubmitCollection}>Xác nhận thu gom ({selectedPin ? selectedPin.points * quantity : 0} điểm)</button>
                <div className="points-preview"><h3>Tổng điểm nhận được: {selectedPin ? selectedPin.points * quantity : 0}</h3></div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PinCollection;
