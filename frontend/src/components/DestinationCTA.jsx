import React, { useState } from 'react';
import { Sparkles, Check, ArrowRight, X } from 'lucide-react';
import BookingWidget from './BookingWidget';

const DestinationCTA = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  return (
    <>
      <div className="destination-cta">
        <div className="badge-tag">
          <Sparkles size={14} color="#ffc107" /> BOOK YOUR RIDE
        </div>
        <div className="cta-content">
          <div className="cta-text">
            <h2>What's your next destination?</h2>
            <p>Premium rides, fixed prices and instant confirmation in under a minute.</p>
            <div className="features">
              <span><Check size={16} /> Instant confirmation</span>
              <span><Check size={16} /> Free cancellation</span>
              <span><Check size={16} /> Door-to-door service</span>
            </div>
          </div>
          <button className="btn-book" onClick={() => setIsModalOpen(true)}>
            Book a new transfer <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setIsModalOpen(false)}>
              <X size={24} />
            </button>
            <BookingWidget onClose={() => setIsModalOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};

export default DestinationCTA;
