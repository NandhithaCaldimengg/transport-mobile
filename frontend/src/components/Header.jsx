import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Settings as SettingsIcon, Bell, Menu, X } from 'lucide-react';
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Dynamic live notifications states
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const notifRef = useRef(null);
  const bellRef = useRef(null);
  const profileRef = useRef(null);

  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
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
    if (userRole === 'vendor' || userRole === 'driver') {
      return sessionStorage.getItem('calRideVendorId') || '';
    }
    return sessionStorage.getItem('calRideUser') || 'Employee';
  };

  const getNotifRole = () => {
    if (userRole === 'vendor' || userRole === 'driver') {
      return userRole;
    }
    return 'passenger';
  };

  const fetchNotifications = async () => {
    const uid = getUserId();
    if (!uid) return;
    try {
      const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/notifications?userId=${uid}&role=${getNotifRole()}`);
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
      const res = await fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, role: getNotifRole() })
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
    setIsSidebarOpen(false);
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
    const username = sessionStorage.getItem('calRideUser');
    if (username) {
      fetch(`${window.API_BASE_URL || 'http://localhost:5004'}/api/user-role/${username}`)
        .then(res => res.json())
        .then(data => {
          if (data.role) {
            sessionStorage.setItem('calRideUserRole', data.role);
            setUserRole(data.role);
          }
        })
        .catch(err => console.error('Error fetching role in header:', err));
    }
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
  const isSuperAdmin = userRole === 'superadmin';

  const navModules = MODULE_REGISTRY.filter(
    (m) => m.inNav && (isSuperAdmin ? true : vis(prefs, m.key))
  );

  // Settings module (used for dropdown)
  // Superadmin always sees Settings regardless of prefs
  const settingsModule = MODULE_REGISTRY.find((m) => m.key === 'settings');
  const showSettings = settingsModule && (isSuperAdmin ? true : vis(prefs, 'settings'));

  return (
    <>
      <header className="header">
        <div className="header-inner">

          {/* Hamburger Menu Icon (Mobile Only) */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="header-hamburger"
            aria-label="Toggle Menu"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '6px',
              color: 'var(--text-dark)',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isSidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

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
              <div className="notification-dropdown">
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
                          lineHeight: '1.25',
                          transition: 'background 0.2s, transform 0.2s',
                          cursor: 'default'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#f3f4f6';
                          e.currentTarget.style.transform = 'translateX(2px)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = n.isRead ? 'transparent' : '#eff6ff';
                          e.currentTarget.style.transform = 'none';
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
              <span style={{
                fontSize: '0.68rem',
                background: 'var(--accent-yellow, #fbbf24)',
                color: '#111',
                padding: '0.15rem 0.45rem',
                borderRadius: '8px',
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginLeft: '0.4rem'
              }}>{userRole}</span>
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
                  sessionStorage.removeItem('calRideDriverVendorId');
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

    {/* Sidebar Drawer for Mobile Navigation */}
    {isSidebarOpen && (
      <>
        {/* Backdrop Scrim */}
        <div 
          onClick={() => setIsSidebarOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            zIndex: 9999,
            backdropFilter: 'blur(2px)'
          }}
        />
        {/* Sidebar Drawer */}
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '280px',
            height: '100vh',
            background: 'var(--card-bg)',
            boxShadow: '4px 0 25px rgba(0,0,0,0.15)',
            zIndex: 10000,
            display: 'flex',
            flexDirection: 'column',
            padding: '2rem 1.5rem',
            animation: 'slideIn 0.25s ease-out',
            borderRight: '1px solid var(--border-color)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
            <div className="header-logo" style={{ fontSize: '1.5rem' }}>
              one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dark)' }}
            >
              <X size={22} />
            </button>
          </div>
          
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {navModules.map(({ key, label, path, icon: Icon }) => (
              <NavLink
                key={key}
                to={path}
                onClick={() => setIsSidebarOpen(false)}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1.25rem',
                  borderRadius: '12px',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  width: '100%',
                  color: 'var(--text-dark)',
                  transition: 'all 0.2s'
                }}
              >
                <Icon size={18} /> {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </>
    )}
  </>
  );
};

export default Header;
