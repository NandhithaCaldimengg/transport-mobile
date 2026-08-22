import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { User, LogOut, ChevronDown, Settings as SettingsIcon, Bell, Menu, X, Megaphone, HelpCircle } from 'lucide-react';
import { MODULE_REGISTRY, loadPrefsForType, roleToType } from '../modules';

// ── Shorthand: is module visible? ─────────────────────────────────
const vis = (prefs, key) => prefs[key]?.visible ?? true;

const loadPrefs = () => {
  const role = sessionStorage.getItem('calRideUserRole') || 'passenger';
  const type = roleToType(role);
  return loadPrefsForType(type);
};

const isAdminRole = (role) => {
  if (!role) return false;
  const r = role.toLowerCase();
  return ['superadmin', 'organization owner', 'owner', 'admin', 'companyadmin'].includes(r);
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
  const [rejectingNotif, setRejectingNotif] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [acceptingNotif, setAcceptingNotif] = useState(null);
  const [boardingInput, setBoardingInput] = useState('');
  const [droppingInput, setDroppingInput] = useState('');
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);

  // Announcement banner state
  const [announcements, setAnnouncements] = useState([]);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);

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
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/notifications?userId=${uid}&role=${getNotifRole()}`);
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
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/notifications/read-all`, {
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

  const handleDriverResponse = async (notification, choice, extra = {}) => {
    const bookingId = notification.bookingId?._id || notification.bookingId;
    if (!bookingId) return;
    setIsSubmittingResponse(true);
    try {
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/bookings/${bookingId}/respond-assignment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response: choice,
          reason: extra.reason || '',
          boardingPoint: extra.boardingPoint || '',
          droppingPoint: extra.droppingPoint || '',
          notificationId: notification._id
        })
      });
      if (res.ok) {
        setRejectingNotif(null);
        setRejectReason('');
        setAcceptingNotif(null);
        setBoardingInput('');
        setDroppingInput('');
        fetchNotifications();
        window.dispatchEvent(new CustomEvent('modulePrefsChanged'));
      }
    } catch (e) {
      console.error('Failed to submit driver response', e);
    } finally {
      setIsSubmittingResponse(false);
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
    const tenant = sessionStorage.getItem('calRideUserTenant');
    if (username) {
      const url = tenant
        ? `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/user-role/${username}?tenant=${tenant}`
        : `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/user-role/${username}`;
      fetch(url)
        .then(res => res.json())
        .then(data => {
          if (data.role) {
            sessionStorage.setItem('calRideUserRole', data.role);
            setUserRole(data.role);
          }
          if (data.name) {
            sessionStorage.setItem('calRideUserName', data.name);
            setUserName(data.name);
          }
        })
        .catch(err => console.error('Error fetching role in header:', err));
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const userFromUrl = params.get('user');
    const tenantFromUrl = params.get('tenant');

    if (tenantFromUrl) {
      sessionStorage.setItem('calRideUserTenant', tenantFromUrl);
    }

    if (userFromUrl) {
      const prevUser = sessionStorage.getItem('calRideUser');
      if (prevUser && prevUser !== userFromUrl) {
        sessionStorage.removeItem('calRideUserName');
        setUserName(userFromUrl);
      } else {
        const storedName = sessionStorage.getItem('calRideUserName');
        setUserName(storedName || userFromUrl);
      }
      sessionStorage.setItem('calRideUser', userFromUrl);
    } else {
      const storedName = sessionStorage.getItem('calRideUserName');
      const storedUser = sessionStorage.getItem('calRideUser');
      if (storedName) {
        setUserName(storedName);
      } else if (storedUser) {
        setUserName(storedUser);
      }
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const userFromUrl = params.get('user');
    const storedUser = userFromUrl || sessionStorage.getItem('calRideUser');
    if (storedUser) {
      fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/profile/${encodeURIComponent(storedUser)}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.photo) {
            const photoUrl = (data.photo.startsWith('http') || data.photo.startsWith('data:')) ? data.photo : `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}${data.photo}`;
            setUserPhoto(photoUrl);
            localStorage.setItem('calRidePhoto', photoUrl);
          } else {
            setUserPhoto(null);
            localStorage.removeItem('calRidePhoto');
          }
        })
        .catch(err => console.error('Error fetching profile photo in header:', err));
    }
  }, [userName]);

  // Fetch active announcements for scrolling top banner
  const loadAnnouncements = () => {
    fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations`)
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.announcements)) {
          const role = (sessionStorage.getItem('calRideUserRole') || 'passenger').toLowerCase().trim();
          const filtered = data.announcements.filter(a => {
            if (a.active === false) return false;
            if (a.expiresAt && new Date(a.expiresAt) < new Date()) return false;
            if (a.targetRole && a.targetRole !== 'All') {
              const targets = a.targetRole.toLowerCase().split(',').map(r => r.trim());
              let isMatch = targets.includes(role);
              if (!isMatch) {
                const isEmployee = !['driver', 'vendor'].includes(role);
                if (isEmployee && targets.includes('employee')) {
                  isMatch = true;
                }
              }
              return isMatch;
            }
            return true;
          });
          setAnnouncements(filtered);
        }
      })
      .catch(err => console.error('Error loading announcements banner:', err));
  };

  useEffect(() => {
    loadAnnouncements();
    window.addEventListener('configurationsChanged', loadAnnouncements);
    return () => window.removeEventListener('configurationsChanged', loadAnnouncements);
  }, [location.pathname]);

  const displayName = (() => {
    const storedName = sessionStorage.getItem('calRideUserName');
    if (storedName) return storedName;
    const n = userName.includes('@') ? userName.split('@')[0] : userName;
    return n.charAt(0).toUpperCase() + n.slice(1);
  })();

  // Nav modules: only those with inNav:true, visible in prefs
  const isSuperAdmin = isAdminRole(userRole);

  const navModules = MODULE_REGISTRY.filter(
    (m) => m.inNav && (isSuperAdmin ? true : vis(prefs, m.key))
  );

  // Settings module (used for dropdown)
  // Superadmin always sees Settings regardless of prefs
  const settingsModule = MODULE_REGISTRY.find((m) => m.key === 'settings');
  const showSettings = settingsModule && (isSuperAdmin ? true : vis(prefs, 'settings'));

  return (
    <>
      {/* Scrolling Announcement Marquee Ticker */}
      {!isBannerDismissed && announcements.length > 0 && (
        <div style={{
          background: '#111827', color: '#f3f4f6', overflow: 'hidden',
          height: '36px', display: 'flex', alignItems: 'center',
          borderBottom: '1px solid #374151', fontSize: '0.82rem', position: 'relative', zIndex: 1000
        }}>
          <div style={{
            background: '#fbbf24', color: '#111827', fontWeight: '800',
            padding: '0 0.85rem', height: '100%', display: 'flex', alignItems: 'center',
            gap: '0.4rem', zIndex: 2, flexShrink: 0, textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.5px'
          }}>
            <Megaphone size={14} /> Announcements
          </div>
          <div style={{ overflow: 'hidden', flex: 1, position: 'relative', whiteSpace: 'nowrap' }}>
            <div style={{
              display: 'inline-block',
              whiteSpace: 'nowrap',
              paddingLeft: '100%',
              animation: 'marquee 25s linear infinite'
            }}>
              {announcements.map((a, idx) => (
                <span key={a._id || idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginRight: '3rem' }}>
                  <span style={{
                    background: a.priority === 'urgent' ? '#dc2626' : a.priority === 'alert' ? '#d97706' : '#2563eb',
                    color: 'white', padding: '0.1rem 0.45rem', borderRadius: '4px', fontSize: '0.68rem', fontWeight: '800', textTransform: 'uppercase'
                  }}>
                    {a.priority || 'INFO'}
                  </span>
                  <strong style={{ color: 'white' }}>{a.title}:</strong>
                  <span style={{ color: '#d1d5db' }}>{a.message}</span>
                  {idx < announcements.length - 1 && <span style={{ color: '#fbbf24', marginLeft: '1.5rem' }}>★</span>}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={() => setIsBannerDismissed(true)}
            style={{
              background: 'transparent', border: 'none', color: '#9ca3af',
              padding: '0 0.75rem', height: '100%', cursor: 'pointer', zIndex: 2,
              display: 'flex', alignItems: 'center', flexShrink: 0
            }}
            title="Dismiss banner"
          >
            <X size={14} />
          </button>
          <style>{`
            @keyframes marquee {
              0% { transform: translate3d(0, 0, 0); }
              100% { transform: translate3d(-100%, 0, 0); }
            }
          `}</style>
        </div>
      )}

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
          <div
            className="header-logo"
            onClick={() => navigate('/onemile')}
            style={{ cursor: 'pointer' }}
            title="View OneMile Subscription"
          >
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

          {/* Right: bell + profile + support (?) */}
          <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
                          {n.type === 'driver_assignment_request' && (
                            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                              {n.actionStatus === 'pending' ? (
                                <>
                                  <button
                                    onClick={() => { setAcceptingNotif(n); setBoardingInput(''); setDroppingInput(''); }}
                                    disabled={isSubmittingResponse}
                                    style={{
                                      background: '#10b981', color: 'white', border: 'none',
                                      borderRadius: '6px', padding: '0.3rem 0.65rem',
                                      fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer'
                                    }}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => { setRejectingNotif(n); setRejectReason(''); }}
                                    disabled={isSubmittingResponse}
                                    style={{
                                      background: '#ef4444', color: 'white', border: 'none',
                                      borderRadius: '6px', padding: '0.3rem 0.65rem',
                                      fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer'
                                    }}
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <span style={{
                                  fontSize: '0.68rem', fontWeight: '800', textTransform: 'uppercase',
                                  color: n.actionStatus === 'accepted' ? '#10b981' : '#ef4444'
                                }}>
                                  ● {n.actionStatus}
                                </span>
                              )}
                            </div>
                          )}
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
                <span className="profile-name-text" style={{ fontWeight: '500', fontSize: '0.88rem' }}>Hi, {displayName}</span>
                <span className="profile-role-badge" style={{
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

            {/* Raise Ticket & Support (?) — Placed after SUPERADMIN profile badge with comfortable spacing */}
            <div
              className="support-header-btn"
              onClick={() => navigate('/support-tickets')}
              title="Raise Ticket / Support & Compliance"
              style={{
                position: 'relative', cursor: 'pointer', padding: '5px 11px',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
                borderRadius: '20px', background: '#f3f4f6', transition: 'all 0.2s',
                border: '1px solid #e5e7eb', marginLeft: '0.75rem', flexShrink: 0
              }}
              onMouseOver={(e) => { e.currentTarget.style.background = '#fffbe6'; e.currentTarget.style.borderColor = '#fbbf24'; e.currentTarget.style.transform = 'scale(1.05)'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.transform = 'none'; }}
            >
              <HelpCircle size={17} color="#111827" />
              <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#111827' }}>?</span>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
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

            {/* User Profile Summary Card inside Drawer */}
            <div style={{
              background: '#f9fafb', borderRadius: '12px', padding: '1rem',
              marginBottom: '1.5rem', border: '1px solid #e5e7eb',
              display: 'flex', alignItems: 'center', gap: '0.75rem'
            }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#fbbf24', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', color: '#111' }}>
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#111827' }}>{displayName}</div>
                <span style={{ fontSize: '0.65rem', background: '#fbbf24', color: '#111', padding: '0.1rem 0.4rem', borderRadius: '6px', fontWeight: '800', textTransform: 'uppercase' }}>
                  {userRole}
                </span>
              </div>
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

      {/* Driver Rejection Reason Modal */}
      {rejectingNotif && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', padding: '1.75rem',
            maxWidth: '420px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', color: '#111827', fontWeight: '800' }}>
              Reject Ride Assignment
            </h3>
            <p style={{ fontSize: '0.83rem', color: '#6b7280', margin: '0 0 1rem 0' }}>
              Please enter the reason for rejecting this assignment so the vendor can assign another driver.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Vehicle maintenance, schedule conflict, route unavailable..."
              rows={3}
              style={{
                width: '100%', borderRadius: '8px', border: '1px solid #d1d5db',
                padding: '0.75rem', fontSize: '0.85rem', outline: 'none',
                fontFamily: 'inherit', resize: 'vertical', marginBottom: '1.25rem'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setRejectingNotif(null)}
                style={{
                  background: '#f3f4f6', color: '#4b5563', border: 'none',
                  padding: '0.55rem 1rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDriverResponse(rejectingNotif, 'rejected', rejectReason)}
                disabled={!rejectReason.trim() || isSubmittingResponse}
                style={{
                  background: rejectReason.trim() ? '#dc2626' : '#fca5a5',
                  color: 'white', border: 'none',
                  padding: '0.55rem 1rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: rejectReason.trim() ? 'pointer' : 'not-allowed'
                }}
              >
                {isSubmittingResponse ? 'Submitting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Driver Accept Assignment Modal (Boarding & Dropping points) */}
      {acceptingNotif && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', padding: '1.75rem',
            maxWidth: '440px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', color: '#111827', fontWeight: '800' }}>
              Accept Ride Assignment
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6b7280', margin: '0 0 1.25rem 0' }}>
              Optionally specify exact boarding & drop-off locations for the passenger.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Boarding Point (Optional)
                </label>
                <input
                  type="text"
                  value={boardingInput}
                  onChange={(e) => setBoardingInput(e.target.value)}
                  placeholder="e.g. Gate 2, Pickup Bay A, Main Lobby"
                  style={{
                    width: '100%', borderRadius: '8px', border: '1px solid #d1d5db',
                    padding: '0.6rem 0.75rem', fontSize: '0.85rem', outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Dropping Point (Optional)
                </label>
                <input
                  type="text"
                  value={droppingInput}
                  onChange={(e) => setDroppingInput(e.target.value)}
                  placeholder="e.g. Terminal 1, Building B Entrance"
                  style={{
                    width: '100%', borderRadius: '8px', border: '1px solid #d1d5db',
                    padding: '0.6rem 0.75rem', fontSize: '0.85rem', outline: 'none'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setAcceptingNotif(null)}
                style={{
                  background: '#f3f4f6', color: '#4b5563', border: 'none',
                  padding: '0.55rem 1rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDriverResponse(acceptingNotif, 'accepted', { boardingPoint: boardingInput, droppingPoint: droppingInput })}
                disabled={isSubmittingResponse}
                style={{
                  background: '#10b981', color: 'white', border: 'none',
                  padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: 'pointer'
                }}
              >
                {isSubmittingResponse ? 'Accepting...' : 'Confirm & Accept'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
