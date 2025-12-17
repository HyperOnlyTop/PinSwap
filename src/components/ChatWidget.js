import React, { useState, useEffect, useRef } from 'react';
import './ChatWidget.css';

export default function ChatWidget({
  apiBase = "http://localhost:5000"
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sessionId] = useState(() => `sess-${Date.now()}`);
  
  // STATE MỚI: Quản lý hiển thị bong bóng thông báo lớn
  const [isBubbleVisible, setIsBubbleVisible] = useState(() => {
    // Ẩn bubble nếu người dùng đã từng đóng hoặc đã mở chat
    return localStorage.getItem('chatBubbleHidden') !== 'true';
  });

  const messagesRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto scroll khi có tin nhắn mới
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, open]);

  // Load old messages từ LocalStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`chat:${sessionId}`);
      if (raw) setMessages(JSON.parse(raw));
    } catch (_) {}
  }, [sessionId]);

  // Save messages vào LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(`chat:${sessionId}`, JSON.stringify(messages));
    } catch (_) {}
  }, [messages, sessionId]);

  // Auto focus textarea khi mở panel
  useEffect(() => {
    if (open && textareaRef.current) textareaRef.current.focus();
  }, [open]);

  // --- HÀM ẨN BONG BÓNG CHAT LỚN ---
  const hideBubble = (e) => {
    e.stopPropagation(); 
    setIsBubbleVisible(false);
    localStorage.setItem('chatBubbleHidden', 'true');
  };

  // --- SEND MESSAGE ---
  const sendMessage = async (messageTextParam) => {
    const text = messageTextParam || input.trim();
    
    if (!text || loading) return;

    if (!messageTextParam) {
        setInput('');
    }
    setError(null);

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      time: Date.now()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${apiBase}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sessionId, message: text })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Lỗi server');
      }

      const data = await res.json();

      const botText = data?.reply || 'Không có phản hồi từ mô hình.';
      const botMsg = {
        id: `b-${Date.now()}`,
        role: 'assistant',
        text: botText,
        time: Date.now()
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      setError('Không thể kết nối tới server chat');

      setMessages(prev => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'assistant',
          text: '⚠ Lỗi kết nối tới server. Vui lòng thử lại.',
          time: Date.now()
        }
      ]);
    } finally {
      setLoading(false);
      if (textareaRef.current) textareaRef.current.focus();
    }
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = e => {
    setInput(e.target.value);
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(200, ta.scrollHeight) + 'px';
    }
  };

  const clearChat = () => {
    setMessages([]);
    try {
      localStorage.removeItem(`chat:${sessionId}`);
    } catch (_) {}
  };

  const suggestedQuestions = [
    "PinSwap là gì?",
    "Có bao nhiêu địa điểm thu gom?",
    "Voucher nào đang có?",
    "Tôi có bao nhiêu điểm?",
    "Làm sao kiếm điểm nhanh?"
  ];

  const handleSuggestedQuestionAndSend = (question) => {
    setInput(question);
    sendMessage(question);
  };

  // Hàm mở chat và ẩn bubble lớn
  const openChatAndHideBubble = () => {
    setOpen(true);
    // Vô hiệu hóa bubble lớn nếu chưa ẩn
    if (isBubbleVisible) {
        setIsBubbleVisible(false);
        localStorage.setItem('chatBubbleHidden', 'true');
    }
  };

  return (
    <div className={`chat-widget ${open ? 'open' : ''}`}>
      
      {/* 1. KHỐI BONG BÓNG CHAT LỚN (Pop-up thông báo) */}
      {!open && isBubbleVisible && ( 
          <div className="chat-bubble">
              <div className="bubble-icon-wrapper">
                  🤖 
              </div>
              <span className="bubble-text">Bạn cần hỗ trợ gì?</span>
              <button className="bubble-close-btn" onClick={hideBubble}>
                  ✕
              </button>
          </div>
      )}

      {/* 2. NÚT BẤM CHÍNH (Floating button - hình tròn Avatar) */}
      <div className="chat-button" onClick={openChatAndHideBubble}>
          {/* Bong bóng lời nói nhỏ (giả lập icon 3 chấm) */}
          <div className="chat-avatar-bubble">...</div> 
          
          {/* Khuôn chứa Avatar Robot */}
          <div className="chat-avatar-wrapper">
              {/* Vị trí để bạn chèn ảnh/icon robot thật sự */}
              🤖 
          </div>
      </div>

      {/* 3. Chat panel */}
      <div className="chat-panel">
        <div className="chat-header">
          <div className="chat-title">Trợ lý AI</div> 

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="chat-clear" onClick={clearChat}>
              Xóa
            </button>
            <button className="chat-close" onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>
        </div>

        <div className="chat-body" ref={messagesRef}>
          {messages.length === 0 && (
            <div className="chat-welcome">
              <div className="chat-empty">
                <strong>🌱 Xin chào!</strong>
                <p>Tôi là trợ lý AI của PinSwap. Tôi có thể giúp bạn:</p>
                <ul>
                  <li>Tìm hiểu về PinSwap</li>
                  <li>Hướng dẫn cách sử dụng</li>
                  <li>Giải đáp thắc mắc</li>
                </ul>
              </div>
              
              <div className="suggested-questions">
                <p><strong>Câu hỏi gợi ý:</strong></p>
                {suggestedQuestions.map((q, i) => (
                  <button 
                    key={i} 
                    className="suggested-btn"
                    onClick={() => handleSuggestedQuestionAndSend(q)} 
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(m => (
            <div key={m.id} className={`chat-message ${m.role}`}>
              <div className="chat-message-text">{m.text}</div>
            </div>
          ))}

          {loading && (
            <div className="chat-message assistant">
              <div className="chat-message-text">Đang tải...</div>
            </div>
          )}

          {error && <div className="chat-error">{error}</div>}
        </div>

        <div className="chat-footer">
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder="Gõ câu hỏi..."
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
          />

          <button
            className="chat-send"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
          >
            {loading ? '...' : 'Gửi'}
          </button>
        </div>
      </div>
    </div>
  );
}