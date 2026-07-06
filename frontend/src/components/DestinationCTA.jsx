import React from 'react';
import { Sparkles, Check, ArrowRight } from 'lucide-react';

const DestinationCTA = () => {
  return (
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
        <button className="btn-book">
          Book a new transfer <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default DestinationCTA;
