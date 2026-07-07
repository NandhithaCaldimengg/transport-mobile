import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { User, LogOut, ChevronRight, Car, Home, Calendar, CreditCard } from 'lucide-react';

const Header = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [userName, setUserName] = useState('User');
  const [userPhoto, setUserPhoto] = useState(null);
  const location = useLocation();

  useEffect(() => {
    // Handle URL parameters
    const params = new URLSearchParams(location.search);
    const userFromUrl = params.get('user');
    
    if (userFromUrl) {
      setUserName(userFromUrl);
      localStorage.setItem('calRideUser', userFromUrl);
    } else {
      const storedUser = localStorage.getItem('calRideUser');
      if (storedUser) {
        setUserName(storedUser);
      }
    }

    // Load initial photo from localStorage if any
    const storedPhoto = localStorage.getItem('calRidePhoto');
    if (storedPhoto) {
      setUserPhoto(storedPhoto);
    }

    // Listen for large photo data passed via window.postMessage from CALems
    const handleMessage = (event) => {
      // Allow messages from localhost
      if (event.origin.startsWith('http://localhost') && event.data?.type === 'CALRIDE_PHOTO') {
        const photo = event.data.photo;
        setUserPhoto(photo);
        try {
          localStorage.setItem('calRidePhoto', photo);
        } catch(e) {
          console.warn('Could not save photo to localStorage', e);
        }
        // Send acknowledgement to stop the polling
        event.source.postMessage({ type: 'CALRIDE_PHOTO_RECEIVED' }, event.origin);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [location.search]);

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="header-logo">
            <Car size={24} color="gray" style={{ marginRight: '0.5rem' }} /> CALRIDE
          </div>
          <div className="header-right">
            <div className="user-profile-container" style={{ position: 'relative' }}>
              <div 
                className="user-profile" 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {userPhoto ? (
                  <img 
                    src={userPhoto} 
                    alt="Profile" 
                    style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} 
                  />
                ) : (
                  <User size={16} />
                )}
                {userName}
              </div>
              {isDropdownOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-item text-danger">
                    <span className="item-left"><LogOut size={16} /> Logout</span>
                    <ChevronRight size={16} color="#ccc" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <nav className="nav-tabs">
        <div className="nav-inner">
            <NavLink 
              to="/bookings"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              Bookings
            </NavLink>
            <NavLink 
              to="/vehicles"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              Fleet
            </NavLink>
            <NavLink 
              to="/profile"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              Profile
            </NavLink>
          <NavLink to="/billing" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Billing
          </NavLink>
          <NavLink to="/onemile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="onemile"><span className="one">one</span><span className="mile">mile</span></div>
          </NavLink>
        </div>
      </nav>
    </>
  );
};

export default Header;
