import React, { useState, useEffect } from 'react';
import {
  BarChart3, Car, Users, CreditCard, Calendar,
  MapPin, User, Clock, ArrowUpRight, Activity, Shield, Download, SlidersHorizontal
} from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering states
  const [viewTab, setViewTab] = useState('bookings'); // 'bookings', 'vendors', 'drivers', 'assigned_drivers'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [vehicleFilter, setVehicleFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const getRolePrice = (basePrice, roleName) => {
    const priceNum = Number(basePrice) || 0;
    const transportSettings = stats?.transportDeductions;
    if (!roleName || !transportSettings || !transportSettings.roles) return priceNum;
    const roleRule = transportSettings.roles.find(r => r.name.toLowerCase() === roleName.toLowerCase() && r.enabled);
    if (!roleRule) return priceNum;
    if (roleRule.type === 'amount' || roleRule.type === 'flat') {
      return Number(roleRule.value);
    } else if (roleRule.type === 'percent' || roleRule.type === 'percentage') {
      return Math.round((Number(roleRule.value) / 100) * priceNum);
    }
    return priceNum;
  };

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/dashboard/stats`);
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error loading dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '1rem' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #f3f4f6', borderTopColor: '#fbbf24', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: '500' }}>Loading dashboard...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', background: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--border-color)' }}>
        <p style={{ color: '#ef4444', fontWeight: '600', marginBottom: '1rem' }}>{error || 'Could not load stats'}</p>
        <button onClick={fetchStats} style={{ padding: '0.6rem 1.5rem', background: '#fbbf24', color: '#111', border: 'none', borderRadius: '50px', fontWeight: '700', cursor: 'pointer' }}>Try Again</button>
      </div>
    );
  }

  const { allBookings } = stats;

  // Derive unique options dynamically
  const uniqueVehicles = Array.from(new Set(allBookings.map(b => b.vehicleType).filter(Boolean)));
  const uniquePayments = Array.from(new Set(allBookings.map(b => b.paymentMethod).filter(Boolean)));
  const uniqueRoles = Array.from(new Set(allBookings.map(b => b.passengerRole).filter(Boolean)));

  // Client-side filtering logic
  const filteredBookings = allBookings.filter(b => {
    const query = search.toLowerCase();
    const matchesSearch = !query || 
      (b.passengerName || '').toLowerCase().includes(query) ||
      (b.bookingId || '').toLowerCase().includes(query) ||
      (b.pickup || '').toLowerCase().includes(query) ||
      (b.destination || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const matchesVehicle = vehicleFilter === 'all' || b.vehicleType === vehicleFilter;
    const matchesPayment = paymentFilter === 'all' || b.paymentMethod === paymentFilter;
    const matchesRole = roleFilter === 'all' || (b.passengerRole || 'employee') === roleFilter;

    let matchesDate = true;
    if (dateFilter) {
      const bDate = new Date(b.date).toDateString();
      const fDate = new Date(dateFilter).toDateString();
      matchesDate = bDate === fDate;
    }

    const calculatedPrice = getRolePrice(b.price, b.passengerRole);
    const matchesMinPrice = !minPrice || calculatedPrice >= Number(minPrice);
    const matchesMaxPrice = !maxPrice || calculatedPrice <= Number(maxPrice);

    return matchesSearch && matchesStatus && matchesVehicle && matchesPayment && matchesRole && matchesDate && matchesMinPrice && matchesMaxPrice;
  });

  const filteredVendors = (stats.vendors?.list || []).filter(v => {
    const query = search.toLowerCase();
    return !query ||
      (v.name || '').toLowerCase().includes(query) ||
      (v.email || '').toLowerCase().includes(query) ||
      (v.phone || '').toLowerCase().includes(query) ||
      (v.address || '').toLowerCase().includes(query);
  });

  const filteredDrivers = (stats.drivers?.list || []).filter(d => {
    const query = search.toLowerCase();
    const matchesSearch = !query ||
      (d.name || '').toLowerCase().includes(query) ||
      (d.email || '').toLowerCase().includes(query) ||
      (d.phone || '').toLowerCase().includes(query) ||
      (d.licenseNumber || '').toLowerCase().includes(query);

    return matchesSearch;
  });

  const filteredAssignedDrivers = (stats.drivers?.list || []).filter(d => {
    const isAssigned = !!d.vehicleId;
    if (!isAssigned) return false;
    const query = search.toLowerCase();
    return !query ||
      (d.name || '').toLowerCase().includes(query) ||
      (d.email || '').toLowerCase().includes(query) ||
      (d.phone || '').toLowerCase().includes(query) ||
      (d.licenseNumber || '').toLowerCase().includes(query) ||
      (d.vehicleId?.name || '').toLowerCase().includes(query) ||
      (d.vehicleId?.plateNumber || '').toLowerCase().includes(query);
  });

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setVehicleFilter('all');
    setPaymentFilter('all');
    setRoleFilter('all');
    setDateFilter('');
    setMinPrice('');
    setMaxPrice('');
  };

  // CSV Exporter helper
  const handleDownload = () => {
    let dataToExport = [];
    let filename = '';
    let columns = [];

    if (viewTab === 'bookings') {
      dataToExport = filteredBookings;
      filename = 'bookings_report.csv';
      columns = [
        { label: 'Passenger Name', value: b => b.passengerName || 'Employee' },
        { label: 'Passenger Role', value: b => b.passengerRole || 'employee' },
        { label: 'Booking ID', value: 'bookingId' },
        { label: 'Pickup', value: 'pickup' },
        { label: 'Destination', value: 'destination' },
        { label: 'Date & Time', value: b => new Date(b.date).toLocaleString() },
        { label: 'Vehicle Type', value: 'vehicleType' },
        { label: 'Seat', value: b => b.selectedSeat || 'N/A' },
        { label: 'Passengers Count', value: b => b.passengers || 1 },
        { label: 'Payment Method', value: b => b.paymentMethod || 'Salary Deduction' },
        { label: 'Fare ($)', value: b => getRolePrice(b.price, b.passengerRole) },
        { label: 'Status', value: 'status' }
      ];
    } else if (viewTab === 'vendors') {
      dataToExport = filteredVendors;
      filename = 'vendors_report.csv';
      columns = [
        { label: 'Vendor Name', value: 'name' },
        { label: 'Email', value: 'email' },
        { label: 'Phone', value: 'phone' },
        { label: 'Address', value: 'address' }
      ];
    } else if (viewTab === 'drivers') {
      dataToExport = filteredDrivers;
      filename = 'drivers_report.csv';
      columns = [
        { label: 'Driver Name', value: 'name' },
        { label: 'Email', value: 'email' },
        { label: 'Phone', value: 'phone' },
        { label: 'License Number', value: 'licenseNumber' },
        { label: 'Assigned Vehicle', value: d => d.vehicleId?.name ? `${d.vehicleId.name} (${d.vehicleId.plateNumber || 'No plate'})` : 'Unassigned' },
        { label: 'Username', value: 'username' }
      ];
    } else if (viewTab === 'assigned_drivers') {
      dataToExport = filteredAssignedDrivers;
      filename = 'assigned_drivers_report.csv';
      columns = [
        { label: 'Driver Name', value: 'name' },
        { label: 'Phone', value: 'phone' },
        { label: 'License Number', value: 'licenseNumber' },
        { label: 'Vehicle Name', value: d => d.vehicleId?.name || '' },
        { label: 'Vehicle Plate', value: d => d.vehicleId?.plateNumber || '' }
      ];
    }

    // Generate CSV
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += columns.map(c => `"${c.label}"`).join(",") + "\n";

    dataToExport.forEach(item => {
      const row = columns.map(c => {
        let val = typeof c.value === 'function' ? c.value(item) : item[c.value];
        if (val === undefined || val === null) val = '';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      csvContent += row.join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTabStyle = (active) => ({
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    border: 'none',
    fontWeight: '700',
    fontSize: '0.88rem',
    cursor: 'pointer',
    background: active ? '#111827' : 'transparent',
    color: active ? '#ffffff' : '#4b5563',
    transition: 'all 0.25s',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    boxShadow: active ? '0 4px 12px rgba(0,0,0,0.1)' : 'none'
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-dark)', margin: '0 0 0.25rem 0' }}>Dashboard</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Overview of bookings, vehicles, drivers, and vendors.</p>
        </div>
        
        <button 
          onClick={handleDownload}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#10b981',
            color: 'white',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: '12px',
            fontWeight: '700',
            cursor: 'pointer',
            fontSize: '0.9rem',
            boxShadow: '0 4px 12px rgba(16,185,129,0.2)',
            transition: 'background 0.2s'
          }}
          onMouseOver={e => e.currentTarget.style.background = '#059669'}
          onMouseOut={e => e.currentTarget.style.background = '#10b981'}
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Tabs navigation */}
      <div style={{ display: 'flex', gap: '0.5rem', background: '#f3f4f6', padding: '0.4rem', borderRadius: '16px', alignSelf: 'flex-start', border: '1px solid #e5e7eb' }}>
        <button onClick={() => { setViewTab('bookings'); clearFilters(); }} style={getTabStyle(viewTab === 'bookings')}>Bookings</button>
        <button onClick={() => { setViewTab('vendors'); clearFilters(); }} style={getTabStyle(viewTab === 'vendors')}>Vendors List</button>
        <button onClick={() => { setViewTab('drivers'); clearFilters(); }} style={getTabStyle(viewTab === 'drivers')}>Drivers List</button>
        <button onClick={() => { setViewTab('assigned_drivers'); clearFilters(); }} style={getTabStyle(viewTab === 'assigned_drivers')}>Assigned Drivers</button>
      </div>

      {/* Filter Control Center */}
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '20px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px rgba(0,0,0,0.01)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: '800', margin: 0, color: 'var(--text-dark)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <SlidersHorizontal size={16} /> Filter & Customization
          </h4>
          <button 
            onClick={clearFilters}
            style={{
              background: 'none',
              border: 'none',
              color: '#3b82f6',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: 'pointer',
              padding: 0
            }}
          >
            Clear All Filters
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem'
        }}>
          {/* Text Search - universal to all tabs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Search Query</label>
            <input 
              type="text" 
              placeholder={
                viewTab === 'bookings' ? "Name, ID, pickup, destination..." :
                viewTab === 'vendors' ? "Name, email, phone, address..." :
                "Name, email, phone, license..."
              } 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '0.6rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '0.85rem',
                outline: 'none',
                background: '#ffffff'
              }}
            />
          </div>

          {/* Bookings-only Filters */}
          {viewTab === 'bookings' && (
            <>
              {/* Role Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Passenger Role</label>
                <select 
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff',
                    cursor: 'pointer',
                    textTransform: 'capitalize'
                  }}
                >
                  <option value="all">All Roles</option>
                  {uniqueRoles.map(r => (
                    <option key={r} value={r} style={{ textTransform: 'capitalize' }}>{r}</option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Status</label>
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="pickedup">Picked Up</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {/* Vehicle Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Vehicle Type</label>
                <select 
                  value={vehicleFilter}
                  onChange={(e) => setVehicleFilter(e.target.value)}
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">All Vehicle Types</option>
                  {uniqueVehicles.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              {/* Payment Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Payment Method</label>
                <select 
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">All Payment Methods</option>
                  {uniquePayments.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Date Filter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Date</label>
                <input 
                  type="date" 
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  style={{
                    padding: '0.55rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    background: '#ffffff',
                    cursor: 'pointer'
                  }}
                />
              </div>

            </>
          )}
        </div>
      </div>

      {/* Dynamic Data Table Container */}
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '20px',
        padding: '2rem',
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
      }}>
        
        {/* Bookings View */}
        {viewTab === 'bookings' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Clock size={18} color="#fbbf24" /> Complete Booking Transactions
              </h4>
              <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: '700', textTransform: 'uppercase', background: '#f3f4f6', padding: '0.2rem 0.6rem', borderRadius: '50px' }}>{filteredBookings.length} filtered / {allBookings.length} total</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: '800' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Person Name</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Booking ID</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Pickup</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Destination</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Date & Time</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Vehicle</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Assigned Driver</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Seat(s)</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Passengers</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Payment</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>No matching bookings found.</td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => (
                      <tr key={b._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                        <td style={{ padding: '1rem', fontWeight: '600' }}>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span>{b.passengerName || 'Employee'}</span>
                            <span style={{
                              fontSize: '0.68rem',
                              color: b.passengerRole === 'superadmin' ? '#7c3aed' : b.passengerRole === 'manager' ? '#2563eb' : '#4b5563',
                              background: b.passengerRole === 'superadmin' ? '#f5f3ff' : b.passengerRole === 'manager' ? '#eff6ff' : '#f3f4f6',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              fontWeight: '700',
                              width: 'fit-content',
                              marginTop: '0.2rem',
                              textTransform: 'capitalize'
                            }}>{b.passengerRole || 'employee'}</span>
                          </div>
                        </td>
                        <td style={{ padding: '1rem', fontWeight: '700', fontFamily: 'monospace' }}>{b.bookingId}</td>
                        <td style={{ padding: '1rem' }}>{b.pickup}</td>
                        <td style={{ padding: '1rem' }}>{b.destination}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{new Date(b.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</td>
                        <td style={{ padding: '1rem' }}>{b.vehicleType}</td>
                        <td style={{ padding: '1rem', fontWeight: '600' }}>
                          {b.assignedDriver ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ color: '#111827' }}>{b.assignedDriver?.name || 'Driver Assigned'}</span>
                              {b.driverAcceptance && (
                                <span style={{
                                  fontSize: '0.65rem',
                                  fontWeight: '700',
                                  color: b.driverAcceptance === 'accepted' ? '#10b981' : b.driverAcceptance === 'rejected' ? '#ef4444' : '#f59e0b',
                                  textTransform: 'uppercase'
                                }}>
                                  ● {b.driverAcceptance}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: '0.8rem' }}>Unassigned</span>
                          )}
                        </td>
                        <td style={{ padding: '1rem', fontWeight: '600', color: '#10b981' }}>{b.selectedSeat || 'N/A'}</td>
                        <td style={{ padding: '1rem', textAlign: 'center' }}>{b.passengers || 1}</td>
                        <td style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.paymentMethod || 'Salary Deduction'}</td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '20px',
                            fontSize: '0.72rem',
                            fontWeight: '800',
                            textTransform: 'uppercase',
                            background: b.status === 'completed' ? '#ecfdf5' : b.status === 'upcoming' ? '#eff6ff' : '#fef2f2',
                            color: b.status === 'completed' ? '#10b981' : b.status === 'upcoming' ? '#3b82f6' : '#ef4444',
                          }}>
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Vendors View */}
        {viewTab === 'vendors' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={18} color="#10b981" /> Registered Partners (Vendors)
              </h4>
              <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: '700', textTransform: 'uppercase', background: '#f3f4f6', padding: '0.2rem 0.6rem', borderRadius: '50px' }}>{filteredVendors.length} filtered / {stats.vendors?.list?.length || 0} total</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: '800' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Vendor Name</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Email Address</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Phone Number</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Business Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>No vendors found.</td>
                    </tr>
                  ) : (
                    filteredVendors.map((v) => (
                      <tr key={v._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                        <td style={{ padding: '1rem', fontWeight: '700' }}>{v.name}</td>
                        <td style={{ padding: '1rem' }}>{v.email}</td>
                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{v.phone}</td>
                        <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{v.address || 'No address specified'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Drivers View */}
        {viewTab === 'drivers' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={18} color="#3b82f6" /> Transport Personnel (All Drivers)
              </h4>
              <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: '700', textTransform: 'uppercase', background: '#f3f4f6', padding: '0.2rem 0.6rem', borderRadius: '50px' }}>{filteredDrivers.length} filtered / {stats.drivers?.list?.length || 0} total</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: '800' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Driver Name</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Email Address</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Phone</th>
                    <th style={{ padding: '0.75rem 1rem' }}>License Number</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Assigned Vehicle</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Portal Username</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDrivers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>No drivers found.</td>
                    </tr>
                  ) : (
                    filteredDrivers.map((d) => (
                      <tr key={d._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                        <td style={{ padding: '1rem', fontWeight: '700' }}>{d.name}</td>
                        <td style={{ padding: '1rem' }}>{d.email}</td>
                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{d.phone}</td>
                        <td style={{ padding: '1rem' }}>{d.licenseNumber}</td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            fontWeight: '600',
                            color: d.vehicleId ? '#065f46' : '#92400e',
                            background: d.vehicleId ? '#d1fae5' : '#fef3c7'
                          }}>
                            {d.vehicleId?.name ? `${d.vehicleId.name} (${d.vehicleId.plateNumber})` : 'Unassigned'}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', color: 'var(--text-muted)', fontWeight: '600' }}>{d.username}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Assigned Drivers View */}
        {viewTab === 'assigned_drivers' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '1.05rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Car size={18} color="#10b981" /> Active Assigned Drivers
              </h4>
              <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: '700', textTransform: 'uppercase', background: '#f3f4f6', padding: '0.2rem 0.6rem', borderRadius: '50px' }}>{filteredAssignedDrivers.length} active / {(stats.drivers?.list || []).filter(d => !!d.vehicleId).length} total assigned</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: '800' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Driver Name</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Phone Number</th>
                    <th style={{ padding: '0.75rem 1rem' }}>License Number</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Assigned Vehicle</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Vehicle License Plate</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignedDrivers.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>No active assigned drivers found.</td>
                    </tr>
                  ) : (
                    filteredAssignedDrivers.map((d) => (
                      <tr key={d._id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-dark)' }}>
                        <td style={{ padding: '1rem', fontWeight: '700' }}>{d.name}</td>
                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{d.phone}</td>
                        <td style={{ padding: '1rem' }}>{d.licenseNumber}</td>
                        <td style={{ padding: '1rem', fontWeight: '600' }}>{d.vehicleId?.name || ''}</td>
                        <td style={{ padding: '1rem', fontFamily: 'monospace', fontWeight: '700', color: '#374151' }}>{d.vehicleId?.plateNumber || 'N/A'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

      </div>

    </div>
  );
};

export default Dashboard;
