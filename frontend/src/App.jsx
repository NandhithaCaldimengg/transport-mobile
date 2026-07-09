import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Bookings from './pages/Bookings';
import Billing from './pages/Billing';
import Landing from './pages/Landing';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Vehicles from './pages/Vehicles';
import OneMile from './pages/OneMile';
import { Car, Clock, ArrowRight } from 'lucide-react';

const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const userFromUrl = params.get('user');
  const storedUser = localStorage.getItem('calRideUser');
  
  const isLoggedIn = Boolean(userFromUrl || storedUser);

  const [userName, setUserName] = useState('Sujitha');
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({
    departure: '',
    destination: '',
    dateTime: '',
    members: '1',
    category: 'Cab',
    notes: '',
  });

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    const newRide = {
      id: 'ride-' + Date.now(),
      title: `${bookingDetails.category} Ride`,
      departure: bookingDetails.departure,
      destination: bookingDetails.destination,
      dateTime: bookingDetails.dateTime,
      members: bookingDetails.members,
      notes: bookingDetails.notes,
      status: 'upcoming'
    };
    
    // Save to localStorage
    const currentBookings = JSON.parse(localStorage.getItem('calRideBookings') || '[]');
    currentBookings.unshift(newRide);
    localStorage.setItem('calRideBookings', JSON.stringify(currentBookings));
    
    // Dispatch custom event to notify Bookings page
    window.dispatchEvent(new Event('bookingsUpdated'));

    alert(`Ride Booked Successfully!\n\nThe amount will be deducted from your salary.`);
    setIsBookingOpen(false);
    setBookingDetails({ departure: '', destination: '', dateTime: '', members: '1', category: 'Cab', notes: '' });
  };

  useEffect(() => {
    const userVal = userFromUrl || storedUser;
    if (userVal) {
      const name = userVal.includes('@') ? userVal.split('@')[0] : userVal;
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
    }
  }, [location.search, storedUser, userFromUrl]);

  if (location.pathname === '/') {
    if (isLoggedIn) {
      return <Navigate to={`/bookings${location.search}`} replace />;
    } else {
      return (
        <Routes>
          <Route path="/" element={<Landing />} />
        </Routes>
      );
    }
  }

  return (
    <div className="app-container">
      <Header />

      <div style={{ width: '100%', maxWidth: '100%', margin: '0 auto', padding: '1.5rem 5% 3rem 5%' }}>
        {/* ── Hero Banner ────────────────────────────────────────────── */}
        <div style={{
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
            <h1 style={{ fontSize: '2.1rem', fontWeight: '700', color: 'var(--text-dark)', margin: '0 0 0.3rem 0' }}>
              Hello, {userName}!&nbsp;<span style={{ fontSize: '1.8rem' }}>👋</span>
            </h1>
            <p style={{ fontSize: '1.25rem', fontWeight: '500', color: 'var(--text-dark)', margin: '0 0 0.75rem 0' }}>Your journey, simplified.</p>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5', maxWidth: '300px' }}>
              Manage your rides, preferences and subscriptions<br />all in one place.
            </p>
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
        {location.pathname === '/bookings' && (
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
              <button
                onClick={() => setIsBookingOpen(true)}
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
                  marginBottom: '1.5rem',
                }}
              >
                Book a Ride Now <ArrowRight size={18} />
              </button>
              {/* Feature badges */}
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Car size={16} color="#fbbf24" />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Real-time<br/>Tracking</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Safe &<br/>Reliable</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={16} color="#fbbf24" />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Timely<br/>Arrivals</span>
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
                <p style={{ color: '#6b7280', fontSize: '0.68rem', margin: '0 0 0.85rem 0', lineHeight: '1.4' }}>Open on your mobile<br/>for the best experience</p>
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

        <Routes>
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/vehicles" element={<Vehicles />} />
          <Route path="/onemile" element={<OneMile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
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
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            width: '90%',
            maxWidth: '520px',
            padding: '2.5rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15), 0 10px 10px -5px rgba(0,0,0,0.04)',
            position: 'relative',
          }}>
            <button 
              onClick={() => setIsBookingOpen(false)}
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
              }}
            >
              ✕
            </button>
            <h3 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '1.5rem', color: '#111' }}>
              Book Your Ride
            </h3>
            
            <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Departure Address</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. W Hotel, 45 King St"
                  value={bookingDetails.departure}
                  onChange={(e) => setBookingDetails({ ...bookingDetails, departure: e.target.value })}
                  style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Destination Address</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Airport Terminal 1"
                  value={bookingDetails.destination}
                  onChange={(e) => setBookingDetails({ ...bookingDetails, destination: e.target.value })}
                  style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Date & Time</label>
                  <input 
                    type="datetime-local" 
                    required
                    value={bookingDetails.dateTime}
                    onChange={(e) => setBookingDetails({ ...bookingDetails, dateTime: e.target.value })}
                    style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none' }}
                  />
                </div>

                <div style={{ width: '120px' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Passengers</label>
                  <select 
                    value={bookingDetails.members}
                    onChange={(e) => setBookingDetails({ ...bookingDetails, members: e.target.value })}
                    style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none', background: 'white' }}
                  >
                    <option value="1">1 Person</option>
                    <option value="2">2 People</option>
                    <option value="3">3 People</option>
                    <option value="4">4 People</option>
                    <option value="5+">5+ People</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#374151' }}>Vehicle Category</label>
                <select 
                  value={bookingDetails.category}
                  onChange={(e) => setBookingDetails({ ...bookingDetails, category: e.target.value })}
                  style={{ width: '100%', padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid var(--border-color)', outline: 'none', background: 'white' }}
                >
                  <option value="Cab">Standard Cab</option>
                  <option value="SUV">Luxury SUV</option>
                  <option value="Premium">Premium Sedan</option>
                  <option value="Eco">Eco Friendly Cab</option>
                  <option value="Shuttle">Group Shuttle</option>
                </select>
              </div>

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
