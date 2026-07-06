import React, { useState } from 'react';
import { Search, Calendar, ChevronDown, MessageSquare } from 'lucide-react';

const Bookings = () => {
  const [activeTab, setActiveTab] = useState('upcoming');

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
          <input type="text" placeholder="Search bookings by pickup, destination, passengers..." />
          <button className="search-btn">Search</button>
        </div>
        <div className="search-input-group">
          <Calendar size={16} color="#6c757d" />
          <input type="text" placeholder="Search by date range" />
          <button className="search-btn">Search</button>
        </div>
      </div>

      <div className="section-header">
        <div className="section-title">
          <h2>Bookings</h2>
          <span className="badge">0</span>
        </div>
        <div className="sort-controls">
          <div className="sort-select">
            Show: <span>20 per page</span> <ChevronDown size={14} />
          </div>
          <div className="sort-select">
            Sort by: <span>Upcoming first</span> <ChevronDown size={14} />
          </div>
        </div>
      </div>

      <div className="empty-state">
        <h2>No bookings found</h2>
        <p>Please check your filters or try again later.</p>
        <span className="sub-text">If you can't see your reservations, please let us know. - Report a bug</span>
      </div>

      <div className="chat-widget">
        <MessageSquare size={24} />
      </div>
    </div>
  );
};

export default Bookings;
