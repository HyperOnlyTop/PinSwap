import React from 'react';
import './DuplicateWarning.css';

const DuplicateWarning = ({ error, onClose }) => {
  if (!error) return null;

  return (
    <div className="duplicate-warning">
      <div className="warning-container">
        <div className="warning-header">
          <span className="warning-icon">⚠️</span>
          <h3>Cảnh báo: Ảnh trùng lặp</h3>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="warning-body">
          <p className="warning-message">{error}</p>
          <p className="warning-hint">
            Hệ thống đã phát hiện ảnh này đã được sử dụng trước đó. 
            Vui lòng chụp hoặc chọn một ảnh khác để tiếp tục thu thập pin.
          </p>
        </div>
        <div className="warning-actions">
          <button className="btn btn-primary" onClick={onClose}>Hiểu rồi</button>
        </div>
      </div>
    </div>
  );
};

export default DuplicateWarning;
