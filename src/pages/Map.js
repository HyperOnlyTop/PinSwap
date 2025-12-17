import React, { useState, useEffect, useRef } from 'react';
import { FaMapMarkerAlt, FaPhone, FaClock, FaDirections, FaFilter, FaQrcode, FaTimes, FaCopy } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import LocationQRScanner from '../components/LocationQRScanner';
import { useAuth } from '../contexts/AuthContext';
import './Map.css';

// Fix default icon paths for leaflet when bundled
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

function Recenter({ latlng }) {
  const map = useMap();
  useEffect(() => {
    if (latlng) map.setView(latlng, map.getZoom(), { animate: true });
  }, [latlng, map]);
  return null;
}

const Map = () => {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [mapCenter, setMapCenter] = useState([10.7769, 106.7009]);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrCodeError, setQrCodeError] = useState(false);
  const { user, fetchMe } = useAuth();
  const mapRef = useRef();

  const [locations, setLocations] = useState([]);
  const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  // fetch locations from backend
  useEffect(() => {
    let mounted = true;
    const API = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    // Only fetch active locations so deleted ones don't appear on the map
    fetch(`${API}/api/locations?status=active`)
      .then(res => res.json())
      .then(data => {
        if (!mounted) return;
        // map backend shape to frontend expected shape
        const mapped = (Array.isArray(data) ? data : []).map((item) => ({
          id: item._id,
          name: item.name,
          type: item.type,
          address: item.address,
          phone: item.phone || '',
          hours: item.openHours || '',
          coordinates: { lat: item.latitude, lng: item.longitude },
          rating: item.rating || 4.0,
          pinCount: item.pinCount || 0,
          qrCode: item.qrCode || null,
        }));
        setLocations(mapped);
      })
      .catch(err => {
        console.error('Failed to load locations', err);
      });
    return () => { mounted = false; };
  }, []);

  const filterTypes = [
    { id: 'all', name: 'Tất cả', icon: '📍' },
    { id: 'shopping', name: 'Mua sắm', icon: '🛒' },
    { id: 'education', name: 'Giáo dục', icon: '🎓' },
    { id: 'park', name: 'Công viên', icon: '🌳' },
    { id: 'healthcare', name: 'Y tế', icon: '🏥' }
  ];

  const filteredLocations = locations.filter(location => 
    filterType === 'all' || location.type === filterType
  );

  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    setQrCodeError(false); // Reset error when selecting new location
    const latlng = [location.coordinates.lat, location.coordinates.lng];
    setMapCenter(latlng);
    if (mapRef.current) {
      try { mapRef.current.setView(latlng, 14); } catch (e) { /* ignore */ }
    }
  };

  // Try to use browser geolocation to center map initially
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setMapCenter([latitude, longitude]);
      },
      (err) => {
        // ignore if denied or unavailable
      },
      { enableHighAccuracy: false, timeout: 5000 }
    );
  }, []);

  const handleDirections = (location) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${location.coordinates.lat},${location.coordinates.lng}`;
    window.open(url, '_blank');
  };

  const handleQRSuccess = async (data) => {
    try {
      // Persist checked-in location id for short time so PinCollection can attribute subsequent submissions
      if (data && data.checkIn && data.checkIn.locationId) {
        const payload = { id: data.checkIn.locationId, ts: Date.now() };
        try { localStorage.setItem('checkedInLocation', JSON.stringify(payload)); } catch (e) { /* ignore */ }
      }
    } finally {
      // Refresh user data to update points
      if (fetchMe) await fetchMe();
    }
  };

  return (
    <div className="map-page">
      {showQRScanner && (
        <LocationQRScanner 
          onClose={() => setShowQRScanner(false)}
          onSuccess={handleQRSuccess}
        />
      )}
      
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Bản đồ điểm thu gom</h1>
            <p>Tìm các điểm thu gom pin gần bạn nhất</p>
          </div>
          {user && user.role === 'citizen' && (
            <button 
              className="btn-qr-scan"
              onClick={() => setShowQRScanner(true)}
            >
              <FaQrcode /> Quét QR Check-in
            </button>
          )}
        </div>

        <div className="map-content">
          <div className="map-container">
            <MapContainer
              center={mapCenter}
              zoom={13}
              style={{ height: '100%', width: '100%', borderRadius: 12 }}
              whenCreated={(mapInstance) => { mapRef.current = mapInstance; }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Recenter latlng={selectedLocation ? [selectedLocation.coordinates.lat, selectedLocation.coordinates.lng] : mapCenter} />
              {filteredLocations.map(loc => (
                <Marker
                  key={loc.id}
                  position={[loc.coordinates.lat, loc.coordinates.lng]}
                  eventHandlers={{ click: () => setSelectedLocation(loc) }}
                >
                  <Popup>
                    <div style={{ minWidth: 180 }}>
                      <h4 style={{ margin: '4px 0' }}>{loc.name}</h4>
                      <div style={{ fontSize: 13 }}>{loc.address}</div>
                      {loc.qrCode ? (
                        <div style={{ marginTop: 8, textAlign: 'center' }}>
                          <img
                            src={`${API}/api/locations/${loc.id}/qrcode`}
                            alt="QR code"
                            style={{ width: 150, height: 150, objectFit: 'contain', borderRadius: 6 }}
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = '<div style="padding: 20px; color: #666; font-size: 0.85rem;">QR code không khả dụng</div>';
                            }}
                          />
                          <div style={{ marginTop: 6 }}>
                            <a className="btn btn-sm" href={`${API}/api/locations/${loc.id}/qrcode`} download={`${loc.name}-qr.png`}>Tải QR</a>
                          </div>
                        </div>
                      ) : (
                        <div style={{ marginTop: 8, padding: '10px', background: '#fff3cd', borderRadius: 6, fontSize: '0.85rem', color: '#856404' }}>
                          Chưa có QR code
                        </div>
                      )}
                      <div style={{ marginTop: 6 }}>
                        <button className="btn btn-primary btn-sm" onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${loc.coordinates.lat},${loc.coordinates.lng}`, '_blank')}>Chỉ đường</button>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          {/* Sidebar */}
          <div className="map-sidebar">
            {/* Filter */}
            <div className="filter-section">
              <h3>
                <FaFilter /> Lọc theo loại
              </h3>
              <div className="filter-buttons">
                {filterTypes.map(type => (
                  <button
                    key={type.id}
                    className={`filter-btn ${filterType === type.id ? 'active' : ''}`}
                    onClick={() => setFilterType(type.id)}
                  >
                    <span className="filter-icon">{type.icon}</span>
                    <span className="filter-name">{type.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Locations List */}
            <div className="locations-section">
              <h3>Điểm thu gom ({filteredLocations.length})</h3>
              <div className="locations-list">
                {filteredLocations.map(location => (
                  <div
                    key={location.id}
                    className={`location-card ${selectedLocation?.id === location.id ? 'selected' : ''}`}
                    onClick={() => handleLocationSelect(location)}
                  >
                    <div className="location-header">
                      <h4>{location.name}</h4>
                      <div className="location-rating">
                        ⭐ {location.rating}
                      </div>
                    </div>
                    
                    <div className="location-info">
                      <div className="location-address">
                        <FaMapMarkerAlt />
                        <span>{location.address}</span>
                      </div>
                      
                      <div className="location-hours">
                        <FaClock />
                        <span>{location.hours}</span>
                      </div>
                      
                      <div className="location-stats">
                        <span className="pin-count">{location.pinCount} pin</span>
                      </div>
                    </div>
                    
                    <div className="location-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDirections(location);
                        }}
                      >
                        <FaDirections /> Chỉ đường
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Location Details Modal */}
        {selectedLocation && (
          <div className="location-modal">
            <div className="modal-content">
              <div className="modal-header">
                <h2>{selectedLocation.name}</h2>
                <button
                  className="modal-close"
                  onClick={() => setSelectedLocation(null)}
                  title="Đóng"
                >
                  <FaTimes />
                </button>
              </div>
              
              <div className="modal-body">
                <div className="location-details">
                  <div className="detail-item">
                    <FaMapMarkerAlt />
                    <span>{selectedLocation.address}</span>
                  </div>
                  
                  <div className="detail-item">
                    <FaPhone />
                    <span>{selectedLocation.phone}</span>
                  </div>
                  
                  <div className="detail-item">
                    <FaClock />
                    <span>{selectedLocation.hours}</span>
                  </div>
                  
                  <div className="detail-item">
                    <span className="rating">⭐ {selectedLocation.rating}</span>
                    <span className="pin-count">{selectedLocation.pinCount} pin đã thu gom</span>
                  </div>
                </div>
                
                <div style={{ marginTop: 16, textAlign: 'center' }}>
                  <h4>QR Check-in</h4>
                  {selectedLocation.qrCode ? (
                    <>
                      {/* Hiển thị mã QR code dạng text */}
                      <div style={{ 
                        marginBottom: '15px',
                        padding: '12px',
                        background: '#f8f9fa',
                        borderRadius: '8px',
                        border: '1px solid #dee2e6'
                      }}>
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'space-between',
                          gap: '10px'
                        }}>
                          <div style={{ flex: 1, textAlign: 'left' }}>
                            <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '4px' }}>
                              Mã QR Code:
                            </div>
                            <div style={{ 
                              fontFamily: 'monospace', 
                              fontSize: '1.1rem', 
                              fontWeight: '600',
                              color: '#28a745',
                              wordBreak: 'break-all'
                            }}>
                              {selectedLocation.qrCode}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(selectedLocation.qrCode).then(() => {
                                toast.success('Đã sao chép mã QR code!');
                              }).catch(() => {
                                toast.error('Không thể sao chép');
                              });
                            }}
                            style={{
                              padding: '8px 12px',
                              background: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '0.85rem',
                              transition: 'background 0.2s'
                            }}
                            onMouseOver={(e) => e.target.style.background = '#218838'}
                            onMouseOut={(e) => e.target.style.background = '#28a745'}
                            title="Sao chép mã"
                          >
                            <FaCopy /> Sao chép
                          </button>
                        </div>
                      </div>

                      {/* Hiển thị QR code image */}
                      <div style={{ 
                        width: 220, 
                        height: 220, 
                        margin: '0 auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#f8f9fa',
                        borderRadius: 8,
                        border: '2px dashed #dee2e6'
                      }}>
                        {!qrCodeError ? (
                          <img
                            src={`${API}/api/locations/${selectedLocation.id}/qrcode`}
                            alt="QR code"
                            style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 8 }}
                            onError={() => {
                              console.error('Failed to load QR code image');
                              setQrCodeError(true);
                            }}
                            onLoad={() => setQrCodeError(false)}
                          />
                        ) : (
                          <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                            <FaQrcode size={48} style={{ marginBottom: '10px', opacity: 0.3 }} />
                            <p style={{ margin: 0, fontSize: '0.9rem' }}>Không thể tải QR code</p>
                            <button 
                              className="btn btn-sm" 
                              onClick={() => {
                                setQrCodeError(false);
                                // Force reload by adding timestamp
                                const img = document.querySelector(`img[alt="QR code"]`);
                                if (img) {
                                  img.src = `${API}/api/locations/${selectedLocation.id}/qrcode?t=${Date.now()}`;
                                }
                              }}
                              style={{ marginTop: '10px' }}
                            >
                              Thử lại
                            </button>
                          </div>
                        )}
                      </div>
                      {!qrCodeError && (
                        <div style={{ marginTop: 8 }}>
                          <a 
                            className="btn" 
                            href={`${API}/api/locations/${selectedLocation.id}/qrcode`} 
                            download={`${selectedLocation.name}-qr.png`}
                          >
                            Tải QR
                          </a>
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ 
                      padding: '20px', 
                      background: '#fff3cd', 
                      borderRadius: 8,
                      color: '#856404'
                    }}>
                      <FaQrcode size={32} style={{ marginBottom: '10px', opacity: 0.5 }} />
                      <p style={{ margin: 0, fontSize: '0.9rem' }}>
                        Địa điểm này chưa có QR code. Vui lòng liên hệ admin để tạo QR code.
                      </p>
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => handleDirections(selectedLocation)}
                  >
                    <FaDirections /> Chỉ đường
                  </button>
                  <button className="btn btn-secondary">
                    Check-in QR
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Map;
