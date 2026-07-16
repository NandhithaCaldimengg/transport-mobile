import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, MapPin, Car, XCircle, CheckCircle,
  Briefcase, User, Truck, Loader2, ChevronRight, Bell
} from 'lucide-react';

const API = 'http://localhost:5004/api';

const Bookings = () => {
  const [userName, setUserName] = useState('User');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [rides, setRides] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [drivers, setDrivers] = useState([]); // drivers for current vendor
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [notification, setNotification] = useState(null); // inline toast
  const [selectedTrackingRide, setSelectedTrackingRide] = useState(null);

  const [userRole, setUserRole] = useState(() => sessionStorage.getItem('calRideUserRole') || 'passenger');
  const [currentId, setCurrentId] = useState(() => sessionStorage.getItem('calRideVendorId') || '');

  // Keep role & vendorId in sync with async query params resolution
  useEffect(() => {
    const handleRoleChange = () => {
      setUserRole(sessionStorage.getItem('calRideUserRole') || 'passenger');
      setCurrentId(sessionStorage.getItem('calRideVendorId') || '');
    };
    window.addEventListener('modulePrefsChanged', handleRoleChange);
    return () => window.removeEventListener('modulePrefsChanged', handleRoleChange);
  }, []);

  // ── helpers ──────────────────────────────────────────────────────
  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      let url = `${API}/bookings`;
      if (userRole === 'vendor')  url += `?vendorId=${currentId}`;
      if (userRole === 'driver')  url += `?driverId=${currentId}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch bookings');
      const data = await res.json();
      setRides(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendors = async () => {
    if (userRole !== 'passenger') return;
    try {
      const res = await fetch(`${API}/vendors`);
      if (res.ok) setVendors(await res.json());
    } catch {}
  };

  const fetchDrivers = async () => {
    if (userRole !== 'vendor') return;
    try {
      const res = await fetch(`${API}/drivers?vendorId=${currentId}`);
      if (res.ok) setDrivers(await res.json());
    } catch {}
  };

  useEffect(() => {
    fetchBookings();
    fetchVendors();
    fetchDrivers();
    const handleUpdates = () => fetchBookings();
    window.addEventListener('bookingsUpdated', handleUpdates);
    return () => window.removeEventListener('bookingsUpdated', handleUpdates);
  }, [userRole, currentId]);

  useEffect(() => {
    const storedUser = sessionStorage.getItem('calRideUser');
    if (storedUser) {
      const name = storedUser.includes('@') ? storedUser.split('@')[0] : storedUser;
      setUserName(name.charAt(0).toUpperCase() + name.slice(1));
    }
  }, []);

  // ── actions ──────────────────────────────────────────────────────
  const patchBooking = async (id, payload, successMsg) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`${API}/bookings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Update failed');
      showNotification(successMsg || 'Updated!');
      fetchBookings();
    } catch (e) {
      showNotification(e.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCancelRide = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    setUpdatingId(id);
    try {
      const res = await fetch(`${API}/bookings/${id}/cancel`, { method: 'PUT' });
      if (!res.ok) throw new Error('Failed to cancel');
      showNotification('Booking cancelled.');
      fetchBookings();
    } catch (e) {
      showNotification(e.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssignVendor = (bookingId, selectedVendorId) =>
    patchBooking(bookingId, { assignedVendor: selectedVendorId || null },
      selectedVendorId ? 'Vendor assigned!' : 'Vendor removed.');

  const handleAssignDriver = (bookingId, selectedDriverId) =>
    patchBooking(bookingId, { assignedDriver: selectedDriverId || null },
      selectedDriverId ? '🚗 Driver assigned! Employee notified.' : 'Driver removed.');

  const handleDriverPickup  = (id) => patchBooking(id, { status: 'pickedup' },  '✅ Ride started — passenger picked up!');
  const handleDriverComplete= (id) => patchBooking(id, { status: 'completed' }, '🏁 Ride completed. Vendor notified!');

  // ── tab data ─────────────────────────────────────────────────────
  const TABS = userRole === 'driver'
    ? ['upcoming', 'pickedup', 'completed']
    : ['upcoming', 'completed', 'cancelled'];

  const getTabRides = () => rides.filter(r => {
    if (activeTab === 'cancelled') return r.status === 'cancelled' || r.status === 'canceled';
    return r.status === activeTab;
  });
  const filteredRides = getTabRides();

  // ── date helpers ─────────────────────────────────────────────────
  const fmt = (d) => {
    try {
      const dt = new Date(d);
      return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
             + ' • ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch { return d; }
  };
  const mon = (d) => { try { return new Date(d).toLocaleDateString('en-US', { month: 'short' }).toUpperCase(); } catch { return 'RIDE'; } };
  const day = (d) => { try { return new Date(d).getDate(); } catch { return '•'; } };

  // ── status colour ─────────────────────────────────────────────────
  const statusStyle = (s) => {
    const map = {
      upcoming: { bg: '#d1fae5', color: '#059669' },
      pickedup: { bg: '#dbeafe', color: '#2563eb' },
      completed:{ bg: '#f3f4f6', color: '#6b7280' },
      canceled: { bg: '#fee2e2', color: '#dc2626' },
      cancelled:{ bg: '#fee2e2', color: '#dc2626' },
    };
    return map[s] || { bg: '#f3f4f6', color: '#374151' };
  };

  // ── render ────────────────────────────────────────────────────────
  return (
    <div style={{ width: '100%' }}>
      {/* inline notification */}
      {notification && (
        <div style={{
          position: 'fixed', top: '1.2rem', right: '1.2rem', zIndex: 9999,
          background: notification.type === 'error' ? '#fef2f2' : '#f0fdf4',
          border: `1px solid ${notification.type === 'error' ? '#fca5a5' : '#86efac'}`,
          color: notification.type === 'error' ? '#dc2626' : '#16a34a',
          padding: '0.85rem 1.4rem', borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          fontWeight: '600', fontSize: '0.9rem',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          animation: 'fadeIn 0.2s ease',
        }}>
          <Bell size={16} /> {notification.msg}
        </div>
      )}

      {/* role badge */}
      {userRole !== 'passenger' && (
        <div style={{
          marginBottom: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          padding: '0.3rem 0.85rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700',
          background: userRole === 'vendor' ? '#fef3c7' : '#eff6ff',
          color: userRole === 'vendor' ? '#d97706' : '#3b82f6',
        }}>
          {userRole === 'vendor' ? <Briefcase size={13} /> : <Truck size={13} />}
          {userRole === 'vendor' ? 'Vendor Portal — Assign Drivers' : 'Driver Portal — Update Ride Status'}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1.5rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
        {TABS.map((tab) => {
          const count = rides.filter(r => {
            if (tab === 'cancelled') return r.status === 'cancelled' || r.status === 'canceled';
            return r.status === tab;
          }).length;
          const label = tab === 'completed' && userRole === 'driver' ? 'Dropped' : tab;
          return (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              background: 'transparent', border: 'none',
              padding: '0.75rem 0.5rem', fontSize: '1rem', fontWeight: '600',
              color: activeTab === tab ? 'var(--text-dark)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '3px solid #fbbf24' : '3px solid transparent',
              cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s',
            }}>
              {label} ({count})
            </button>
          );
        })}
      </div>

      {/* Bookings list */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4rem', color: '#9ca3af' }}>
          <Loader2 size={36} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
          <span>Loading bookings...</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredRides.length === 0 ? (
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
              No {activeTab} bookings found.
            </div>
          ) : (
            filteredRides.map((ride) => {
              const ss = statusStyle(ride.status);
              return (
                <div key={ride._id} style={{
                  background: 'white', borderRadius: '16px',
                  border: '1px solid var(--border-color)',
                  padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  display: 'flex', gap: '1.5rem', alignItems: 'flex-start',
                  opacity: updatingId === ride._id ? 0.6 : 1,
                  transition: 'opacity 0.2s',
                }}>

                  {/* Date tile */}
                  <div style={{ background: '#f9fafb', borderRadius: '12px', padding: '0.6rem 0.9rem', textAlign: 'center', flexShrink: 0, border: '1px solid var(--border-color)', minWidth: '70px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#9ca3af', letterSpacing: '0.08em' }}>{mon(ride.date)}</div>
                    <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#111', lineHeight: 1.1 }}>{day(ride.date)}</div>
                  </div>

                  {/* Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '700', fontSize: '1.05rem', color: '#111' }}>{ride.vehicleType || 'Cab'} Ride</span>
                      <span style={{ background: ss.bg, color: ss.color, fontSize: '0.7rem', fontWeight: '700', padding: '0.15rem 0.55rem', borderRadius: '50px', textTransform: 'capitalize' }}>
                        {ride.status === 'completed' && userRole === 'driver' ? 'dropped' : ride.status}
                      </span>
                      {ride.bookingId && (
                        <span style={{
                          background: '#f3f4f6', color: '#4b5563',
                          fontSize: '0.7rem', fontWeight: '700',
                          padding: '0.15rem 0.55rem', borderRadius: '50px',
                          fontFamily: 'monospace'
                        }}>
                          {ride.bookingId}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                        <Clock size={14} color="#9ca3af" /> {fmt(ride.date)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                        <MapPin size={14} color="#9ca3af" /> {ride.pickup} → {ride.destination}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                        <Car size={14} color="#9ca3af" /> {ride.passengers} passenger{ride.passengers !== 1 ? 's' : ''}
                      </div>
                      {ride.selectedSeat && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: '#10b981', fontWeight: '600' }}>
                          <span style={{ fontSize: '0.9rem' }}>💺</span> {ride.selectedSeat}
                        </div>
                      )}
                    </div>

                    {/* ─── PASSENGER view: vendor info + driver info once assigned ─── */}
                    {userRole === 'passenger' && (
                      <div style={{ marginTop: '1rem', borderTop: '1px dashed #e5e7eb', paddingTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem' }}>
                        {/* vendor assignment */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#6b7280' }}>
                          <Briefcase size={14} color="#9ca3af" />
                          <span>Vendor:</span>
                          {ride.status === 'upcoming' ? (
                            <select
                              value={ride.assignedVendor?._id || ride.assignedVendor || ''}
                              onChange={(e) => handleAssignVendor(ride._id, e.target.value)}
                              style={{ padding: '0.3rem 0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.82rem', outline: 'none' }}>
                              <option value="">Unassigned</option>
                              {vendors.map(v => <option key={v._id} value={v._id}>{v.name} ({v.serviceType})</option>)}
                            </select>
                          ) : (
                            <strong style={{ color: '#111827' }}>{ride.assignedVendor?.name || '—'}</strong>
                          )}
                        </div>

                        {/* driver info (visible once assigned by vendor) */}
                        {ride.assignedDriver && (
                          <div style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            background: '#f0fdf4', border: '1px solid #86efac',
                            padding: '0.4rem 0.85rem', borderRadius: '10px', fontSize: '0.82rem', color: '#16a34a', fontWeight: '600',
                          }}>
                            <Truck size={14} />
                            Your ride partner: <strong>{ride.assignedDriver?.name || '—'}</strong>
                            {ride.assignedDriver?.phone && <span style={{ fontWeight: '400', color: '#6b7280' }}>· {ride.assignedDriver.phone}</span>}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ─── VENDOR view: assign driver ─── */}
                    {userRole === 'vendor' && (
                      <div style={{ marginTop: '1rem', borderTop: '1px dashed #e5e7eb', paddingTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#6b7280' }}>
                          <Truck size={14} color="#9ca3af" />
                          <span>Assign Driver:</span>
                          {ride.status === 'upcoming' || ride.status === 'pickedup' ? (
                            <select
                              value={ride.assignedDriver?._id || ride.assignedDriver || ''}
                              onChange={(e) => handleAssignDriver(ride._id, e.target.value)}
                              style={{ padding: '0.3rem 0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.82rem', outline: 'none' }}>
                              <option value="">Unassigned</option>
                              {drivers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                            </select>
                          ) : (
                            <strong style={{ color: '#111827' }}>{ride.assignedDriver?.name || '—'}</strong>
                          )}
                        </div>

                        <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                          Payment: <strong>{ride.paymentMethod}</strong>
                        </div>
                      </div>
                    )}

                    {/* ─── DRIVER view: pickup and route summary ─── */}
                    {userRole === 'driver' && (
                      <div style={{ marginTop: '1rem', borderTop: '1px dashed #e5e7eb', paddingTop: '0.75rem', fontSize: '0.82rem', color: '#4b5563' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <User size={13} color="#9ca3af" />
                          <span>Booked for <strong>1 passenger</strong> · Payment: <strong>{ride.paymentMethod}</strong></span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ─── Action buttons ─── */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0, minWidth: '120px' }}>
                    {/* DRIVER actions */}
                    {userRole === 'driver' && ride.status === 'upcoming' && (
                      <>
                        <button onClick={() => handleDriverPickup(ride._id)} style={btnStyle('#2563eb')}>
                          <Truck size={14} /> Picked Up
                        </button>
                        <button onClick={() => handleDriverComplete(ride._id)} style={btnStyle('#10b981')}>
                          <CheckCircle size={14} /> Dropped
                        </button>
                      </>
                    )}
                    {userRole === 'driver' && ride.status === 'pickedup' && (
                      <button onClick={() => handleDriverComplete(ride._id)} style={btnStyle('#10b981')}>
                        <CheckCircle size={14} /> Drop Off
                      </button>
                    )}

                    {/* PASSENGER Track Ride */}
                    {userRole === 'passenger' && 
                     (ride.status === 'upcoming' || ride.status === 'pickedup') && (
                      <button 
                        onClick={() => setSelectedTrackingRide(ride)} 
                        style={btnStyle('#10b981', '#f0fdf4', '#86efac')}
                      >
                        📡 Track Ride
                      </button>
                    )}

                    {/* PASSENGER cancel — only visible to the specific employee who booked it */}
                    {userRole === 'passenger' && 
                     ride.status === 'upcoming' && 
                     String(ride.passengerName || '').toLowerCase() === String(sessionStorage.getItem('calRideUser') || '').toLowerCase() && (
                      <button onClick={() => handleCancelRide(ride._id)} style={btnStyle('#dc2626', '#fef2f2', '#fee2e2')}>
                        <XCircle size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Live Tracking Modal */}
      {selectedTrackingRide && (
        <LiveTrackingModal 
          ride={selectedTrackingRide} 
          onClose={() => setSelectedTrackingRide(null)} 
        />
      )}
    </div>
  );
};

// ── Live Tracking Modal Component ──────────────────────────────────
const LiveTrackingModal = ({ ride, onClose }) => {
  const [gpsData, setGpsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchLocation = async () => {
      try {
        const res = await fetch(`http://localhost:5004/api/bookings/${ride._id}/track`);
        if (!res.ok) throw new Error('API failed');
        const data = await res.json();
        if (active) {
          setGpsData(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError('Waiting for GPS signal...');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchLocation();
    const interval = setInterval(fetchLocation, 3000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [ride]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '480px', padding: '2rem', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', position: 'relative', border: '1px solid #e5e7eb' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: '#f3f4f6', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }} onMouseOver={e=>e.currentTarget.style.background='#e5e7eb'} onMouseOut={e=>e.currentTarget.style.background='#f3f4f6'}>
          <XCircle size={18} color="#4b5563" />
        </button>

        <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.3rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          Live Ride Tracking
        </h3>
        <p style={{ fontSize: '0.82rem', color: '#6b7280', margin: '0 0 1.5rem 0' }}>
          Booking Ref: <strong style={{ color: '#111827', fontFamily: 'monospace' }}>{ride.bookingId}</strong>
        </p>

        {loading && !gpsData ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 0', gap: '1rem', color: '#9ca3af' }}>
            <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
            <span>Establishing secure GPS link...</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Connection quality / GPS provider badge */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#f9fafb', borderRadius: '12px', border: '1px solid #f3f4f6' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ width: '8px', height: '8px', background: error ? '#ef4444' : '#10b981', borderRadius: '50%', display: 'inline-block' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#374151' }}>
                  {error ? 'Reconnecting' : 'Signal Connected'}
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: '#6b7280' }}>
                Via {gpsData?.provider || 'GPS'}
              </span>
            </div>

            {/* Map / Coordinates Card */}
            <div style={{ background: '#000000', color: '#fbbf24', borderRadius: '16px', padding: '1.5rem', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '0.75rem', boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.5)', position: 'relative', overflow: 'hidden' }}>
              {/* Soft background grid lines */}
              <div style={{ position: 'absolute', inset: 0, opacity: 0.05, backgroundImage: 'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
              
              <div style={{ zIndex: 1 }}>
                <div style={{ color: '#86efac', fontWeight: 'bold', fontSize: '0.78rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>System Telemetry</div>
                <div>VEHICLE: {gpsData?.vehicleName || ride.vehicleType || 'Cab'}</div>
                <div>PLATE:   {gpsData?.plateNumber || '—'}</div>
                <div style={{ marginTop: '0.5rem' }}>LATITUDE:  {gpsData?.latitude?.toFixed(6) || 'Calculating...'}</div>
                <div>LONGITUDE: {gpsData?.longitude?.toFixed(6) || 'Calculating...'}</div>
                <div style={{ color: '#9ca3af', fontSize: '0.72rem', marginTop: '0.75rem' }}>UPDATED:   {gpsData?.timestamp ? new Date(gpsData.timestamp).toLocaleTimeString() : '—'}</div>
              </div>
            </div>

            {/* Travel route progress track */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#9ca3af', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                <span>Route Progress</span>
                <span style={{ color: '#2563eb' }}>{ride.status === 'pickedup' ? 'En Route' : 'Assigned'}</span>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', position: 'relative', padding: '0 0.5rem' }}>
                {/* Visual line */}
                <div style={{ position: 'absolute', left: '1.5rem', right: '1.5rem', top: '50%', height: '4px', background: '#e5e7eb', zIndex: 0, borderRadius: '2px' }} />
                {/* Active progress color overlay */}
                <div style={{ position: 'absolute', left: '1.5rem', width: ride.status === 'pickedup' ? '50%' : '15%', top: '50%', height: '4px', background: '#fbbf24', zIndex: 1, borderRadius: '2px', transition: 'width 0.5s ease' }} />
                
                {/* Departure point */}
                <div style={{ width: '20px', height: '20px', background: '#fbbf24', borderRadius: '50%', border: '4px solid white', boxShadow: '0 2px 5px rgba(0,0,0,0.15)', zIndex: 2 }} title="Pickup" />
                
                {/* Car Icon (Updating Live position) */}
                <div style={{ flex: 1, display: 'flex', justifyContent: ride.status === 'pickedup' ? 'center' : 'flex-start', paddingLeft: ride.status === 'pickedup' ? '0' : '20px', zIndex: 2, transition: 'all 0.5s ease' }}>
                  <div style={{ background: '#111827', color: 'white', padding: '0.35rem 0.55rem', borderRadius: '30px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.25rem', boxShadow: '0 4px 10px rgba(0,0,0,0.2)', animation: 'bounceCar 1s infinite alternate' }}>
                    🚗
                  </div>
                </div>

                {/* Destination point */}
                <div style={{ width: '20px', height: '20px', background: '#10b981', borderRadius: '50%', border: '4px solid white', boxShadow: '0 2px 5px rgba(0,0,0,0.15)', zIndex: 2 }} title="Destination" />
              </div>

              {/* Address label columns */}
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginTop: '0.25rem' }}>
                <div style={{ width: '45%', textAlign: 'left' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#111827' }}>Pickup</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ride.pickup}</div>
                </div>
                <div style={{ width: '45%', textAlign: 'right' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#111827' }}>Drop-off</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ride.destination}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes bounceCar {
          from { transform: translateY(0); }
          to { transform: translateY(-3px); }
        }
      `}</style>
    </div>
  );
};

// ── button helper ─────────────────────────────────────────────────
const btnStyle = (color, bg = null, border = null) => ({
  background:    bg     || color + '18',
  border:        `1px solid ${border || color + '55'}`,
  borderRadius:  '8px',
  padding:       '0.55rem 1rem',
  fontSize:      '0.82rem',
  fontWeight:    '700',
  cursor:        'pointer',
  color,
  display:       'flex',
  alignItems:    'center',
  gap:           '0.3rem',
  justifyContent:'center',
  whiteSpace:    'nowrap',
});

export default Bookings;
