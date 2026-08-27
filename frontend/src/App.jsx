
//changes
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import BookingWidget from './components/BookingWidget';
import PlaceAutocomplete from './components/PlaceAutocomplete';
import Landing from './pages/Landing';
import Login from './pages/Login';
import { MODULE_REGISTRY, loadPrefsForType, roleToType } from './modules';
import { Car, Clock, ArrowRight, X } from 'lucide-react';
//host1
const isAdminRole = (role) => {
  if (!role) return false;
  const r = role.toLowerCase();
  return ['superadmin', 'organization owner', 'owner', 'admin', 'companyadmin'].includes(r);
};

const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const userFromUrl = params.get('user');
  const storedUser = sessionStorage.getItem('calRideUser');

  const isLoggedIn = Boolean(userFromUrl || storedUser);

  const [userName, setUserName] = useState(() => {
    const storedUser = sessionStorage.getItem('calRideUser');
    if (storedUser) {
      const name = storedUser.includes('@') ? storedUser.split('@')[0] : storedUser;
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
    return 'User';
  });
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [fleetVehicles, setFleetVehicles] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [successBooking, setSuccessBooking] = useState(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [rules, setRules] = useState(null);
  const [loadingRules, setLoadingRules] = useState(false);

  const fetchRules = async () => {
    setLoadingRules(true);
    setShowRulesModal(true);
    try {
      const url = `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const activeRules = (data.rules || []).filter(r => r.active !== false);
        setRules(activeRules);
      }
    } catch (e) {
      console.error('Error fetching rules:', e);
    } finally {
      setLoadingRules(false);
    }
  };

  //host


  const [bookingDetails, setBookingDetails] = useState({
    departure: '',
    destination: '',
    dateTime: '',
    members: '1',
    category: '',
    notes: '',
  });

  // Fetch booked seats when category (vehicleType) changes
  useEffect(() => {
    const category = bookingDetails.category || (fleetVehicles[0]?.name || '');
    if (category && isBookingOpen) {
      const dateParam = bookingDetails.dateTime ? `&date=${encodeURIComponent(bookingDetails.dateTime)}` : '';
      fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/bookings/booked-seats?vehicleType=${encodeURIComponent(category)}${dateParam}`)
        .then(res => res.json())
        .then(data => {
          setBookedSeats(Array.isArray(data) ? data : []);
          setSelectedSeats([]);
        })
        .catch(err => console.error(err));
    }
  }, [bookingDetails.category, bookingDetails.dateTime, fleetVehicles, isBookingOpen]);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();

    // Validate if enough seats exist in total
    const activeCat = bookingDetails.category || (fleetVehicles[0]?.name || '');
    const selectedVehicleObj = fleetVehicles.find(v => v.name === activeCat);
    const totalVehicleSeats = selectedVehicleObj?.seats || 4;
    const availableSeatsCount = totalVehicleSeats - bookedSeats.length;
    const requestedSeats = bookingDetails.members === '5+' ? 5 : parseInt(bookingDetails.members) || 1;

    if (requestedSeats > availableSeatsCount) {
      alert(`Error: Only ${availableSeatsCount} seat(s) available for this vehicle category, but you selected ${requestedSeats} passengers.`);
      return;
    }

    if (selectedSeats.length !== requestedSeats) {
      alert(`Please select exactly ${requestedSeats} seat(s) for your ${bookingDetails.members} passenger(s).`);
      return;
    }
    try {
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          pickup: bookingDetails.departure,
          destination: bookingDetails.destination,
          passengers: parseInt(bookingDetails.members) || 1,
          date: bookingDetails.dateTime ? new Date(bookingDetails.dateTime) : new Date(),
          vehicleType: bookingDetails.category || (fleetVehicles[0]?.name || 'Cab'),
          price: 25, // flat estimate for modal booking
          paymentMethod: 'Salary Deduction',
          passengerName: sessionStorage.getItem('calRideUser') || 'Employee',
          passengerEmail: sessionStorage.getItem('calRideUserEmail') || (sessionStorage.getItem('calRideUser')?.includes('@') ? sessionStorage.getItem('calRideUser') : ''),
          passengerId: sessionStorage.getItem('calRideVendorId') || '',
          selectedSeat: selectedSeats.join(', ')
        })
      });

      if (!response.ok) throw new Error('Failed to create booking');

      const data = await response.json();
      setSuccessBooking(data);

      // Dispatch custom event to notify Bookings page
      window.dispatchEvent(new Event('bookingsUpdated'));
    } catch (err) {
      console.error(err);
      alert('Error booking ride: ' + err.message);
    }
  };

  const openBookingModal = async () => {
    // Fetch live vehicles from DB every time modal opens
    try {
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vehicles`);
      if (res.ok) {
        const data = await res.json();
        setFleetVehicles(Array.isArray(data) ? data : []);
        // Pre-select first vehicle
        if (data.length > 0) {
          setBookingDetails(prev => ({ ...prev, category: data[0].name }));
        }
      }
    } catch (e) {
      console.error('Failed to fetch fleet:', e);
    }
    setIsBookingOpen(true);
  };

  const closeBookingModal = () => {
    setIsBookingOpen(false);
    setBookingDetails({ departure: '', destination: '', dateTime: '', members: '1', category: '', notes: '' });
    setFleetVehicles([]);
    setSelectedSeats([]);
    setBookedSeats([]);
    setSuccessBooking(null);
  };

  const [userRole, setUserRole] = useState(() => sessionStorage.getItem('calRideUserRole') || 'passenger');

  useEffect(() => {
    const handleRoleRefresh = () => {
      setUserRole(sessionStorage.getItem('calRideUserRole') || 'passenger');
    };
    window.addEventListener('modulePrefsChanged', handleRoleRefresh);
    return () => window.removeEventListener('modulePrefsChanged', handleRoleRefresh);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const userVal = params.get('user') || sessionStorage.getItem('calRideUser');
    const tenantVal = params.get('tenant') || sessionStorage.getItem('calRideUserTenant');
    if (tenantVal) {
      sessionStorage.setItem('calRideUserTenant', tenantVal);
    }
    if (userVal) {
      const storedName = sessionStorage.getItem('calRideUserName');
      if (storedName) {
        setUserName(storedName);
      } else {
        const name = userVal.includes('@') ? userVal.split('@')[0] : userVal;
        setUserName(name.charAt(0).toUpperCase() + name.slice(1));
      }

      // Resolve role and vendorId dynamically for the active user (URL or session)
      sessionStorage.setItem('calRideUser', userVal);
      const url = tenantVal
        ? `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/user-role/${userVal}?tenant=${tenantVal}`
        : `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/user-role/${userVal}`;
      fetch(url)
        .then(res => res.json())
        .then(data => {
          if (data.role) {
            sessionStorage.setItem('calRideUserRole', data.role);
            setUserRole(data.role);
            if (data.id) {
              sessionStorage.setItem('calRideVendorId', data.id);
            } else {
              sessionStorage.removeItem('calRideVendorId');
            }
            if (data.role === 'driver' && data.vendorId) {
              sessionStorage.setItem('calRideDriverVendorId', data.vendorId);
            } else {
              sessionStorage.removeItem('calRideDriverVendorId');
            }
            if (data.name) {
              sessionStorage.setItem('calRideUserName', data.name);
              setUserName(data.name);
            }
            // Dispatch event to refresh Header/Bookings role state
            window.dispatchEvent(new Event('modulePrefsChanged'));
          }
        })
        .catch(err => console.error(err));
    }
  }, []);

  useEffect(() => {
    const storedName = sessionStorage.getItem('calRideUserName');
    const storedUser = sessionStorage.getItem('calRideUser');
    if (storedName) {
      setUserName(storedName);
    } else if (storedUser) {
      const name = storedUser.includes('@') ? storedUser.split('@')[0] : storedUser;
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
    } else {
      setUserName('User');
    }
    setUserRole(sessionStorage.getItem('calRideUserRole') || 'passenger');
  }, [location.pathname]);

  useEffect(() => {
    if (!isLoggedIn && location.pathname !== '/login' && location.pathname !== '/') {
      navigate('/login');
    }
  }, [isLoggedIn, location.pathname, navigate]);

  const getVisibleDefaultRoute = () => {
    const role = userRole;
    const type = roleToType(role);

    if (isAdminRole(role)) return '/dashboard';

    const prefs = loadPrefsForType(type);
    const visibleModules = MODULE_REGISTRY.filter(m => prefs[m.key]?.visible !== false && m.key !== 'settings');
    if (visibleModules.length > 0) {
      return visibleModules[0].path;
    }
    return '/dashboard';
  };

  const defaultRoute = getVisibleDefaultRoute();

  if (location.pathname === '/login') {
    if (isLoggedIn) {
      return <Navigate to={defaultRoute} replace />;
    } else {
      return <Login />;
    }
  }

  if (location.pathname === '/') {
    if (isLoggedIn) {
      return <Navigate to={`${defaultRoute}${location.search}`} replace />;
    } else {
      return <Landing />;
    }
  }

  return (
    <div className="app-container">
      <Header />

      <div style={{ width: '100%', maxWidth: '100%', margin: '0 auto', padding: '1.5rem 5% 3rem 5%' }}>
        {/* ── Hero Banner ────────────────────────────────────────────── */}
        <div className="hero-banner-card" style={{
          background: 'var(--card-bg)',
          borderRadius: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '2.5rem 3rem',
          marginBottom: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
          minHeight: '220px',
          border: '1px solid var(--border-color)',
        }}>
          <div style={{ zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0 0 0.5rem 0' }}>
              <h1 style={{ fontSize: '2.1rem', fontWeight: '700', color: 'var(--text-dark)', margin: 0 }}>
                Hello, {userName}!&nbsp;<span style={{ fontSize: '1.8rem' }}>👋</span>
              </h1>
            </div>
            {userRole === 'vendor' ? (
              <>
                <p style={{ fontSize: '1.25rem', fontWeight: '500', color: 'var(--text-dark)', margin: '0 0 0.75rem 0' }}>Vendor Partner Portal</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5', maxWidth: '300px' }}>
                  Manage scheduled rides, dispatch assignments<br />and track client transport.
                </p>
              </>
            ) : userRole === 'driver' ? (
              <>
                <p style={{ fontSize: '1.25rem', fontWeight: '500', color: 'var(--text-dark)', margin: '0 0 0.75rem 0' }}>Driver Partner Portal</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5', maxWidth: '300px' }}>
                  Track assigned trips, update ride progress<br />and report completed drops.
                </p>
              </>
            ) : (
              <>
                <p style={{ fontSize: '1.25rem', fontWeight: '500', color: 'var(--text-dark)', margin: '0 0 0.75rem 0' }}>Your journey, simplified.</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5', maxWidth: '300px' }}>
                  Manage your rides, preferences and subscriptions<br />all in one place.
                </p>
              </>
            )}
          </div>
          {/* Car illustration - white sedan, aligned bottom right */}
          <img
            src="/white_taxi.jpg"
            alt="White Sedan"
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              height: '100%',
              width: '50%',
              objectFit: 'cover',
              objectPosition: 'center',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,1) 30%)',
              maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,1) 30%)',
            }}
          />
        </div>

        {/* ── Promo / Take it easy! ──────────────────────────────────── */}
        {location.pathname === '/bookings' && userRole !== 'vendor' && (
          <div style={{
            background: '#000000',
            borderRadius: '20px',
            padding: '2.5rem 3.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '2rem',
            marginBottom: '1.5rem',
            position: 'relative',
            overflow: 'hidden',
            minHeight: '240px',
          }}>

            {/* Left text */}
            <div style={{ zIndex: 1, maxWidth: '300px', flexShrink: 0 }}>
              <h2 style={{ fontSize: '2.4rem', fontWeight: '800', color: 'white', margin: '0 0 0.6rem 0', lineHeight: '1.1' }}>
                Take it <span style={{ color: '#fbbf24' }}>easy!</span>
              </h2>
              <p style={{ fontSize: '0.95rem', color: '#9ca3af', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                Book, track and manage all your rides<br />effortlessly with onemile.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                <button
                  onClick={() => openBookingModal()}
                  style={{
                    background: '#fbbf24',
                    color: '#111',
                    border: 'none',
                    padding: '0.85rem 2rem',
                    borderRadius: '50px',
                    fontSize: '1rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Book a Ride Now <ArrowRight size={18} />
                </button>
                <button
                  onClick={fetchRules}
                  style={{
                    background: 'transparent',
                    color: '#fbbf24',
                    border: 'none',
                    fontSize: '0.9rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: '0.5rem',
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                >
                  See Rules
                </button>
              </div>
              {/* Feature badges */}
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Car size={16} color="#fbbf24" />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Real-time<br />Tracking</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Safe &<br />Reliable</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={16} color="#fbbf24" />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Timely<br />Arrivals</span>
                </div>
              </div>
            </div>

            {/* Right side container with overlapping QR Card and Phone Mockups */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', height: '240px', flex: '1', justifyContent: 'flex-end', marginRight: '-3.5rem' }}>
              {/* QR Card - absolute positioned to sit near/overlap the phones */}
              <div style={{
                position: 'absolute',
                left: '60px', // Shift it near/overlapping the phones
                top: '15px',
                background: '#111827',
                borderRadius: '16px',
                padding: '1.25rem',
                textAlign: 'center',
                flexShrink: 0,
                width: '175px',
                zIndex: 10,
                border: '1px solid #1f2937',
                boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
              }}>
                <p style={{ color: 'white', fontWeight: '700', fontSize: '0.85rem', margin: '0 0 0.2rem 0' }}>Scan to open</p>
                <p style={{ color: '#6b7280', fontSize: '0.68rem', margin: '0 0 0.85rem 0', lineHeight: '1.4' }}>Open on your mobile<br />for the best experience</p>
                {/* QR with scanner line */}
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <div style={{ position: 'relative', border: '2px solid #fbbf24', borderRadius: '10px', padding: '0.4rem', background: '#000000', overflow: 'hidden' }}>
                    <img src="/qr_code.png" alt="QR Code" style={{ width: '95px', height: '95px', display: 'block' }} />
                    {/* Animated scanner line */}
                    <div style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      height: '2px',
                      background: 'linear-gradient(90deg, transparent 0%, #fbbf24 30%, #fbbf24 70%, transparent 100%)',
                      boxShadow: '0 0 8px 2px rgba(251,191,36,0.6)',
                      animation: 'scanner 2s linear infinite',
                      top: 0,
                    }} />
                  </div>
                </div>
              </div>

              {/* Phone mockups */}
              <div style={{
                flexShrink: 0,
                background: '#000000',
                height: '240px',
                width: '520px',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                overflow: 'hidden',
              }}>
                <img
                  src="/mockups.png?v=7"
                  alt="App Mockups"
                  style={{
                    height: '540px',
                    objectFit: 'contain',
                    objectPosition: 'top left',
                    marginTop: '-1.5rem',
                    mixBlendMode: 'lighten',
                  }}
                />
              </div>
            </div>
          </div>
        )}

        <React.Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading module...</div>}>
          <Routes>
            {MODULE_REGISTRY.filter(m => m.component).map(({ key, path, component: Component }) => {
              const role = userRole;
              const type = roleToType(role);
              const prefs = loadPrefsForType(type);
              const isVisible = isAdminRole(role) || key === 'settings' || prefs[key]?.visible !== false;
              if (!isVisible) {
                return <Route key={path} path={path} element={<Navigate to={defaultRoute} replace />} />;
              }
              return <Route key={path} path={path} element={<Component />} />;
            })}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </React.Suspense>
      </div>

      {/* ── Booking Modal Popup ────────────────────────────────────────── */}
      {isBookingOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          animation: 'fadeIn 0.25s ease-out',
        }}>
          <div className="no-scrollbar" style={{
            background: '#ffffff',
            borderRadius: '24px',
            width: '90%',
            maxWidth: '520px',
            padding: '2.5rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15), 0 10px 10px -5px rgba(0,0,0,0.04)',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxSizing: 'border-box'
          }}>
            <button
              onClick={() => closeBookingModal()}
              style={{
                position: 'absolute',
                top: '1.5rem',
                right: '1.5rem',
                background: '#f3f4f6',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontWeight: 'bold',
                color: '#4b5563',
                zIndex: 10,
              }}
            >
              ✕
            </button>

            {successBooking ? (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <span style={{ fontSize: '3rem' }}>🎉</span>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '800', margin: '1rem 0 0.5rem 0', color: '#111' }}>
                  Ride Booked Successfully!
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1.5rem' }}>
                  Your transfer from <strong>{successBooking.pickup}</strong> to <strong>{successBooking.destination}</strong> has been scheduled.
                </p>

                <div style={{
                  background: '#f9fafb',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '1.25rem',
                  marginBottom: '2rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                    <span style={{ color: '#6b7280' }}>Booking ID:</span>
                    <strong style={{ color: '#111827', fontFamily: 'monospace', fontSize: '0.95rem' }}>{successBooking.bookingId}</strong>
                  </div>
                  {successBooking.selectedSeat && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                      <span style={{ color: '#6b7280' }}>Selected Seat:</span>
                      <strong style={{ color: '#10b981', fontWeight: '800' }}>{successBooking.selectedSeat}</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', borderTop: '1px dashed #e5e7eb', paddingTop: '0.6rem', marginTop: '0.2rem' }}>
                    <span style={{ color: '#6b7280' }}>Payment:</span>
                    <span style={{ fontWeight: '600', color: '#374151' }}>Salary Deduction</span>
                  </div>
                </div>

                <button
                  onClick={() => closeBookingModal()}
                  style={{ background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.75rem 2.5rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
                >
                  View Bookings
                </button>
              </div>
            ) : (
              <>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '1.5rem', color: '#111' }}>
                  Book Your Ride
                </h3>

                <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Departure Address</label>
                    <PlaceAutocomplete
                      placeholder="e.g. W Hotel, 45 King St"
                      value={bookingDetails.departure}
                      onChange={(val, place) => {
                        setBookingDetails({ ...bookingDetails, departure: val });
                      }}
                      required={true}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Destination Address</label>
                    <PlaceAutocomplete
                      placeholder="e.g. Airport Terminal 1"
                      value={bookingDetails.destination}
                      onChange={(val, place) => {
                        setBookingDetails({ ...bookingDetails, destination: val });
                      }}
                      required={true}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Date & Time</label>
                      <input
                        type="datetime-local"
                        required
                        min={(() => {
                          const now = new Date();
                          const tzOffset = now.getTimezoneOffset() * 60000;
                          return new Date(now - tzOffset).toISOString().slice(0, 16);
                        })()}
                        value={bookingDetails.dateTime}
                        onChange={(e) => setBookingDetails({ ...bookingDetails, dateTime: e.target.value })}
                        style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none' }}
                      />
                    </div>

                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Vehicle Category</label>
                    <select
                      value={bookingDetails.category}
                      onChange={(e) => setBookingDetails({ ...bookingDetails, category: e.target.value })}
                      style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none', background: 'white' }}
                    >
                      {fleetVehicles.map(v => (
                        <option key={v._id} value={v.name}>
                          {v.name} {v.plateNumber ? `· ${v.plateNumber}` : ''} ({v.category || 'Vehicle'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {fleetVehicles.length > 0 && (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Select Seat</label>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: '0.5rem',
                        background: '#f9fafb',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        padding: '0.75rem'
                      }}>
                        {(() => {
                          const activeCat = bookingDetails.category || (fleetVehicles[0]?.name || '');
                          const selectedVehicleObj = fleetVehicles.find(v => v.name === activeCat);
                          const seatCount = selectedVehicleObj?.seats || 4;
                          const seats = Array.from({ length: seatCount }, (_, i) => `Seat ${i + 1}`);
                          return seats.map(seat => {
                            const isBooked = bookedSeats.includes(seat);
                            const isSelected = selectedSeats.includes(seat);
                            return (
                              <button
                                key={seat}
                                type="button"
                                disabled={isBooked}
                                onClick={() => {
                                  const maxSeats = bookingDetails.members === '5+' ? 5 : parseInt(bookingDetails.members) || 1;
                                  if (isSelected) {
                                    setSelectedSeats(prev => prev.filter(s => s !== seat));
                                  } else {
                                    if (selectedSeats.length >= maxSeats) {
                                      alert(`You can only select up to ${maxSeats} seat(s) for your ${bookingDetails.members} passenger(s).`);
                                      return;
                                    }
                                    setSelectedSeats(prev => [...prev, seat]);
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                  padding: '0.5rem 0.25rem',
                                  borderRadius: '8px',
                                  border: isSelected ? '1px solid #fbbf24' : '1px solid var(--border-color)',
                                  background: isBooked ? '#fee2e2' : isSelected ? '#fbbf24' : '#ffffff',
                                  color: isBooked ? '#dc2626' : '#111827',
                                  cursor: isBooked ? 'not-allowed' : 'pointer',
                                  fontWeight: '700',
                                  fontSize: '0.75rem',
                                  transition: 'all 0.15s'
                                }}
                              >
                                {/* Custom CSS Seat Icon */}
                                <div style={{
                                  width: '36px',
                                  height: '22px',
                                  position: 'relative',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  margin: '0.2rem 0'
                                }}>
                                  {/* Cushion (Left side) */}
                                  <div style={{
                                    width: '16px',
                                    height: '16px',
                                    background: isBooked ? '#e5e7eb' : isSelected ? '#fbbf24' : '#ffffff',
                                    border: isSelected ? '2px solid #d97706' : isBooked ? '2px solid #9ca3af' : '2px solid #cbd5e1',
                                    borderRadius: '4px',
                                    position: 'absolute',
                                    left: '4px',
                                    zIndex: 2,
                                    transition: 'all 0.15s'
                                  }} />
                                  {/* Bracket / Backrest (Right side wrapping cushion) */}
                                  <div style={{
                                    width: '8px',
                                    height: '20px',
                                    background: isBooked ? '#babcbf' : isSelected ? '#d97706' : '#94a3b8',
                                    border: isSelected ? '2px solid #b45309' : isBooked ? '2px solid #9ca3af' : '2px solid #94a3b8',
                                    borderLeft: 'none',
                                    borderRadius: '0 4px 4px 0',
                                    position: 'absolute',
                                    left: '17px',
                                    zIndex: 1,
                                    transition: 'all 0.15s'
                                  }} />
                                </div>
                                <span>{seat}</span>
                              </button>
                            );
                          });
                        })()}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.25rem', textAlign: 'right', fontWeight: '500' }}>
                        Selected: {selectedSeats.length} / {bookingDetails.members === '5+' ? '5' : bookingDetails.members} seat(s)
                      </div>
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Special Instructions / Requirements (Optional)</label>
                    <textarea
                      placeholder="e.g. Wheelchair access, pet friendly, extra luggage space..."
                      value={bookingDetails.notes}
                      onChange={(e) => setBookingDetails({ ...bookingDetails, notes: e.target.value })}
                      style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none', resize: 'none', height: '80px' }}
                    />
                  </div>

                  <div style={{ padding: '0.75rem 1rem', background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: '10px', fontSize: '0.85rem', color: '#b45309', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    ⚠️ The booking amount will be deducted directly from your salary.
                  </div>

                  <button
                    type="submit"
                    style={{
                      background: '#fbbf24',
                      color: '#111',
                      border: 'none',
                      padding: '1rem',
                      borderRadius: '50px',
                      fontWeight: '800',
                      fontSize: '1rem',
                      cursor: 'pointer',
                      marginTop: '0.25rem',
                      boxShadow: '0 4px 14px rgba(251, 191, 36, 0.3)',
                    }}
                  >
                    Confirm Booking
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {showRulesModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
          zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#1f2937', color: 'white', borderRadius: '16px',
            border: '1px solid #374151', padding: '2rem', width: '100%', maxWidth: '440px',
            boxShadow: '0 25px 50px rgba(0,0,0,0.5)', position: 'relative'
          }}>
            <button
              onClick={() => setShowRulesModal(false)}
              style={{
                position: 'absolute', top: '1rem', right: '1rem', background: '#374151',
                border: 'none', borderRadius: '50%', width: '32px', height: '32px',
                color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <X size={16} />
            </button>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24' }}>
              📋 Transport Rules & Regulations
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '1.5rem', lineHeight: '1.4' }}>
              These rules are configured in the configurations portal and apply to all transport bookings.
            </p>

            {loadingRules ? (
              <div style={{ textAlign: 'center', padding: '1.5rem', color: '#9ca3af' }}>Loading rules...</div>
            ) : rules && rules.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '320px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {rules.map((rule, idx) => (
                  <div key={idx} style={{ background: '#2d3748', padding: '0.75rem 1rem', borderRadius: '10px', borderLeft: '3px solid #fbbf24' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#fbbf24' }}>{rule.title}</span>
                      {rule.category && (
                        <span style={{ fontSize: '0.7rem', color: '#a0aec0', background: '#1a202c', padding: '0.15rem 0.45rem', borderRadius: '4px', textTransform: 'uppercase', fontWeight: 'bold' }}>
                          {rule.category}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#e2e8f0', margin: 0, lineHeight: '1.4' }}>{rule.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: '#9ca3af', fontSize: '0.85rem', textAlign: 'center' }}>No rules and regulations configured.</div>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
