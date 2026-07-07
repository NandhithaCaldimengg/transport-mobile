import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Calendar, User, CreditCard, ChevronRight, ArrowLeft, Car } from 'lucide-react';

const modules = [
  { name: 'Home', path: '/', icon: <Home size={24} />, description: 'Return to the main landing page' },
  { name: 'Bookings', path: '/bookings', icon: <Calendar size={24} />, description: 'View and manage your upcoming and past rides' },
  { name: 'Fleet', path: '/vehicles', icon: <Car size={24} />, description: 'Explore our fleet and vehicle options' },
  { name: 'Profile', path: '/profile', icon: <User size={24} />, description: 'Update your personal information and preferences' },
  { name: 'Billing', path: '/billing', icon: <CreditCard size={24} />, description: 'Manage your payment methods and billing addresses' },
];

const Settings = () => {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-light)', padding: '2rem' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <button 
          onClick={() => navigate(-1)}
          style={{ 
            background: 'white', 
            border: '1px solid var(--border-color)', 
            padding: '0.5rem 1rem', 
            borderRadius: '8px', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 'bold',
            marginBottom: '2rem'
          }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Settings & Modules</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
            Select a module below to quickly navigate to that section
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {modules.map((mod) => (
            <NavLink 
              key={mod.name} 
              to={mod.path} 
              style={{ 
                background: 'white',
                border: '1px solid var(--border-color)',
                borderRadius: '16px',
                textDecoration: 'none', 
                color: 'inherit', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                padding: '1.5rem', 
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer' 
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.06)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{ background: 'var(--bg-light)', padding: '1.25rem', borderRadius: '12px', color: 'var(--text-dark)' }}>
                  {mod.icon}
                </div>
                <div>
                  <h3 style={{ marginBottom: '0.25rem', fontSize: '1.25rem' }}>{mod.name}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: 0 }}>{mod.description}</p>
                </div>
              </div>
              <ChevronRight color="var(--text-muted)" size={24} />
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Settings;
