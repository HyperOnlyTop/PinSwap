import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { FaBars, FaTimes, FaUser, FaSignOutAlt } from 'react-icons/fa';
import './Header.css';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const headerRef = useRef(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsUserMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const toggleUserMenu = () => {
    setIsUserMenuOpen(!isUserMenuOpen);
  };

  // update CSS variable for header height so main content offset can adapt
  const updateHeaderHeight = () => {
    try {
      const el = headerRef.current;
      if (!el) return;
      const h = el.offsetHeight || 80;
      document.documentElement.style.setProperty('--header-height', `${h}px`);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);
    return () => window.removeEventListener('resize', updateHeaderHeight);
  }, []);

  // re-calc when menus open/close (they can change header height)
  useEffect(() => { updateHeaderHeight(); }, [isMenuOpen, isUserMenuOpen]);

  return (
    <header className="header" ref={headerRef}>
      <div className="header-content">
        <Link to="/" className="logo">
          
          <img 
            src="/images/battery.png" 
            alt="Pin Swap Logo" 
            className="logo-icon" 
          />
          <span className="logo-text">Pin Swap</span>
        </Link>

        <nav className={`nav ${isMenuOpen ? 'nav-open' : ''}`}>
          <ul className="nav-menu">
            <li><Link to="/" onClick={() => setIsMenuOpen(false)}>Trang chủ</Link></li>
            <li><Link to="/news" onClick={() => setIsMenuOpen(false)}>Tin tức</Link></li>           
            <li><Link to="/events" onClick={() => setIsMenuOpen(false)}>Sự kiện</Link></li>
            <li><Link to="/map" onClick={() => setIsMenuOpen(false)}>Bản đồ</Link></li>
            <li><Link to="/leaderboard" onClick={() => setIsMenuOpen(false)}>Bảng xếp hạng</Link></li>
            <li><Link to="/forms" onClick={() => setIsMenuOpen(false)}>Gửi yêu cầu</Link></li>
            {user && (
              <>
                {(user.role === 'user' || user.role === 'citizen' || user.role === "admin") && (
                  <>
                    <li><Link to="/pin-collection" onClick={() => setIsMenuOpen(false)}>Thu gom pin</Link></li>
                    <li><Link to="/collection-history" onClick={() => setIsMenuOpen(false)}>Lịch sử</Link></li>
                    <li><Link to="/voucher-exchange" onClick={() => setIsMenuOpen(false)}>Đổi voucher</Link></li>
                  </>
                )}
                {(user.role === 'business') && (
                  <>
                    <li><Link to="/business" onClick={() => setIsMenuOpen(false)}>Business Dashboard</Link></li>
                    <li><Link to="/voucher-management" onClick={() => setIsMenuOpen(false)}>Quản lý Voucher</Link></li>
                  </>
                )}
                {(user.role === 'admin' || user.type === 'admin') && (
                  <>
                    <li><Link to="/admin" onClick={() => setIsMenuOpen(false)}>Admin</Link></li>
                  </>
                )}
              </>
            )}
            <li><Link to="/feedback" onClick={() => setIsMenuOpen(false)}>Phản hồi</Link></li>
            
          </ul>
        </nav>

        <div className="user-menu">
          {user ? (
            <div className="user-info">
              
              {/* VỊ TRÍ 1: AVATAR (Bên trái) */}
              <div className="avatar" onClick={toggleUserMenu}>
                {user.avatar ? (
                  <img src={user.avatar} alt="avatar" />
                ) : (
                  <span>{(user.name || '').split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase()}</span>
                )}
                {(user.role === 'citizen' || user.type === 'user' || user.role === 'user') && (
                  <span className="avatar-badge">{user.points} đ</span>
                )}
              </div>

              {/* VỊ TRÍ 2: USER DETAILS (Bên phải Avatar) */}
              <div className="user-details">
                <span className="user-name">{user.name}</span>
                {(user.role === 'citizen' || user.type === 'user' || user.role === 'user') && (
                  <span className="user-points">{user.points} điểm</span>
                )}
              </div>
              
              {isUserMenuOpen && (
                <div className="user-dropdown">
                  <Link to="/dashboard" onClick={() => setIsUserMenuOpen(false)}>
                    <FaUser /> Dashboard
                  </Link>
                  <Link to="/profile" onClick={() => setIsUserMenuOpen(false)}>
                    <FaUser /> Hồ sơ
                  </Link>
                  {(user.role === 'user' || user.role === 'citizen') && (
                    <Link to="/collection-history" onClick={() => setIsUserMenuOpen(false)}>
                      🔋 Lịch sử thu gom
                    </Link>
                  )}
                  {(user.role === 'business' ) && (
                    <>
                      <Link to="/business" onClick={() => setIsUserMenuOpen(false)}>
                        🧾 Business Dashboard
                      </Link>
                      <Link to="/voucher-management" onClick={() => setIsUserMenuOpen(false)}>
                        🎁 Quản lý Voucher
                      </Link>
                    </>
                  )}
                  <button onClick={handleLogout}>
                    <FaSignOutAlt /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-secondary">Đăng nhập</Link>
              <Link to="/register" className="btn btn-primary">Đăng ký</Link>
            </div>
          )}

          <button className="menu-toggle" onClick={toggleMenu}>
            {isMenuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;