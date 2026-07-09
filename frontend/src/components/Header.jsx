import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Settings, Bell, Calendar, Car, CreditCard, Home } from 'lucide-react';

const Header = () => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [userName, setUserName] = useState('User');
  const [userPhoto, setUserPhoto] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const userFromUrl = params.get('user');

    if (userFromUrl) {
      setUserName(userFromUrl);
      localStorage.setItem('calRideUser', userFromUrl);
    } else {
      const storedUser = localStorage.getItem('calRideUser');
      if (storedUser) setUserName(storedUser);
    }

    const storedPhoto = localStorage.getItem('calRidePhoto');
    if (storedPhoto) setUserPhoto(storedPhoto);

    const handleMessage = (event) => {
      if (event.origin.startsWith('http://localhost') && event.data?.type === 'CALRIDE_PHOTO') {
        const photo = event.data.photo;
        setUserPhoto(photo);
        try { localStorage.setItem('calRidePhoto', photo); } catch(e) {}
        event.source.postMessage({ type: 'CALRIDE_PHOTO_RECEIVED' }, event.origin);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [location.search]);

  // Display name: first segment before '@' or space, capitalised
  const displayName = (() => {
    const n = userName.includes('@') ? userName.split('@')[0] : userName.split(' ')[0];
    return n.charAt(0).toUpperCase() + n.slice(1);
  })();

  return (
    <header className="header">
      <div className="header-inner">

        {/* Logo */}
        <div className="header-logo">
          one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
        </div>

        {/* Centre navigation */}
        <nav className="header-nav">
          <NavLink to="/bookings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Calendar size={15} /> Bookings
          </NavLink>
          <NavLink to="/vehicles" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Car size={15} /> Fleet
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <User size={15} /> Profile
          </NavLink>
          <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <CreditCard size={15} /> Billing
          </NavLink>
          <NavLink to="/onemile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="onemile"><span className="one">one</span><span className="mile">mile</span></span>
          </NavLink>
        </nav>

        {/* Right: bell + profile */}
        <div className="header-right">
          {/* Bell */}
          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <Bell size={20} color="var(--text-dark)" />
            <span style={{
              position: 'absolute', top: '-4px', right: '-5px',
              background: '#fbbf24', color: '#111', fontSize: '0.6rem',
              fontWeight: '700', borderRadius: '50%', width: '14px', height: '14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>3</span>
          </div>

          {/* Profile dropdown */}
          <div style={{ position: 'relative' }}>
            <div
              className="user-profile"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              {userPhoto ? (
                <img src={userPhoto} alt="Profile" style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={16} color="#6b7280" />
                </div>
              )}
              <span style={{ fontWeight: '500', fontSize: '0.88rem' }}>Hi, {displayName}</span>
              <ChevronDown size={14} color="#9ca3af" />
            </div>

            {isDropdownOpen && (
              <div className="profile-dropdown" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)' }}>
                <div className="dropdown-item" style={{ color: 'var(--text-dark)' }} onClick={() => { setIsDropdownOpen(false); navigate('/settings'); }}>
                  <span className="item-left" style={{ color: 'var(--text-dark)' }}><Settings size={16} color="var(--text-dark)" /> Settings</span>
                  <ChevronDown size={16} color="var(--text-muted)" style={{ transform: 'rotate(-90deg)' }} />
                </div>
                <div className="dropdown-item text-danger" style={{ color: '#ef4444' }} onClick={() => setIsDropdownOpen(false)}>
                  <span className="item-left" style={{ color: '#ef4444' }}><LogOut size={16} color="#ef4444" /> Logout</span>
                  <ChevronDown size={16} color="#ef4444" style={{ transform: 'rotate(-90deg)' }} />
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </header>
  );
};

export default Header;
