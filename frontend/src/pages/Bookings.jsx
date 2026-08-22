import React, { useState, useEffect } from 'react';
import { Search, Calendar, MapPin, Map, X } from 'lucide-react';

const Bookings = () => {
  const API_BASE = window.API_BASE_URL || 'https://ems-transport.onrender.com';
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMapBooking, setSelectedMapBooking] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateQuery, setDateQuery] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [sortBy, setSortBy] = useState('upcoming');

  const [userRole] = useState(() => sessionStorage.getItem('calRideUserRole') || 'passenger');
  const [userId] = useState(() => sessionStorage.getItem('calRideVendorId') || sessionStorage.getItem('calRideDriverId') || sessionStorage.getItem('calRideUser') || '');
  const [vendors, setVendors] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Executive: Forward modal
  const [forwardingBooking, setForwardingBooking] = useState(null);
  const [selectedVendorId, setSelectedVendorId] = useState('');

  // Executive: Reject modal with reason
  const [rejectingBooking, setRejectingBooking] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Vendor: Assign driver modal
  const [assigningBooking, setAssigningBooking] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');

  // Driver: Reject with reason modal
  const [driverRejectingBooking, setDriverRejectingBooking] = useState(null);
  const [driverRejectionReason, setDriverRejectionReason] = useState('');

  const fetchBookings = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/bookings`);
      if (response.ok) {
        const data = await response.json();
        setBookings(data);
      }
    } catch (error) {
      console.error('Failed to fetch bookings', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorsAndDrivers = async () => {
    try {
      const resV = await fetch(`${API_BASE}/api/vendors`);
      if (resV.ok) {
        const dataV = await resV.json();
        setVendors(dataV);
      }
      const resD = await fetch(`${API_BASE}/api/drivers`);
      if (resD.ok) {
        const dataD = await resD.json();
        setDrivers(dataD);
        if (dataD.length > 0) setSelectedDriverId(dataD[0]._id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBookings();
    fetchVendorsAndDrivers();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      const response = await fetch(`${API_BASE}/api/bookings/${id}/cancel`, {
        method: 'PUT'
      });
      if (response.ok) {
        fetchBookings();
      } else {
        alert('Failed to cancel booking');
      }
    } catch (error) {
      console.error('Failed to cancel', error);
      alert('Error connecting to server');
    }
  };

  // ---- EXECUTIVE ACTIONS ----
  const handleExecutiveAccept = (booking) => {
    setForwardingBooking(booking);
    // Pre-select matching vendor by serviceType
    const vehicleTypeLower = (booking.vehicleType || '').toLowerCase();
    const matchingVendors = vendors.filter(v => {
      if (!v.serviceType) return false;
      const types = v.serviceType.toLowerCase().split(',').map(s => s.trim());
      return types.some(t => t === vehicleTypeLower || vehicleTypeLower.includes(t) || t.includes(vehicleTypeLower));
    });
    if (matchingVendors.length > 0) {
      setSelectedVendorId(matchingVendors[0]._id);
    } else if (vendors.length > 0) {
      setSelectedVendorId(vendors[0]._id);
    } else {
      setSelectedVendorId('');
    }
  };

  const handleExecutiveRejectOpen = (booking) => {
    setRejectingBooking(booking);
    setRejectionReason('');
  };

  const handleExecutiveRejectSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${rejectingBooking._id}/executive-respond`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rejected', reason: rejectionReason })
      });
      if (res.ok) {
        setRejectingBooking(null);
        setRejectionReason('');
        fetchBookings();
      } else {
        alert('Failed to reject booking.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleForwardToVendorSubmit = async (e) => {
    e.preventDefault();
    if (!selectedVendorId) {
      alert('Please select a vendor to forward this booking.');
      return;
    }
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${forwardingBooking._id}/executive-respond`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accepted', vendorId: selectedVendorId })
      });
      if (res.ok) {
        setForwardingBooking(null);
        fetchBookings();
      } else {
        alert('Failed to forward booking.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  // ---- VENDOR ACTIONS ----
  const handleVendorAssignDriver = (booking) => {
    setAssigningBooking(booking);
    // Pre-select first available driver belonging to this vendor
    const vendorDrivers = drivers.filter(d => {
      const dVendorId = typeof d.vendorId === 'object' ? d.vendorId?._id : d.vendorId;
      return dVendorId === userId || dVendorId?.toString() === userId;
    });
    if (vendorDrivers.length > 0) {
      setSelectedDriverId(vendorDrivers[0]._id);
    } else if (drivers.length > 0) {
      setSelectedDriverId(drivers[0]._id);
    }
  };

  const handleAssignDriverSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDriverId) return;
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${assigningBooking._id}/vendor-assign-driver`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driverId: selectedDriverId })
      });
      if (res.ok) {
        setAssigningBooking(null);
        fetchBookings();
      } else {
        alert('Failed to assign driver.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  // ---- DRIVER ACTIONS ----
  const handleDriverAccept = async (bookingId, notificationId) => {
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${bookingId}/respond-assignment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: 'accepted', notificationId })
      });
      if (res.ok) {
        fetchBookings();
      } else {
        alert('Failed to accept assignment.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDriverRejectOpen = (booking) => {
    setDriverRejectingBooking(booking);
    setDriverRejectionReason('');
  };

  const handleDriverRejectSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${driverRejectingBooking._id}/respond-assignment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: 'rejected', reason: driverRejectionReason })
      });
      if (res.ok) {
        setDriverRejectingBooking(null);
        setDriverRejectionReason('');
        fetchBookings();
      } else {
        alert('Failed to reject assignment.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDriverUpdateStatus = async (bookingId, newStatus) => {
    try {
      setActionLoading(true);
      const res = await fetch(`${API_BASE}/api/bookings/${bookingId}/driver-update-status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchBookings();
      } else {
        alert('Failed to update status.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  // ---- FILTERING ----
  const isExecutive = ['superadmin', 'organization owner', 'owner', 'admin', 'companyadmin', 'transport_executive', 'transport executive'].includes(userRole.toLowerCase());

  let filteredBookings = [...bookings];

  // Filter by tab status
  if (userRole === 'vendor') {
    filteredBookings = bookings.filter(b => {
      const bVendorId = typeof b.assignedVendor === 'object' ? b.assignedVendor?._id : b.assignedVendor;
      return bVendorId === userId || bVendorId?.toString() === userId;
    });
  } else if (userRole === 'driver') {
    filteredBookings = bookings.filter(b => {
      const bDriverId = typeof b.assignedDriver === 'object' ? b.assignedDriver?._id : b.assignedDriver;
      return bDriverId === userId || bDriverId?.toString() === userId;
    });
  }

  // Tab filter (skip tab filter for driver so they can see all assigned statuses)
  if (userRole !== 'driver') {
    filteredBookings = filteredBookings.filter(b => b.status === activeTab);
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filteredBookings = filteredBookings.filter(b =>
      b.pickup?.toLowerCase().includes(q) ||
      b.destination?.toLowerCase().includes(q) ||
      b.passengers?.toString().includes(q)
    );
  }

  if (dateQuery) {
    filteredBookings = filteredBookings.filter(b =>
      new Date(b.date).toLocaleDateString().includes(dateQuery) ||
      new Date(b.date).toLocaleString().includes(dateQuery)
    );
  }

  filteredBookings.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return sortBy === 'upcoming' ? dateA - dateB : dateB - dateA;
  });

  const totalBookingsCount = filteredBookings.length;
  filteredBookings = filteredBookings.slice(0, itemsPerPage);

  // Helper: get vendor name
  const getVendorName = (assignedVendor) => {
    if (!assignedVendor) return null;
    if (typeof assignedVendor === 'object') return assignedVendor.name;
    const found = vendors.find(v => v._id === assignedVendor);
    return found ? found.name : null;
  };

  // Helper: get driver name
  const getDriverName = (assignedDriver) => {
    if (!assignedDriver) return null;
    if (typeof assignedDriver === 'object') return assignedDriver.name;
    const found = drivers.find(d => d._id === assignedDriver);
    return found ? found.name : null;
  };

  // Vendors matching a specific vehicleType
  const getMatchingVendors = (vehicleType) => {
    if (!vehicleType) return vendors;
    const lower = vehicleType.toLowerCase();
    return vendors.filter(v => {
      if (!v.serviceType) return false;
      const types = v.serviceType.toLowerCase().split(',').map(s => s.trim());
      return types.some(t => t === lower || lower.includes(t) || t.includes(lower));
    });
  };

  // Drivers belonging to logged-in vendor (for vendor role)
  const getVendorDrivers = () => {
    return drivers.filter(d => {
      const dVendorId = typeof d.vendorId === 'object' ? d.vendorId?._id : d.vendorId;
      return dVendorId === userId || dVendorId?.toString() === userId;
    });
  };

  return (
    <div className="page-container">
      <div className="sub-tabs">
        <div
          className={`sub-tab ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          <Calendar size={16} /> Upcoming
        </div>
        <div
          className={`sub-tab ${activeTab === 'pickedup' ? 'active' : ''}`}
          onClick={() => setActiveTab('pickedup')}
        >
          Picked Up
        </div>
        <div
          className={`sub-tab ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => setActiveTab('completed')}
        >
          Completed
        </div>
        <div
          className={`sub-tab ${activeTab === 'canceled' ? 'active' : ''}`}
          onClick={() => setActiveTab('canceled')}
        >
          Canceled
        </div>
      </div>

      <div className="search-container">
        <div className="search-input-group">
          <Search size={16} color="#6c757d" />
          <input
            type="text"
            placeholder="Search bookings by pickup, destination..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="search-input-group">
          <Calendar size={16} color="#6c757d" />
          <input
            type="text"
            placeholder="Search by date (e.g. MM/DD/YYYY)"
            value={dateQuery}
            onChange={(e) => setDateQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="section-header">
        <div className="section-title">
          <h2>Bookings</h2>
          <span className="badge">{totalBookingsCount}</span>
        </div>
        <div className="sort-controls">
          <div className="sort-select" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Show:
            <select value={itemsPerPage} onChange={(e) => setItemsPerPage(Number(e.target.value))} style={{ border: 'none', background: 'transparent', fontWeight: 'bold', outline: 'none', cursor: 'pointer' }}>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
          <div className="sort-select" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Sort by:
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ border: 'none', background: 'transparent', fontWeight: 'bold', outline: 'none', cursor: 'pointer' }}>
              <option value="upcoming">Upcoming first</option>
              <option value="recent">Recent first</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <p>Loading bookings...</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="empty-state">
          <h2>No bookings found</h2>
          <p>Please check your filters or try again later.</p>
          <span className="sub-text">If you can't see your reservations, please let us know. - Report a bug</span>
        </div>
      ) : (
        <div className="bookings-list">
          {filteredBookings.map(booking => {
            const vName = getVendorName(booking.assignedVendor);
            const dName = getDriverName(booking.assignedDriver);
            const assignedDriverId = typeof booking.assignedDriver === 'object' ? booking.assignedDriver?._id : booking.assignedDriver;

            return (
              <div className="card" key={booking._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <MapPin size={16} /> {booking.pickup} <span style={{ color: '#aaa' }}>→</span> {booking.destination}
                  </h3>
                  <button
                    onClick={() => setSelectedMapBooking(booking)}
                    style={{ background: 'none', border: 'none', color: '#10b981', fontSize: '0.85rem', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.75rem', fontWeight: 500 }}
                  >
                    <Map size={14} /> Show location in map
                  </button>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                    <Calendar size={14} style={{ marginRight: '0.25rem', verticalAlign: 'middle' }} />
                    {new Date(booking.date).toLocaleString()} • {booking.passengers} Passenger(s) • <strong>{booking.vehicleType || 'Standard Cab'}</strong>
                    <br />
                    <span style={{ display: 'inline-block', marginTop: '0.5rem', background: 'var(--bg-light)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem' }}>
                      Payment: {booking.paymentMethod || 'Cash to Driver'}
                    </span>
                    {booking.selectedSeat && (
                      <span style={{ display: 'inline-block', marginLeft: '0.5rem', marginTop: '0.5rem', background: '#d1fae5', color: '#065f46', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        Seat: {booking.selectedSeat}
                      </span>
                    )}
                    {vName && (
                      <span style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.82rem', color: '#4b5563' }}>
                        🏢 Vendor Partner: <strong>{vName}</strong>
                      </span>
                    )}
                    {dName && (
                      <span style={{ display: 'block', marginTop: '0.2rem', fontSize: '0.82rem', color: '#4b5563' }}>
                        🚕 Assigned Driver: <strong>{dName}</strong>
                      </span>
                    )}
                    {booking.executiveResponse === 'rejected' && booking.executiveRejectionReason && (
                      <span style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.82rem', color: '#dc2626', background: '#fee2e2', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                        ❌ Rejection Reason: {booking.executiveRejectionReason}
                      </span>
                    )}
                    {booking.driverAcceptance === 'rejected' && booking.driverRejectionReason && (
                      <span style={{ display: 'block', marginTop: '0.4rem', fontSize: '0.82rem', color: '#dc2626', background: '#fee2e2', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                        🚫 Driver Declined: {booking.driverRejectionReason}
                      </span>
                    )}
                    {/* Driver acceptance status */}
                    {assignedDriverId && booking.driverAcceptance === 'pending' && (
                      <span style={{ display: 'inline-block', marginTop: '0.4rem', background: '#fef3c7', color: '#92400e', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        ⏳ Awaiting Driver Acceptance
                      </span>
                    )}
                    {assignedDriverId && booking.driverAcceptance === 'accepted' && booking.status !== 'completed' && booking.status !== 'pickedup' && (
                      <span style={{ display: 'inline-block', marginTop: '0.4rem', background: '#d1fae5', color: '#065f46', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        ✅ Driver Confirmed
                      </span>
                    )}
                  </p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.5rem' }}>${booking.price || 0}</div>

                  {/* STATUS BADGE */}
                  <div style={{ marginBottom: '0.5rem' }}>
                    {booking.status === 'upcoming' && booking.executiveResponse === 'pending' && !isExecutive && (
                      <span style={{ padding: '0.25rem 0.75rem', background: '#fef3c7', color: '#92400e', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        Pending Approval
                      </span>
                    )}
                    {booking.status === 'upcoming' && booking.executiveResponse === 'accepted' && !assignedDriverId && userRole !== 'vendor' && !isExecutive && (
                      <span style={{ padding: '0.25rem 0.75rem', background: '#dbeafe', color: '#1e40af', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        Waiting for Driver
                      </span>
                    )}
                  </div>

                  {/* WORKFLOW CONTROLS BASED ON USER ROLE */}

                  {/* 1. Employee/Passenger can cancel */}
                  {userRole === 'passenger' && booking.status === 'upcoming' && (
                    <button
                      onClick={() => handleCancel(booking._id)}
                      style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'block', marginBottom: '0.5rem' }}
                    >
                      Cancel
                    </button>
                  )}

                  {/* 2. Transport Executive can Accept & Forward OR Reject */}
                  {isExecutive && booking.status === 'upcoming' && booking.executiveResponse === 'pending' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleExecutiveAccept(booking)}
                        style={{ background: '#10b981', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        ✓ Accept & Forward
                      </button>
                      <button
                        onClick={() => handleExecutiveRejectOpen(booking)}
                        style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        ✗ Reject
                      </button>
                    </div>
                  )}

                  {/* Executive can also cancel bookings they've already forwarded */}
                  {isExecutive && booking.status === 'upcoming' && booking.executiveResponse === 'accepted' && (
                    <div>
                      <span style={{ padding: '0.25rem 0.75rem', background: '#d1fae5', color: '#065f46', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', display: 'block', marginBottom: '0.5rem' }}>
                        ✅ Forwarded to Vendor
                      </span>
                      <button
                        onClick={() => handleCancel(booking._id)}
                        style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.4rem 0.75rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem' }}
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}

                  {/* 3. Vendor assigns Driver - only for bookings assigned to this vendor */}
                  {userRole === 'vendor' && booking.status === 'upcoming' && booking.executiveResponse === 'accepted' && !assignedDriverId && (
                    <button
                      onClick={() => handleVendorAssignDriver(booking)}
                      style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Assign Driver
                    </button>
                  )}

                  {/* Vendor can also cancel */}
                  {userRole === 'vendor' && booking.status === 'upcoming' && (
                    <button
                      onClick={() => handleCancel(booking._id)}
                      style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.4rem 0.75rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', marginTop: '0.5rem' }}
                    >
                      Cancel
                    </button>
                  )}

                  {/* 4. Driver accepts/rejects when driverAcceptance is pending */}
                  {userRole === 'driver' && booking.driverAcceptance === 'pending' && assignedDriverId && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleDriverAccept(booking._id)}
                        disabled={actionLoading}
                        style={{ background: '#10b981', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        ✓ Accept Trip
                      </button>
                      <button
                        onClick={() => handleDriverRejectOpen(booking)}
                        disabled={actionLoading}
                        style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        ✗ Decline Trip
                      </button>
                    </div>
                  )}

                  {/* 5. Driver starts ride after accepting */}
                  {userRole === 'driver' && booking.status === 'upcoming' && booking.driverAcceptance === 'accepted' && (
                    <button
                      onClick={() => handleDriverUpdateStatus(booking._id, 'pickedup')}
                      disabled={actionLoading}
                      style={{ background: '#10b981', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      🚗 Start Ride (Pickup)
                    </button>
                  )}

                  {/* 6. Driver completes ride */}
                  {userRole === 'driver' && booking.status === 'pickedup' && (
                    <button
                      onClick={() => handleDriverUpdateStatus(booking._id, 'completed')}
                      disabled={actionLoading}
                      style={{ background: '#fbbf24', color: '#111', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      ✅ Complete Ride (Drop)
                    </button>
                  )}

                  {booking.status === 'completed' && (
                    <span style={{ padding: '0.5rem 1rem', background: '#d1fae5', color: '#065f46', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                      Completed
                    </span>
                  )}
                  {booking.status === 'canceled' && (
                    <span style={{ padding: '0.5rem 1rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                      Canceled
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EXECUTIVE: FORWARD TO VENDOR MODAL */}
      {forwardingBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '2rem' }}>
          <form onSubmit={handleForwardToVendorSubmit} style={{ background: 'white', borderRadius: '12px', width: '100%', maxWidth: '420px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Forward Booking to Vendor</h3>
              <button type="button" onClick={() => setForwardingBooking(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ background: '#f9fafb', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              <strong>Booking:</strong> {forwardingBooking.bookingId}<br />
              <strong>Vehicle:</strong> {forwardingBooking.vehicleType}<br />
              <strong>Route:</strong> {forwardingBooking.pickup} → {forwardingBooking.destination}
            </div>
            <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: 0 }}>
              Select the vendor partner who provides <strong>{forwardingBooking.vehicleType}</strong> service:
            </p>
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              required
              style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none', fontSize: '0.9rem' }}
            >
              {getMatchingVendors(forwardingBooking.vehicleType).length > 0 ? (
                getMatchingVendors(forwardingBooking.vehicleType).map(v => (
                  <option key={v._id} value={v._id}>{v.name} ({v.serviceType})</option>
                ))
              ) : (
                vendors.map(v => (
                  <option key={v._id} value={v._id}>{v.name} ({v.serviceType})</option>
                ))
              )}
            </select>
            {getMatchingVendors(forwardingBooking.vehicleType).length === 0 && vendors.length > 0 && (
              <p style={{ fontSize: '0.8rem', color: '#f59e0b', margin: 0 }}>
                ⚠️ No vendors found for "{forwardingBooking.vehicleType}". Showing all vendors.
              </p>
            )}
            {vendors.length === 0 && (
              <p style={{ fontSize: '0.85rem', color: '#dc2626', margin: 0 }}>
                ❌ No vendors registered. Please add vendor partners first.
              </p>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="button" onClick={() => setForwardingBooking(null)} style={{ background: '#f3f4f6', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={actionLoading || vendors.length === 0} style={{ background: '#10b981', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                {actionLoading ? 'Forwarding...' : 'Forward Trip'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EXECUTIVE: REJECT WITH REASON MODAL */}
      {rejectingBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '2rem' }}>
          <form onSubmit={handleExecutiveRejectSubmit} style={{ background: 'white', borderRadius: '12px', width: '100%', maxWidth: '420px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, color: '#dc2626' }}>Reject Booking</h3>
              <button type="button" onClick={() => setRejectingBooking(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              <strong>Booking:</strong> {rejectingBooking.bookingId}<br />
              <strong>Route:</strong> {rejectingBooking.pickup} → {rejectingBooking.destination}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.5rem' }}>Reason for Rejection <span style={{ color: '#dc2626' }}>*</span></label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                required
                placeholder="Please provide a reason for rejecting this booking request..."
                rows={4}
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '8px', outline: 'none', fontSize: '0.9rem', resize: 'vertical', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setRejectingBooking(null)} style={{ background: '#f3f4f6', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={actionLoading || !rejectionReason.trim()} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VENDOR: ASSIGN DRIVER MODAL */}
      {assigningBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '2rem' }}>
          <form onSubmit={handleAssignDriverSubmit} style={{ background: 'white', borderRadius: '12px', width: '100%', maxWidth: '420px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Assign Driver Partner</h3>
              <button type="button" onClick={() => setAssigningBooking(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ background: '#f9fafb', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              <strong>Booking:</strong> {assigningBooking.bookingId}<br />
              <strong>Route:</strong> {assigningBooking.pickup} → {assigningBooking.destination}
            </div>
            <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: 0 }}>Select an available driver to assign for this trip:</p>
            <select
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
              required
              style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none', fontSize: '0.9rem' }}
            >
              {(userRole === 'vendor' ? getVendorDrivers() : drivers).map(d => (
                <option key={d._id} value={d._id}>{d.name} ({d.phone})</option>
              ))}
            </select>
            {userRole === 'vendor' && getVendorDrivers().length === 0 && (
              <p style={{ fontSize: '0.8rem', color: '#f59e0b', margin: 0 }}>⚠️ No drivers registered under your account. Please add drivers first.</p>
            )}
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setAssigningBooking(null)} style={{ background: '#f3f4f6', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={actionLoading || (userRole === 'vendor' && getVendorDrivers().length === 0)} style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                {actionLoading ? 'Assigning...' : 'Assign Personnel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DRIVER: REJECT WITH REASON MODAL */}
      {driverRejectingBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '2rem' }}>
          <form onSubmit={handleDriverRejectSubmit} style={{ background: 'white', borderRadius: '12px', width: '100%', maxWidth: '420px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, color: '#dc2626' }}>Decline Trip Assignment</h3>
              <button type="button" onClick={() => setDriverRejectingBooking(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              <strong>Trip:</strong> {driverRejectingBooking.bookingId}<br />
              <strong>Route:</strong> {driverRejectingBooking.pickup} → {driverRejectingBooking.destination}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: '600', marginBottom: '0.5rem' }}>Reason for Declining <span style={{ color: '#dc2626' }}>*</span></label>
              <textarea
                value={driverRejectionReason}
                onChange={(e) => setDriverRejectionReason(e.target.value)}
                required
                placeholder="Please provide a reason for declining this trip..."
                rows={4}
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '8px', outline: 'none', fontSize: '0.9rem', resize: 'vertical', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setDriverRejectingBooking(null)} style={{ background: '#f3f4f6', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" disabled={actionLoading || !driverRejectionReason.trim()} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                {actionLoading ? 'Declining...' : 'Confirm Decline'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MAP MODAL */}
      {selectedMapBooking && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '2rem' }}>
          <div style={{ background: 'white', borderRadius: '12px', width: '100%', maxWidth: '800px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Map size={20} /> Route Map</h3>
              <button onClick={() => setSelectedMapBooking(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={24} /></button>
            </div>
            <div style={{ padding: '1rem', background: 'var(--bg-light)', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>From</strong>
                {selectedMapBooking.pickup}
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>To</strong>
                {selectedMapBooking.destination}
              </div>
            </div>
            <div style={{ width: '100%', height: '400px', background: '#e5e7eb' }}>
              <iframe
                width="100%"
                height="100%"
                frameBorder="0"
                style={{ border: 0 }}
                src={`https://maps.google.com/maps?saddr=${encodeURIComponent(selectedMapBooking.pickup)}&daddr=${encodeURIComponent(selectedMapBooking.destination)}&output=embed`}
                allowFullScreen
              ></iframe>
            </div>
            <div style={{ padding: '1.5rem', display: 'flex', gap: '2rem', borderTop: '1px solid var(--border-color)' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Distance</strong>
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>~{(selectedMapBooking.pickup.length + selectedMapBooking.destination.length) % 15 + 5} km</span>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Time</strong>
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>~{((selectedMapBooking.pickup.length + selectedMapBooking.destination.length) % 15 + 5) * 3} mins</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookings;
