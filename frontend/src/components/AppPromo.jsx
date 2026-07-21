import React from 'react';
import { ArrowRight, Car, Clock } from 'lucide-react';

const AppPromo = () => {
  const handleScrollToWidget = () => {
    const widget = document.querySelector('.booking-widget');
    if (widget) {
      widget.scrollIntoView({ behavior: 'smooth', block: 'center' });
      widget.style.outline = '4px solid #fbbf24';
      widget.style.boxShadow = '0 0 25px rgba(251,191,36,0.5)';
      setTimeout(() => {
        widget.style.outline = 'none';
        widget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.05)';
      }, 3000);
    }
  };

  return (
    <div style={{
      background: '#000000',
      borderRadius: '20px',
      padding: '2.5rem 3.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '2rem',
      marginBottom: '1.5rem',
      position: 'relative',
      overflow: 'hidden',
      minHeight: '240px',
    }}>
      
      {/* Background dotted route line */}
      <div style={{ position: 'absolute', bottom: '20%', left: 0, width: '100%', height: '2px', borderBottom: '2px dashed rgba(255,255,255,0.08)', zIndex: 0 }}></div>
      <div style={{ position: 'absolute', bottom: '20%', left: '46%', transform: 'translateY(50%)', zIndex: 0 }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="3"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3" fill="#fbbf24"/></svg>
      </div>

      {/* Left text */}
      <div style={{ zIndex: 1, maxWidth: '300px', flexShrink: 0 }}>
        <h2 style={{ fontSize: '2.4rem', fontWeight: '800', color: 'white', margin: '0 0 0.6rem 0', lineHeight: '1.1' }}>
          Take it <span style={{ color: '#fbbf24' }}>easy!</span>
        </h2>
        <p style={{ fontSize: '0.95rem', color: '#9ca3af', marginBottom: '1.5rem', lineHeight: '1.6' }}>
          Book, track and manage all your rides<br />effortlessly with onemile.
        </p>
        <button
          onClick={handleScrollToWidget}
          style={{
            background: '#fbbf24',
            color: '#111',
            border: 'none',
            padding: '0.85rem 2rem',
            borderRadius: '50px',
            fontSize: '1rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1.5rem',
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(251, 191, 36, 0.4)'
          }}
        >
          Book a Ride Now <ArrowRight size={18} />
        </button>
        {/* Feature badges */}
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Car size={16} color="#fbbf24" />
            </div>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Real-time<br/>Tracking</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Safe &<br/>Reliable</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '32px', height: '32px', background: '#1f2937', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={16} color="#fbbf24" />
            </div>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', lineHeight: '1.2' }}>Timely<br/>Arrivals</span>
          </div>
        </div>
      </div>

      {/* Right side container with overlapping QR Card and Phone Mockups */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', height: '240px', flex: '1', justifyContent: 'flex-end', marginRight: '-3.5rem' }}>
        {/* QR Card - absolute positioned to sit near/overlap the phones */}
        <div style={{
          position: 'absolute',
          left: '60px', // Shift it near/overlapping the phones
          top: '15px',
          background: '#111827',
          borderRadius: '16px',
          padding: '1.25rem',
          textAlign: 'center',
          flexShrink: 0,
          width: '175px',
          zIndex: 10,
          border: '1px solid #1f2937',
          boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
        }}>
          <p style={{ color: 'white', fontWeight: '700', fontSize: '0.85rem', margin: '0 0 0.2rem 0' }}>Scan to open</p>
          <p style={{ color: '#6b7280', fontSize: '0.68rem', margin: '0 0 0.85rem 0', lineHeight: '1.4' }}>Open on your mobile<br/>for the best experience</p>
          {/* QR with scanner line */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <div style={{ position: 'relative', border: '2px solid #fbbf24', borderRadius: '10px', padding: '0.4rem', background: '#000000', overflow: 'hidden' }}>
              <img src="/qr_code.png" alt="QR Code" style={{ width: '95px', height: '95px', display: 'block' }} />
              {/* Animated scanner line */}
              <div style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: '2px',
                background: 'linear-gradient(90deg, transparent 0%, #fbbf24 30%, #fbbf24 70%, transparent 100%)',
                boxShadow: '0 0 8px 2px rgba(251,191,36,0.6)',
                animation: 'scanner 2s linear infinite',
                top: 0,
              }} />
            </div>
          </div>
        </div>

        {/* Phone mockups */}
        <div style={{ 
          flexShrink: 0,
          background: '#000000',
          height: '240px',
          width: '520px',
          display: 'flex', 
          alignItems: 'flex-start',
          justifyContent: 'flex-start',
          overflow: 'hidden',
        }}>
          <img 
            src="/mockups.png?v=7" 
            alt="App Mockups" 
            style={{ 
              height: '540px', 
              objectFit: 'contain',
              objectPosition: 'top left',
              marginTop: '-1.5rem',
              mixBlendMode: 'lighten',
            }} 
          />
        </div>
      </div>
    </div>
  );
};

export default AppPromo;
