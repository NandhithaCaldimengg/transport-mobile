import React from 'react';
import { NavLink } from 'react-router-dom';
import { Car, Search, Calendar, Clock, MapPin, User, ChevronDown, Minus, Plus } from 'lucide-react';
import AppPromo from '../components/AppPromo';
import Footer from '../components/Footer';
import BookingWidget from '../components/BookingWidget';

const Landing = () => {
  return (
    <div className="landing-page">
      {/* Landing Header */}
      <header className="landing-header">
        <div className="landing-header-inner">
          <div className="header-logo" style={{ fontWeight: 'bold', fontSize: '1.5rem', color: 'var(--text-dark)', letterSpacing: '-0.5px' }}>
            one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
          </div>
          <nav className="landing-nav">
            <a href="#" className="active">Cab</a>
            <a href="#">Van</a>
            <a href="#">SUV</a>
            <a href="#">Luxury</a>
            <a href="#">Help</a>
            <div className="nav-dropdown">
              Business <ChevronDown size={14} />
            </div>
            <div className="nav-dropdown">
              <span className="lang-icon">🌐</span> EN <ChevronDown size={14} />
            </div>
            <NavLink to="/bookings" className="btn-signin">
              <User size={16} /> Sign-in
            </NavLink>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1>Your Reliable Worldwide<br/>Airport Transfers</h1>
          
          <BookingWidget />
        </div>
        
        <div className="hero-image">
          <img src="/hero_car.png" alt="Grey Fiat car" />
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
