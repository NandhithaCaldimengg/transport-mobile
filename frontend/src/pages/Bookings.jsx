import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, MapPin, Car, XCircle, CheckCircle,
  Briefcase, User, Truck, Loader2, ChevronRight, Bell
} from 'lucide-react';
import { jsPDF } from 'jspdf';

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
  const [activeDetailsRide, setActiveDetailsRide] = useState(null);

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

  const downloadPDF = (ride) => {
    const doc = new jsPDF();
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(17, 24, 39);
    doc.text("calRide - Booking Receipt", 14, 25);
    
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(14, 30, 196, 30);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(156, 163, 175);
    doc.text(`Booking Ref: ${ride.bookingId || 'N/A'}`, 14, 36);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 42);
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text("Ride Information", 14, 52);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(55, 65, 81);
    
    let y = 60;
    const drawRow = (label, value) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, 14, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(value || '—'), 70, y);
      y += 8;
    };
    
    drawRow("Passenger Name:", ride.passengerName);
    drawRow("Vehicle Category:", ride.vehicleType);
    drawRow("Status:", ride.status);
    drawRow("Scheduled Date & Time:", fmt(ride.date));
    drawRow("Boarding Spot:", ride.boardingPoint);
    drawRow("Drop-off Spot:", ride.droppingPoint);
    drawRow("From (Pickup):", ride.pickup);
    drawRow("To (Destination):", ride.destination);
    drawRow("Number of Passengers:", ride.passengers);
    drawRow("Selected Seat(s):", ride.selectedSeat);
    drawRow("Payment Method:", ride.paymentMethod);
    
    if (ride.assignedVendor) {
      y += 4;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(17, 24, 39);
      doc.text("Vendor Details", 14, y);
      y += 8;
      doc.setFontSize(11);
      const vName = typeof ride.assignedVendor === 'object' ? ride.assignedVendor.name : ride.assignedVendor;
      const vType = typeof ride.assignedVendor === 'object' ? ride.assignedVendor.serviceType : '';
      drawRow("Vendor Name:", vName);
      if (vType) drawRow("Service Type:", vType);
    }
    
    if (ride.assignedDriver) {
      y += 4;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(17, 24, 39);
      doc.text("Driver Details", 14, y);
      y += 8;
      doc.setFontSize(11);
      const dName = typeof ride.assignedDriver === 'object' ? ride.assignedDriver.name : ride.assignedDriver;
      const dPhone = typeof ride.assignedDriver === 'object' ? ride.assignedDriver.phone : '';
      drawRow("Driver Name:", dName);
      if (dPhone) drawRow("Driver Phone:", dPhone);
      if (ride.status === 'pickedup' || ride.status === 'completed') {
        drawRow("Picked Up Time:", fmt(ride.updatedAt));
      }
    }
    
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(156, 163, 175);
    doc.text("Thank you for riding with calRide. Have a safe journey!", 14, y + 10);
    
    doc.save(`calRide-Booking-${ride.bookingId || 'receipt'}.pdf`);
  };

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
        <div style={{
          background: 'white',
          border: '1px solid var(--border-color)',
          borderRadius: '20px',
          padding: '1.5rem',
          boxShadow: '0 4px 20px rgba(0,0,0,0.02)',
          overflowX: 'auto'
        }}>
          {filteredRides.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
              No {activeTab} bookings found.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: '800' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Booking ID</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Pickup</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Destination</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Date & Time</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Vehicle</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Seat(s)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Passengers</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Payment</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Details & Assignments</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRides.map((ride) => {
                  const ss = statusStyle(ride.status);
                  return (
                    <tr key={ride._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-dark)', opacity: updatingId === ride._id ? 0.6 : 1 }}>
                      <td style={{ padding: '1rem', fontWeight: '700', fontFamily: 'monospace' }}>{ride.bookingId}</td>
                      <td style={{ padding: '1rem' }}>
                        <div>{ride.pickup}</div>
                        {ride.boardingPoint && (
                          <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '0.2rem' }}>📍 Boarding: {ride.boardingPoint}</div>
                        )}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div>{ride.destination}</div>
                        {ride.droppingPoint && (
                          <div style={{ fontSize: '0.75rem', color: '#1d4ed8', marginTop: '0.2rem' }}>🏁 Drop-off: {ride.droppingPoint}</div>
                        )}
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{fmt(ride.date)}</td>
                      <td style={{ padding: '1rem' }}>{ride.vehicleType}</td>
                      <td style={{ padding: '1rem', fontWeight: '600', color: '#10b981' }}>{ride.selectedSeat || 'N/A'}</td>
                      <td style={{ padding: '1rem', textAlign: 'center' }}>{ride.passengers}</td>
                      <td style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{ride.paymentMethod}</td>
                      
                      {/* Details & Assignments Column */}
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          {/* Vendor info / drop down */}
                          {userRole === 'passenger' && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                              <span style={{ color: '#6b7280' }}>Vendor:</span>
                              {ride.status === 'upcoming' ? (
                                <select
                                  value={ride.assignedVendor?._id || ride.assignedVendor || ''}
                                  onChange={(e) => handleAssignVendor(ride._id, e.target.value)}
                                  style={{ padding: '0.2rem 0.4rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.8rem', outline: 'none' }}>
                                  <option value="">Unassigned</option>
                                  {vendors.map(v => <option key={v._id} value={v._id}>{v.name} ({v.serviceType})</option>)}
                                </select>
                              ) : (
                                <strong>{ride.assignedVendor?.name || '—'}</strong>
                              )}
                            </div>
                          )}

                          {/* Driver Info/Assigned info */}
                          {userRole === 'vendor' && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                              <span style={{ color: '#6b7280' }}>Driver:</span>
                              {ride.status === 'upcoming' || ride.status === 'pickedup' ? (
                                <select
                                  value={ride.assignedDriver?._id || ride.assignedDriver || ''}
                                  onChange={(e) => handleAssignDriver(ride._id, e.target.value)}
                                  style={{ padding: '0.2rem 0.4rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.8rem', outline: 'none' }}>
                                  <option value="">Select Driver</option>
                                  {drivers.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                                </select>
                              ) : (
                                <strong>{ride.assignedDriver?.name || '—'}</strong>
                              )}
                            </div>
                          )}

                          {/* Driver Acceptance */}
                          {ride.assignedDriver && (
                            <div style={{ fontSize: '0.75rem', color: '#4b5563' }}>
                              Driver: <strong>{ride.assignedDriver?.name || '—'}</strong>
                              <span style={{
                                marginLeft: '0.3rem',
                                fontSize: '0.65rem',
                                padding: '0.05rem 0.25rem',
                                borderRadius: '4px',
                                background: ride.driverAcceptance === 'accepted' ? '#ecfdf5' : ride.driverAcceptance === 'rejected' ? '#fef2f2' : '#fffbe6',
                                color: ride.driverAcceptance === 'accepted' ? '#10b981' : ride.driverAcceptance === 'rejected' ? '#ef4444' : '#d97706',
                                border: '1px solid currentColor',
                                textTransform: 'capitalize'
                              }}>
                                {ride.driverAcceptance || 'pending'}
                              </span>
                            </div>
                          )}

                          {ride.driverRejectionReason && (
                            <div style={{ fontSize: '0.7rem', color: '#dc2626' }}>
                              Rejected: {ride.driverRejectionReason}
                            </div>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '1rem' }}>
                        <span className={`status-pill status-${ride.status}`}>
                          {ride.status === 'completed' && userRole === 'driver' ? 'dropped' : ride.status}
                        </span>
                      </td>

                      {/* Actions Column */}
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: '120px' }}>
                          <button
                            onClick={() => setActiveDetailsRide(ride)}
                            style={{
                              background: '#fbbf2418',
                              border: '1px solid #fbbf2455',
                              borderRadius: '6px',
                              padding: '0.3rem 0.6rem',
                              color: '#fbbf24',
                              fontWeight: '700',
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              textAlign: 'center'
                            }}
                          >
                            View More
                          </button>
                          
                          {(userRole === 'driver' || userRole === 'vendor') && ride.status === 'upcoming' && (
                            <>
                              <button onClick={() => { setEditingPointsRide(ride); setEditBoarding(ride.boardingPoint || ''); setEditDropping(ride.droppingPoint || ''); }} style={{ ...btnStyle('#d97706', '#fffbe6', '#ffe58f'), padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                📍 Set Points
                              </button>
                              <button onClick={() => handleDriverPickup(ride._id)} style={{ ...btnStyle('#2563eb'), padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                <Truck size={12} /> Picked Up
                              </button>
                              <button onClick={() => handleDriverComplete(ride._id)} style={{ ...btnStyle('#10b981'), padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                <CheckCircle size={12} /> Dropped
                              </button>
                            </>
                          )}
                          {(userRole === 'driver' || userRole === 'vendor') && ride.status === 'pickedup' && (
                            <button onClick={() => handleDriverComplete(ride._id)} style={{ ...btnStyle('#10b981'), padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                              <CheckCircle size={12} /> Drop Off
                            </button>
                          )}
                          {ride.status === 'upcoming' && (
                            <button onClick={() => handleCancelRide(ride._id)} style={{ ...btnStyle('#dc2626', '#fef2f2', '#fee2e2'), padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                              <XCircle size={12} /> Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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

      {/* View More Details Modal */}
      {activeDetailsRide && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 99999,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            background: 'white', borderRadius: '24px', padding: '2.5rem',
            maxWidth: '780px', width: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)',
            position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.25rem'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f3f4f6', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.4rem', color: '#111827', fontWeight: '800' }}>
                  Booking Details
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#9ca3af', fontFamily: 'monospace' }}>
                  Ref: {activeDetailsRide.bookingId || '—'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  onClick={() => downloadPDF(activeDetailsRide)}
                  style={{
                    background: '#fbbf24', color: '#111', border: 'none',
                    padding: '0.5rem 1rem', borderRadius: '8px', fontWeight: '700',
                    fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem',
                    boxShadow: '0 2px 6px rgba(251, 191, 36, 0.3)'
                  }}
                  title="Download Receipt as PDF"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  PDF
                </button>
                <button
                  onClick={() => setActiveDetailsRide(null)}
                  style={{
                    background: '#f3f4f6', border: 'none', cursor: 'pointer',
                    width: '32px', height: '32px', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  <XCircle size={18} color="#4b5563" />
                </button>
              </div>
            </div>

            {/* Content Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingRight: '0.25rem', fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', color: '#374151' }}>
              
              {/* Ride Information Section */}
              <div>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#111827', fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.25rem' }}>
                  Ride Information
                </h4>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ width: '220px', padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Passenger Name:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.passengerName || 'Employee'}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Vehicle Category:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.vehicleType}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Status:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.status}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Scheduled Date & Time:</td>
                      <td style={{ padding: '0.45rem 0' }}>{fmt(activeDetailsRide.date)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Boarding Spot:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.boardingPoint || '—'}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Drop-off Spot:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.droppingPoint || '—'}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>From (Pickup):</td>
                      <td style={{ padding: '0.45rem 0', lineHeight: '1.4' }}>{activeDetailsRide.pickup}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>To (Destination):</td>
                      <td style={{ padding: '0.45rem 0', lineHeight: '1.4' }}>{activeDetailsRide.destination}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Number of Passengers:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.passengers}</td>
                    </tr>
                    {activeDetailsRide.selectedSeat && (
                      <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Selected Seat(s):</td>
                        <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.selectedSeat}</td>
                      </tr>
                    )}
                    <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Payment Method:</td>
                      <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.paymentMethod}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Vendor Details Section */}
              {activeDetailsRide.assignedVendor && (
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#111827', fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.25rem' }}>
                    Vendor Details
                  </h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ width: '220px', padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Vendor Name:</td>
                        <td style={{ padding: '0.45rem 0' }}>{typeof activeDetailsRide.assignedVendor === 'object' ? activeDetailsRide.assignedVendor.name : activeDetailsRide.assignedVendor}</td>
                      </tr>
                      {typeof activeDetailsRide.assignedVendor === 'object' && activeDetailsRide.assignedVendor.serviceType && (
                        <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Service Type:</td>
                          <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.assignedVendor.serviceType}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Driver Details Section */}
              {activeDetailsRide.assignedDriver && (
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#111827', fontWeight: 'bold', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.25rem' }}>
                    Driver Details
                  </h4>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ width: '220px', padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Driver Name:</td>
                        <td style={{ padding: '0.45rem 0' }}>{typeof activeDetailsRide.assignedDriver === 'object' ? activeDetailsRide.assignedDriver.name : activeDetailsRide.assignedDriver}</td>
                      </tr>
                      {typeof activeDetailsRide.assignedDriver === 'object' && activeDetailsRide.assignedDriver.phone && (
                        <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Driver Phone:</td>
                          <td style={{ padding: '0.45rem 0' }}>{activeDetailsRide.assignedDriver.phone}</td>
                        </tr>
                      )}
                      {(activeDetailsRide.status === 'pickedup' || activeDetailsRide.status === 'completed') && (
                        <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '0.45rem 0', fontWeight: 'bold', color: '#111827' }}>Picked Up Time:</td>
                          <td style={{ padding: '0.45rem 0' }}>{fmt(activeDetailsRide.updatedAt)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Muted Footer text */}
              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1rem', marginTop: '0.5rem', textAlign: 'center', fontSize: '0.8rem', color: '#9ca3af', fontStyle: 'italic' }}>
                Thank you for riding with calRide. Have a safe journey!
              </div>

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
