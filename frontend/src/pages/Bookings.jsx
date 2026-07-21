import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, MapPin, Car, XCircle, CheckCircle,
  Briefcase, User, Truck, Loader2, ChevronRight, Bell
} from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api`;

const Bookings = () => {
  const [userName, setUserName] = useState('User');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [rides, setRides] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [drivers, setDrivers] = useState([]); // drivers for current vendor
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [notification, setNotification] = useState(null); // inline toast
  const [editingPointsRide, setEditingPointsRide] = useState(null);
  const [editBoarding, setEditBoarding] = useState('');
  const [editDropping, setEditDropping] = useState('');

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

  const handleSavePoints = async () => {
    if (!editingPointsRide) return;
    try {
      const res = await fetch(`${API}/bookings/${editingPointsRide._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardingPoint: editBoarding,
          droppingPoint: editDropping
        })
      });
      if (res.ok) {
        setNotification({ type: 'success', msg: 'Boarding & Drop-off points updated & email sent!' });
        setEditingPointsRide(null);
        fetchRides();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ── tab data ─────────────────────────────────────────────────────
  const TABS = (userRole === 'driver' || userRole === 'vendor')
    ? ['upcoming', 'pickedup', 'completed', 'cancelled']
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
                    <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-dark)', lineHeight: 1.1 }}>{day(ride.date)}</div>
                  </div>

                  {/* Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '700', fontSize: '1.05rem', color: 'var(--text-dark)' }}>{ride.vehicleType || 'Cab'} Ride</span>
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

                    {(ride.boardingPoint || ride.droppingPoint) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem', fontSize: '0.82rem' }}>
                        {ride.boardingPoint && (
                          <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '0.2rem 0.6rem', borderRadius: '6px', fontWeight: '700' }}>
                            📍 Boarding: {ride.boardingPoint}
                          </span>
                        )}
                        {ride.droppingPoint && (
                          <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '0.2rem 0.6rem', borderRadius: '6px', fontWeight: '700' }}>
                            🏁 Drop-off: {ride.droppingPoint}
                          </span>
                        )}
                      </div>
                    )}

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
                            background: ride.driverAcceptance === 'rejected' ? '#fef2f2' : ride.driverAcceptance === 'accepted' ? '#f0fdf4' : '#fffbe6',
                            border: `1px solid ${ride.driverAcceptance === 'rejected' ? '#fecaca' : ride.driverAcceptance === 'accepted' ? '#86efac' : '#ffe58f'}`,
                            padding: '0.4rem 0.85rem', borderRadius: '10px', fontSize: '0.82rem',
                            color: ride.driverAcceptance === 'rejected' ? '#dc2626' : ride.driverAcceptance === 'accepted' ? '#16a34a' : '#d48806',
                            fontWeight: '600',
                          }}>
                            <Truck size={14} />
                            <span>Assigned Driver: <strong>{ride.assignedDriver?.name || '—'}</strong></span>
                            {ride.assignedDriver?.phone && <span style={{ fontWeight: '400', color: '#6b7280' }}>· {ride.assignedDriver.phone}</span>}
                            <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'white', border: '1px solid currentColor', textTransform: 'capitalize' }}>
                              {ride.driverAcceptance || 'pending'}
                            </span>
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
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <select
                                value={ride.assignedDriver?._id || ride.assignedDriver || ''}
                                onChange={(e) => handleAssignDriver(ride._id, e.target.value)}
                                style={{ padding: '0.3rem 0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.82rem', outline: 'none' }}>
                                <option value="">Select Driver</option>
                                {drivers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                              </select>
                              {ride.assignedDriver && (
                                <span style={{
                                  fontSize: '0.72rem', fontWeight: '700', padding: '0.15rem 0.5rem', borderRadius: '4px',
                                  background: ride.driverAcceptance === 'accepted' ? '#ecfdf5' : '#fef3c7',
                                  color: ride.driverAcceptance === 'accepted' ? '#059669' : '#d97706',
                                  textTransform: 'capitalize'
                                }}>
                                  {ride.driverAcceptance || 'pending'}
                                </span>
                              )}
                            </div>
                          ) : (
                            <strong style={{ color: '#111827' }}>{ride.assignedDriver?.name || '—'}</strong>
                          )}
                        </div>

                        {ride.driverRejectionReason && (
                          <div style={{ fontSize: '0.78rem', color: '#dc2626', background: '#fef2f2', padding: '0.2rem 0.6rem', borderRadius: '6px', border: '1px solid #fee2e2' }}>
                            ⚠️ Rejected Reason: <strong>{ride.driverRejectionReason}</strong>
                          </div>
                        )}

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
                    {/* DRIVER / VENDOR actions */}
                    {(userRole === 'driver' || userRole === 'vendor') && ride.status === 'upcoming' && (
                      <>
                        <button onClick={() => { setEditingPointsRide(ride); setEditBoarding(ride.boardingPoint || ''); setEditDropping(ride.droppingPoint || ''); }} style={btnStyle('#d97706', '#fffbe6', '#ffe58f')}>
                          📍 Set Points
                        </button>
                        <button onClick={() => handleDriverPickup(ride._id)} style={btnStyle('#2563eb')}>
                          <Truck size={14} /> Picked Up
                        </button>
                        <button onClick={() => handleDriverComplete(ride._id)} style={btnStyle('#10b981')}>
                          <CheckCircle size={14} /> Dropped
                        </button>
                      </>
                    )}
                    {(userRole === 'driver' || userRole === 'vendor') && ride.status === 'pickedup' && (
                      <button onClick={() => handleDriverComplete(ride._id)} style={btnStyle('#10b981')}>
                        <CheckCircle size={14} /> Drop Off
                      </button>
                    )}

                    {/* Cancel booking — visible on any upcoming ride */}
                    {ride.status === 'upcoming' && (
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
      {/* Driver Set/Edit Points Modal */}
      {editingPointsRide && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', padding: '1.75rem',
            maxWidth: '440px', width: '100%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', color: '#111827', fontWeight: '800' }}>
              Set Pickup & Drop-off Points
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6b7280', margin: '0 0 1.25rem 0' }}>
              Specify exact boarding and drop-off points for Booking Ref: <strong>{editingPointsRide.bookingId}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Boarding Point (Exact Pickup Spot)
                </label>
                <input
                  type="text"
                  value={editBoarding}
                  onChange={(e) => setEditBoarding(e.target.value)}
                  placeholder="e.g. Gate 2, Pickup Bay A, Main Lobby"
                  style={{
                    width: '100%', borderRadius: '8px', border: '1px solid #d1d5db',
                    padding: '0.65rem 0.75rem', fontSize: '0.85rem', outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                  Dropping Point (Exact Drop Spot)
                </label>
                <input
                  type="text"
                  value={editDropping}
                  onChange={(e) => setEditDropping(e.target.value)}
                  placeholder="e.g. Terminal 1, Building B Entrance"
                  style={{
                    width: '100%', borderRadius: '8px', border: '1px solid #d1d5db',
                    padding: '0.65rem 0.75rem', fontSize: '0.85rem', outline: 'none'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => setEditingPointsRide(null)}
                style={{
                  background: '#f3f4f6', color: '#4b5563', border: 'none',
                  padding: '0.55rem 1rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSavePoints}
                style={{
                  background: '#10b981', color: 'white', border: 'none',
                  padding: '0.55rem 1.25rem', borderRadius: '8px', fontWeight: '700',
                  fontSize: '0.82rem', cursor: 'pointer'
                }}
              >
                Save & Email Passenger
              </button>
            </div>
          </div>
        </div>
      )}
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
