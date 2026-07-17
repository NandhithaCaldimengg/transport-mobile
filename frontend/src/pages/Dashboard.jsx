import React, { useState, useEffect } from 'react';
import {
  BarChart3, Car, Users, CreditCard, Calendar,
  MapPin, User, Clock, ArrowUpRight, Activity, Shield
} from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [vehicleFilter, setVehicleFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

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
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: '500' }}>Aggregating calRide intelligence...</p>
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

    let matchesDate = true;
    if (dateFilter) {
      const bDate = new Date(b.date).toDateString();
      const fDate = new Date(dateFilter).toDateString();
      matchesDate = bDate === fDate;
    }

    const matchesMinPrice = !minPrice || b.price >= Number(minPrice);
    const matchesMaxPrice = !maxPrice || b.price <= Number(maxPrice);

    return matchesSearch && matchesStatus && matchesVehicle && matchesPayment && matchesDate && matchesMinPrice && matchesMaxPrice;
  });

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setVehicleFilter('all');
    setPaymentFilter('all');
    setDateFilter('');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div>
        <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-dark)', margin: '0 0 0.25rem 0' }}>calRide Analytics</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: 0 }}>Real-time overview of bookings, vehicles, drivers, and vendor operations.</p>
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
          <h4 style={{ fontSize: '0.95rem', fontWeight: '800', margin: 0, color: 'var(--text-dark)' }}>
            Filter Options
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem'
        }}>
          {/* Text Search */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Search Bookings</label>
            <input 
              type="text" 
              placeholder="Name, ID, pickup, drop..." 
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
              <option value="canceled">Canceled (Alternative)</option>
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

          {/* Fare Range Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)' }}>Fare Range ($)</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input 
                type="number" 
                placeholder="Min" 
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.5rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  background: '#ffffff'
                }}
              />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>to</span>
              <input 
                type="number" 
                placeholder="Max" 
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.5rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.85rem',
                  outline: 'none',
                  background: '#ffffff'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* All Bookings Table */}
      <div style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '20px',
        padding: '2rem',
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
      }}>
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
                <th style={{ padding: '0.75rem 1rem' }}>Seat(s)</th>
                <th style={{ padding: '0.75rem 1rem' }}>Passengers</th>
                <th style={{ padding: '0.75rem 1rem' }}>Payment</th>
                <th style={{ padding: '0.75rem 1rem' }}>Fare</th>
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
                    <td style={{ padding: '1rem', fontWeight: '600' }}>{b.passengerName || 'Employee'}</td>
                    <td style={{ padding: '1rem', fontWeight: '700', fontFamily: 'monospace' }}>{b.bookingId}</td>
                    <td style={{ padding: '1rem' }}>{b.pickup}</td>
                    <td style={{ padding: '1rem' }}>{b.destination}</td>
                    <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{new Date(b.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td style={{ padding: '1rem' }}>{b.vehicleType}</td>
                    <td style={{ padding: '1rem', fontWeight: '600', color: '#10b981' }}>{b.selectedSeat || 'N/A'}</td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>{b.passengers || 1}</td>
                    <td style={{ padding: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.paymentMethod || 'Salary Deduction'}</td>
                    <td style={{ padding: '1rem', fontWeight: '700' }}>${b.price}</td>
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
      </div>

    </div>
  );
};

export default Dashboard;
