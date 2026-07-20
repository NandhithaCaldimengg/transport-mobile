import React from 'react';
import { NavLink } from 'react-router-dom';
import { Car, Search, Calendar, Clock, MapPin, User, ChevronDown, Minus, Plus, ShieldCheck, CheckCircle } from 'lucide-react';
import AppPromo from '../components/AppPromo';
import Footer from '../components/Footer';
import BookingWidget from '../components/BookingWidget';

const Landing = () => {
  return (
    <div className="landing-page">
      {/* Landing Header */}
      <header className="landing-header">
        <div className="landing-header-inner">
          <div className="header-logo">
            one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
          </div>
          <nav className="landing-nav">
            <a href="#onemile">One Mile</a>
            <a href="#help-section">Help</a>
            <NavLink to="/bookings" className="btn-signin">
              <User size={16} /> Sign-in
            </NavLink>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Your Reliable Worldwide<br/><span className="text-shimmer">Ride Bookings</span></h1>
          
          <BookingWidget />
        </div>
        
        <div className="hero-image">
          <img src="/hero_car.jpg" alt="Luxury car" />
        </div>
      </section>

      {/* One Mile Section */}
      <section id="onemile" style={{ background: '#000000', color: 'white', padding: '3rem 2rem', borderRadius: '24px', margin: '2rem auto', maxWidth: '1400px', width: 'calc(100% - 4rem)', border: '1px solid #1f2937', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', background: '#374151', borderRadius: '50%', marginBottom: '0.75rem' }}>
            <MapPin size={22} color="#fbbf24" />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', color: 'white', fontWeight: '800' }}>
            <span style={{ color: '#fbbf24' }}>OneMile</span> Subscription
          </h2>
          <p style={{ fontSize: '0.95rem', color: '#9ca3af', lineHeight: '1.6', marginBottom: '1rem' }}>
            Your everyday short-distance commute, completely redefined. Subscribe today and unlock unlimited free rides for your daily first-mile journeys.
          </p>
          <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.6', marginBottom: '1.5rem' }}>
            The OneMile initiative is our commitment to making short-distance travel seamless, eco-friendly, and cost-effective.
            By subscribing to the OneMile program, <strong>every single ride you take under 1 mile is absolutely free.</strong> No surge pricing, no hidden fees.
          </p>
        </div>

        {/* Benefits Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ padding: '1.25rem', background: '#111827', borderRadius: '12px', border: '1px solid #1f2937' }}>
            <CheckCircle size={22} color="#10b981" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ marginBottom: '0.5rem', fontSize: '1.05rem', color: 'white', fontWeight: '700' }}>Zero Cost for Short Trips</h3>
            <p style={{ color: '#9ca3af', lineHeight: '1.5', fontSize: '0.82rem' }}>
              Forget about minimum fare caps. Any trip calculated at 1.0 mile or less automatically bypasses the billing cycle.
            </p>
          </div>
          
          <div style={{ padding: '1.25rem', background: '#111827', borderRadius: '12px', border: '1px solid #1f2937' }}>
            <ShieldCheck size={22} color="#3b82f6" style={{ marginBottom: '0.75rem' }} />
            <h3 style={{ marginBottom: '0.5rem', fontSize: '1.05rem', color: 'white', fontWeight: '700' }}>Priority Booking</h3>
            <p style={{ color: '#9ca3af', lineHeight: '1.5', fontSize: '0.82rem' }}>
              OneMile subscribers get priority matching with drivers in the vicinity, ensuring your quick trip actually stays quick.
            </p>
          </div>
        </div>
      </section>

      <div className="landing-promo-wrapper">
        <AppPromo />
      </div>
      <Footer />
    </div>
  );
};

export default Landing;
