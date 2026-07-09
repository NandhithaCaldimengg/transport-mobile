import React, { useState, useEffect } from 'react';
import { Settings, CreditCard, Car, Briefcase, ChevronRight, MapPin, Clock, CheckCircle, RotateCcw, ArrowRight, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Bookings = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('Sujitha');
  const [activeTab, setActiveTab] = useState('upcoming'); // upcoming, completed, cancelled
  const [rides, setRides] = useState([]);

  // Load from localStorage or mock if empty
  const loadRides = () => {
    const stored = localStorage.getItem('calRideBookings');
    if (stored) {
      setRides(JSON.parse(stored));
    } else {
      const defaultRides = [
        {
          id: 'ride-default-1',
          title: 'Office Pickup',
          departure: 'Home',
          destination: 'Office',
          dateTime: '2025-07-12T09:00',
          members: '1',
          status: 'upcoming'
        },
        {
          id: 'ride-default-2',
          title: 'Home Drop',
          departure: 'Office',
          destination: 'Home',
          dateTime: '2025-07-09T17:30',
          members: '1',
          status: 'completed'
        }
      ];
      localStorage.setItem('calRideBookings', JSON.stringify(defaultRides));
      setRides(defaultRides);
    }
  };

  useEffect(() => {
    loadRides();
    
    // Listen for custom bookingsUpdated event from App.jsx modal
    const handleUpdates = () => loadRides();
    window.addEventListener('bookingsUpdated', handleUpdates);
    return () => window.removeEventListener('bookingsUpdated', handleUpdates);
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('calRideUser');
    if (storedUser) {
      const name = storedUser.includes('@') ? storedUser.split('@')[0] : storedUser;
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
    }
  }, []);

  const handleCancelRide = (id) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      const updated = rides.map(ride => {
        if (ride.id === id) {
          return { ...ride, status: 'cancelled' };
        }
        return ride;
      });
      localStorage.setItem('calRideBookings', JSON.stringify(updated));
      setRides(updated);
    }
  };

  const filteredRides = rides.filter(ride => ride.status === activeTab);

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return dateStr;
    }
  };

  const getMonthStr = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    } catch (e) {
      return 'RIDE';
    }
  };

  const getDayStr = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.getDate();
    } catch (e) {
      return '•';
    }
  };

  return (
    <div style={{ width: '100%' }}>
      {/* ── Tabs Header ────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '1.5rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
        {['upcoming', 'completed', 'cancelled'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '0.75rem 0.5rem',
              fontSize: '1rem',
              fontWeight: '600',
              color: activeTab === tab ? 'var(--text-dark)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '3px solid #fbbf24' : '3px solid transparent',
              cursor: 'pointer',
              textTransform: 'capitalize',
              transition: 'all 0.2s',
            }}
          >
            {tab} Bookings ({rides.filter(r => r.status === tab).length})
          </button>
        ))}
      </div>

      {/* ── Bookings Content ───────────────────────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredRides.length === 0 ? (
          <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
            No {activeTab} bookings found.
          </div>
        ) : (
          filteredRides.map((ride) => (
            <div key={ride.id} style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              
              {/* Date Card */}
              <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '0.6rem 0.9rem', textAlign: 'center', flexShrink: 0, border: '1px solid var(--border-color)', minWidth: '70px' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#9ca3af', letterSpacing: '0.08em' }}>{getMonthStr(ride.dateTime)}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#111', lineHeight: 1.1 }}>{getDayStr(ride.dateTime)}</div>
              </div>

              {/* Details */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                  <span style={{ fontWeight: '700', fontSize: '1.05rem', color: '#111' }}>{ride.title || 'Cab Ride'}</span>
                  <span style={{ 
                    background: ride.status === 'upcoming' ? '#d1fae5' : ride.status === 'completed' ? '#dbeafe' : '#fee2e2', 
                    color: ride.status === 'upcoming' ? '#059669' : ride.status === 'completed' ? '#2563eb' : '#dc2626', 
                    fontSize: '0.7rem', 
                    fontWeight: '700', 
                    padding: '0.15rem 0.55rem', 
                    borderRadius: '50px',
                    textTransform: 'capitalize'
                  }}>
                    {ride.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                    <Clock size={14} color="#9ca3af" />
                    {formatDate(ride.dateTime)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                    <MapPin size={14} color="#9ca3af" />
                    {ride.departure} → {ride.destination}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                    <Car size={14} color="#9ca3af" />
                    {ride.members} Passenger{ride.members !== '1' ? 's' : ''}
                  </div>
                </div>

                {ride.notes && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: '#9ca3af', italic: 'true' }}>
                    * {ride.notes}
                  </div>
                )}
              </div>

              {/* Action Button */}
              {ride.status === 'upcoming' && (
                <button
                  onClick={() => handleCancelRide(ride.id)}
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fee2e2',
                    borderRadius: '8px',
                    padding: '0.55rem 1rem',
                    fontSize: '0.82rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    color: '#dc2626',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    transition: 'all 0.2s',
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.background = '#fee2e2'; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = '#fef2f2'; }}
                >
                  <XCircle size={14} /> Cancel Booking
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Bookings;
