import React, { useRef, useState, useEffect } from 'react';
import './PinScanner.css';
import { usePin } from '../contexts/PinContext';

const PinScanner = ({ onResult }) => {
  const videoRef = useRef(null);
  const captureCanvasRef = useRef(null); // hidden capture canvas
  const previewImgRef = useRef(null);
  const overlayRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]); // store per-file responses
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewUrls, setPreviewUrls] = useState([]);
  const previewUrlsRef = useRef([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const { pinTypes, getPinTypeByName } = usePin();
  const [mappedDetections, setMappedDetections] = useState([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [duplicateError, setDuplicateError] = useState(null);
  const lastFileRef = useRef(null);
  const onResultRef = useRef(onResult);

  // Keep onResult ref updated without triggering effect
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // Notify parent when aggregated results change, but do it from an effect
  useEffect(() => {
    if (typeof onResultRef.current === 'function') {
      // only notify parent when we have meaningful data to avoid
      // triggering handlers on initial mount with empty state
      const hasData = (results && results.length > 0) || (mappedDetections && mappedDetections.length > 0) || lastFileRef.current || previewUrls.length > 0 || previewUrl;
      if (!hasData) return;
      try {
        onResultRef.current({ results, mappedDetections, totalPoints, lastFile: lastFileRef.current, previewUrl, previewUrls });
      } catch (e) {
        console.warn('onResult handler error', e);
      }
    }
  }, [results, mappedDetections, totalPoints, previewUrl, previewUrls]);

  useEffect(() => {
    return () => {
      // cleanup camera on unmount
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (previewUrlsRef.current && previewUrlsRef.current.length) {
        previewUrlsRef.current.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setStreaming(true);
    } catch (err) {
      console.error('Camera start error', err);
      alert('Không thể truy cập camera. Vui lòng kiểm tra quyền và thử lại.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setStreaming(false);
  };

  const capture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
      // store last file for parent consumption
      lastFileRef.current = file;
      // show preview from capture
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setPreviewUrls((prev) => {
        const next = [...prev, url];
        previewUrlsRef.current = next;
        return next;
      });
      uploadFile(file);
    }, 'image/jpeg', 0.95);
  };

  const onFileChange = async (e) => {
    const files = e.target.files && Array.from(e.target.files || []);
    if (!files || files.length === 0) return;
    // clear previous combined results
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setResults([]);
    setMappedDetections([]);
    setTotalPoints(0);

    // upload files sequentially to avoid overwhelming python processes
    for (const file of files) {
      const url = URL.createObjectURL(file);
      // set previewUrl to the latest capture URL (do not revoke previous here,
      // they are kept in `previewUrls` for gallery display until component unmount)
      setPreviewUrl(url);
      setPreviewUrls((prev) => {
        const next = [...prev, url];
        previewUrlsRef.current = next;
        return next;
      });
      // store last file for parent consumption
      lastFileRef.current = file;
      // upload and wait for result before next
      // keep reset=false so we accumulate results across files
      // but await to keep server load reasonable
      // eslint-disable-next-line no-await-in-loop
      await uploadFile(file, false);
    }
  };

  const uploadFile = async (file, reset = true) => {
    setLoading(true);
    setDuplicateError(null);
    if (reset) {
      setResults([]);
      setMappedDetections([]);
      setTotalPoints(0);
    }
    const form = new FormData();
    form.append('image', file);

    try {
      const res = await fetch('/api/scan/pin', {
        method: 'POST',
        body: form,
      });
      
      const data = await res.json();
      
      // Check for duplicate image error
      if (!res.ok) {
        if (data.used) {
          setDuplicateError(data.error || 'Ảnh đã từng được sử dụng');
          console.warn('Duplicate image detected:', data.error);
        } else {
          throw new Error(data.error || 'Server returned ' + res.status);
        }
        return;
      }

      // append per-file result and get its index
      let fileIndex = 0;
      setResults((prev) => {
        fileIndex = prev.length;
        return [...prev, data];
      });

      // map detections and attach file info
      const mapped = mapDetectionsToPinTypes(data.detections || [], data).map(m => ({ ...m, fileIndex, fileName: file.name }));
      setMappedDetections((prev) => [...prev, ...mapped]);

      // Use same default points fallback as parent (10 points) when pinType is not identified
      const pointsThisFile = mapped.reduce((s, m) => s + (m.pinType ? m.pinType.points : 10), 0);
      setTotalPoints((prev) => prev + pointsThisFile);

      setTimeout(() => {
        try { drawDetections(data); } catch (e) { /* ignore */ }
      }, 200);
    } catch (err) {
      console.error('Upload error', err);
      alert('Lỗi khi gửi ảnh: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const drawDetections = (data) => {
    const img = previewImgRef.current;
    const overlay = overlayRef.current;
    if (!img || !overlay || !data || !Array.isArray(data.detections)) return;
    const ctx = overlay.getContext('2d');
    // size overlay to displayed image
    overlay.width = img.clientWidth;
    overlay.height = img.clientHeight;
    ctx.clearRect(0, 0, overlay.width, overlay.height);

    const scaleX = img.clientWidth / (img.naturalWidth || img.clientWidth);
    const scaleY = img.clientHeight / (img.naturalHeight || img.clientHeight);

    ctx.lineWidth = Math.max(2, Math.round(2 * Math.max(scaleX, scaleY)));
    ctx.strokeStyle = 'rgba(0,150,255,0.9)';
    ctx.fillStyle = 'rgba(0,150,255,0.8)';
    ctx.font = '14px Arial';

    data.detections.forEach((d, i) => {
      const box = d.box || d.bbox || null;
      if (!box || box.length < 4) return;
      const [x1, y1, x2, y2] = box;
      const w = (x2 - x1) * scaleX;
      const h = (y2 - y1) * scaleY;
      const x = x1 * scaleX;
      const y = y1 * scaleY;
      ctx.strokeRect(x, y, w, h);
      const label = (d.label || d.class || d.name || 'obj') + (d.score ? ` ${(d.score||d.conf||0).toFixed(2)}` : '');
      const textW = ctx.measureText(label).width + 8;
      ctx.fillRect(x, Math.max(0, y - 22), textW, 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 4, Math.max(12, y - 8));
      ctx.fillStyle = 'rgba(0,150,255,0.8)';
    });
  };

  const normalizeLabel = (label) => {
    if (!label) return '';
    return String(label).trim();
  };

  const mapDetectionsToPinTypes = (detections = [], data) => {
    // detections: array of objects with label/ocr/score
    const mapped = (detections || []).map((d, i) => {
      const label = normalizeLabel(d.label || d.name || d.class || d.ocr || '');
      let pinType = null;
      if (label) {
        // exact match
        pinType = getPinTypeByName(label);
        // try with/without leading 'Pin '
        if (!pinType) {
          const stripped = label.replace(/^Pin\s*/i, '');
          pinType = getPinTypeByName('Pin ' + stripped) || getPinTypeByName(stripped);
        }
        // try contains match
        if (!pinType) {
          const up = label.toLowerCase();
          pinType = pinTypes.find(p => p.name.toLowerCase().includes(up) || up.includes(p.name.toLowerCase()));
        }
      }
      return {
        index: i,
        raw: d,
        label,
        pinType: pinType || null,
      };
    });
    return mapped;
  };

  // when preview image loads, redraw detections for the visible preview (last uploaded)
  const onPreviewLoad = () => {
    if (results && results.length > 0) {
      const last = results[results.length - 1];
      drawDetections(last);
    }
  };

  return (
    <div className="pin-scanner">
      <div className="scanner-controls">
        <label className="file-label">
          Chọn ảnh từ máy
          <input type="file" accept="image/*" onChange={onFileChange} multiple />
        </label>

        <div className="camera-controls">
          {!streaming ? (
            <button className="btn btn-secondary" onClick={startCamera}>Bật camera</button>
          ) : (
            <>
              <button className="btn btn-danger" onClick={stopCamera}>Tắt camera</button>
              <button className="btn btn-primary" onClick={capture}>Chụp & gửi</button>
            </>
          )}
        </div>
      </div>

      <div className="scanner-preview">
        {streaming ? (
          <video ref={videoRef} className="scanner-video" playsInline muted />
        ) : (
          previewUrl ? (
            <div className="preview-wrap">
              <img ref={previewImgRef} src={previewUrl} alt="preview" onLoad={onPreviewLoad} />
              <canvas ref={overlayRef} className="overlay-canvas" />
            </div>
          ) : (
            <div className="preview-placeholder">Ảnh sẽ xuất hiện ở đây</div>
          )
        )}
      </div>

      <canvas ref={captureCanvasRef} style={{ display: 'none' }} />

      <div className="scanner-status">
        {loading && <div className="loading">Đang gửi ảnh...</div>}
        {duplicateError && (
          <div className="duplicate-error-alert">
            <div className="error-icon">⚠️</div>
            <div className="error-content">
              <h4>Ảnh đã được sử dụng</h4>
              <p>{duplicateError}</p>
              <button className="btn btn-sm" onClick={() => setDuplicateError(null)}>Đóng</button>
            </div>
          </div>
        )}
        {(mappedDetections && mappedDetections.length > 0) && (
          <div className="scan-result">
            <h4>Kết quả phát hiện</h4>
            <div className="detections">
              {mappedDetections.length > 0 ? mappedDetections.map((m, idx) => (
                <div className="detection" key={`${m.fileIndex}-${m.index}-${idx}`}>
                  <div className="detection-info">
                    <strong>{m.label || 'unknown'}</strong>
                    <span> {m.raw && (m.raw.confidence || m.raw.conf || m.raw.score) ? `(${(m.raw.confidence || m.raw.conf || m.raw.score).toFixed(2)})` : ''}</span>
                    <div style={{ fontSize: 13, color: '#666' }}>{m.pinType ? `${m.pinType.name} — ${m.pinType.points} điểm` : 'Loại chưa xác định'}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{m.fileName}</div>
                  </div>
                  {results && results[m.fileIndex] && results[m.fileIndex].crops && results[m.fileIndex].crops[m.index] && (
                    <img 
                      src={results[m.fileIndex].crops[m.index]} 
                      alt={`crop-${m.fileIndex}-${m.index}`} 
                      onClick={() => window.open(results[m.fileIndex].crops[m.index], '_blank')}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        console.warn('Failed to load crop image:', results[m.fileIndex].crops[m.index]);
                      }}
                    />
                  )}
                </div>
              )) : <div>Không tìm thấy đối tượng nào.</div>}
            </div>
            {/* Points summary */}
            <div style={{ marginTop: 12 }}>
              <strong>Tổng điểm phát hiện: </strong> {totalPoints} điểm
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PinScanner;
