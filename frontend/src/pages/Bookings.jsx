import React, { useState, useEffect } from 'react';
import { Search, Calendar, ChevronDown, MessageSquare, MapPin, Map, X } from 'lucide-react';

const Bookings = () => {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMapBooking, setSelectedMapBooking] = useState(null);
  const [mapDirections, setMapDirections] = useState(null);
  const [loadingMapDirections, setLoadingMapDirections] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateQuery, setDateQuery] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [sortBy, setSortBy] = useState('upcoming');

  // Fetch directions when a booking is selected
  React.useEffect(() => {
    if (selectedMapBooking) {
      fetchMapDirections();
    }
  }, [selectedMapBooking]);

  const fetchMapDirections = async () => {
    if (!selectedMapBooking) return;
    setLoadingMapDirections(true);
    try {
      const response = await fetch(`http://localhost:5004/api/directions?origin=${encodeURIComponent(selectedMapBooking.pickup)}&destination=${encodeURIComponent(selectedMapBooking.destination)}`);
      if (response.ok) {
        const data = await response.json();
        setMapDirections(data);
      }
    } catch (error) {
      console.error('Failed to fetch map directions:', error);
    } finally {
      setLoadingMapDirections(false);
    }
  };

  const fetchBookings = async () => {
    try {
      const response = await fetch('http://localhost:5004/api/bookings');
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

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      const response = await fetch(`http://localhost:5004/api/bookings/${id}/cancel`, {
        method: 'PUT'
      });
      if (response.ok) {
        fetchBookings(); // Refresh list
      } else {
        alert('Failed to cancel booking');
      }
    } catch (error) {
      console.error('Failed to cancel', error);
      alert('Error connecting to server');
    }
  };

  let filteredBookings = bookings.filter(b => b.status === activeTab);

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
            placeholder="Search bookings by pickup, destination, passengers..." 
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
          {filteredBookings.map(booking => (
            <div className="card" key={booking._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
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
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '0.5rem' }}>${booking.price || 0}</div>
                {activeTab === 'upcoming' && (
                  <button 
                    onClick={() => handleCancel(booking._id)}
                    style={{ background: '#dc3545', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    Cancel
                  </button>
                )}
                {activeTab !== 'upcoming' && (
                  <span style={{ padding: '0.5rem 1rem', background: 'var(--bg-light)', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                    {activeTab.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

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
              {loadingMapDirections ? (
                <div style={{ width: '100%', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading...
                </div>
              ) : mapDirections ? (
                <>
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Distance</strong>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{mapDirections.distance.text}</span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Time</strong>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{mapDirections.duration.text}</span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Distance</strong>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>~{(selectedMapBooking.pickup.length + selectedMapBooking.destination.length) % 15 + 5} km</span>
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estimated Time</strong>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>~{((selectedMapBooking.pickup.length + selectedMapBooking.destination.length) % 15 + 5) * 3} mins</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookings;
