import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Settings as SettingsIcon, Bell } from 'lucide-react';
import { MODULE_REGISTRY, loadPrefsForType } from '../modules';

// ── Shorthand: is module visible? ─────────────────────────────────
const vis = (prefs, key) => prefs[key]?.visible ?? true;

const loadPrefs = () => {
  const role = sessionStorage.getItem('calRideUserRole') || 'passenger';
  let type = 'employee';
  if (role === 'vendor') type = 'vendor';
  else if (role === 'driver') type = 'driver';
  return loadPrefsForType(type);
};

const Header = () => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [userName, setUserName] = useState('User');
  const [userPhoto, setUserPhoto] = useState(null);
  const [prefs, setPrefs] = useState(loadPrefs);

  // Dynamic live notifications states
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const notifRef = useRef(null);
  const bellRef = useRef(null);
  const profileRef = useRef(null);

  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [userRole, setUserRole] = useState(() => sessionStorage.getItem('calRideUserRole') || 'passenger');
  const getUserId = () => {
    if (userRole === 'passenger') {
      return sessionStorage.getItem('calRideUser') || 'Employee';
    }
    return sessionStorage.getItem('calRideVendorId') || '';
  };

  const fetchNotifications = async () => {
    const uid = getUserId();
    if (!uid) return;
    try {
      const res = await fetch(`http://localhost:5004/api/notifications?userId=${uid}&role=${userRole}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    const uid = getUserId();
    if (!uid) return;
    try {
      const res = await fetch('http://localhost:5004/api/notifications/read-all', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, role: userRole })
      });
      if (res.ok) {
        fetchNotifications();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Poll for live notifications
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [location.pathname, userRole]);

  // Re-read prefs when path changes (e.g. after login/logout) or Settings saves them
  useEffect(() => {
    setPrefs(loadPrefs());
  }, [location.pathname]);

  useEffect(() => {
    const refresh = () => {
      setPrefs(loadPrefs());
      setUserRole(sessionStorage.getItem('calRideUserRole') || 'passenger');
    };
    window.addEventListener('modulePrefsChanged', refresh);
    return () => window.removeEventListener('modulePrefsChanged', refresh);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const userFromUrl = params.get('user');

    if (userFromUrl) {
      setUserName(userFromUrl);
      sessionStorage.setItem('calRideUser', userFromUrl);
    } else {
      const storedUser = sessionStorage.getItem('calRideUser');
      if (storedUser) setUserName(storedUser);
    }

    const storedPhoto = localStorage.getItem('calRidePhoto');
    if (storedPhoto) setUserPhoto(storedPhoto);

    const handleMessage = (event) => {
      if (event.origin.startsWith('http://localhost') && event.data?.type === 'CALRIDE_PHOTO') {
        const photo = event.data.photo;
        setUserPhoto(photo);
        try { localStorage.setItem('calRidePhoto', photo); } catch (e) { }
        event.source.postMessage({ type: 'CALRIDE_PHOTO_RECEIVED' }, event.origin);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [location.search]);

  const displayName = (() => {
    const n = userName.includes('@') ? userName.split('@')[0] : userName.split(' ')[0];
    return n.charAt(0).toUpperCase() + n.slice(1);
  })();

  // Nav modules: only those with inNav:true, visible in prefs
  const isSuperAdmin = userRole === 'passenger';

  const navModules = MODULE_REGISTRY.filter(
    (m) => m.inNav && vis(prefs, m.key)
  );

  // Settings module (used for dropdown)
  // Superadmin (passenger) always sees Settings regardless of prefs
  const settingsModule = MODULE_REGISTRY.find((m) => m.key === 'settings');
  const showSettings = settingsModule && vis(prefs, 'settings');

  return (
    <header className="header">
      <div className="header-inner">

        {/* Logo */}
        <div className="header-logo">
          one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
        </div>

        {/* Centre navigation — auto-generated from MODULE_REGISTRY */}
        <nav className="header-nav">
          {navModules.map(({ key, label, path, icon: Icon }) => (
            <NavLink
              key={key}
              to={path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={15} /> {label}
            </NavLink>
          ))}
        </nav>

        {/* Right: bell + profile */}
        <div className="header-right">
          {/* Bell */}
          <div ref={notifRef} style={{ position: 'relative' }}>
            <div
              ref={bellRef}
              onClick={() => { setIsNotifOpen(!isNotifOpen); setIsDropdownOpen(false); }}
              style={{ position: 'relative', cursor: 'pointer', padding: '4px' }}
            >
              <Bell size={20} color="var(--text-dark)" />
              {notifications.filter(n => !n.isRead).length > 0 && (
                <span style={{
                  position: 'absolute', top: '-1px', right: '-1px',
                  background: '#fbbf24', color: '#111', fontSize: '0.6rem',
                  fontWeight: '700', borderRadius: '50%', width: '15px', height: '15px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {notifications.filter(n => !n.isRead).length}
                </span>
              )}
            </div>

            {isNotifOpen && (
              <div style={{
                position: 'absolute', right: 0, top: '2.5rem', width: '280px',
                maxHeight: '350px', background: 'white', border: '1px solid var(--border-color)',
                borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 9999,
                display: 'flex', flexDirection: 'column'
              }}>
                <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>Notifications</span>
                  {notifications.filter(n => !n.isRead).length > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      style={{ background: 'none', border: 'none', color: '#3b82f6', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer' }}
                    >
                      Mark read
                    </button>
                  )}
                </div>

                <div style={{ overflowY: 'auto', flex: 1, maxHeight: '250px' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#9ca3af', fontSize: '0.8rem' }}>
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n._id}
                        style={{
                          padding: '0.75rem 1rem', borderBottom: '1px solid #f9fafb',
                          fontSize: '0.78rem', color: '#374151',
                          background: n.isRead ? 'transparent' : '#eff6ff',
                          lineHeight: '1.25'
                        }}
                      >
                        <div>{n.message}</div>
                        <div style={{ fontSize: '0.65rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile dropdown */}
          <div ref={profileRef} style={{ position: 'relative' }}>
            <div className="user-profile" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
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

                {/* Settings — always visible for superadmin, otherwise controlled by prefs */}
                {showSettings && (
                  <div className="dropdown-item" style={{ color: 'var(--text-dark)' }}
                    onClick={() => { setIsDropdownOpen(false); navigate(settingsModule.path); }}>
                    <span className="item-left" style={{ color: 'var(--text-dark)' }}>
                      <SettingsIcon size={16} color="var(--text-dark)" /> Settings
                    </span>
                    <ChevronDown size={16} color="var(--text-muted)" style={{ transform: 'rotate(-90deg)' }} />
                  </div>
                )}

                {/* Logout */}
                <div className="dropdown-item text-danger" style={{ color: '#ef4444' }} onClick={() => {
                  setIsDropdownOpen(false);
                  sessionStorage.removeItem('calRideUser');
                  sessionStorage.removeItem('calRideUserRole');
                  sessionStorage.removeItem('calRideVendorId');
                  sessionStorage.removeItem('calRideUserEmail');
                  navigate('/login');
                }}>
                  <span className="item-left" style={{ color: '#ef4444' }}>
                    <LogOut size={16} color="#ef4444" /> Logout
                  </span>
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
