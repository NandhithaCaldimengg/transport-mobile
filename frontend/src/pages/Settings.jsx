import React, { useState } from 'react';
import { Settings as SettingsIcon, X, CreditCard, Car, Briefcase, Eye } from 'lucide-react';

const Toggle = ({ label, checked, onChange }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 0', borderBottom: '1px solid var(--border-color)' }}>
      <span style={{ fontSize: '1rem', fontWeight: '500' }}>{label}</span>
      <label style={{ position: 'relative', display: 'inline-block', width: '48px', height: '24px' }}>
        <input 
          type="checkbox" 
          checked={checked} 
          onChange={onChange} 
          style={{ opacity: 0, width: 0, height: 0 }} 
        />
        <span style={{
          position: 'absolute',
          cursor: 'pointer',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: checked ? 'var(--bg-dark)' : '#e5e7eb',
          transition: '.3s',
          borderRadius: '24px'
        }}>
          <span style={{
            position: 'absolute',
            height: '18px',
            width: '18px',
            left: checked ? '26px' : '3px',
            bottom: '3px',
            backgroundColor: 'white',
            transition: '.3s',
            borderRadius: '50%',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }} />
        </span>
      </label>
    </div>
  );
};

const Settings = () => {
  const [activePanel, setActivePanel] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(document.body.classList.contains('dark-mode'));
  const [preferences, setPreferences] = useState({
    bookings: true,
    fleet: true,
    billing: true,
    profile: true,
    oneMile: true
  });

  const toggleTheme = () => {
    const nextVal = !isDarkMode;
    setIsDarkMode(nextVal);
    if (nextVal) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('calRideDarkMode', 'true');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('calRideDarkMode', 'false');
    }
  };

  const handleToggle = (module) => {
    setPreferences(prev => ({
      ...prev,
      [module]: !prev[module]
    }));
  };

  const renderCircle = (id, title, Icon) => (
    <div 
      onClick={() => setActivePanel(id)}
      style={{ 
        width: '160px', 
        height: '160px', 
        borderRadius: '50%', 
        background: 'var(--bg-light)', 
        border: '2px dashed var(--border-color)',
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'center', 
        cursor: 'pointer',
        transition: 'all 0.3s'
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.borderColor = 'var(--text-dark)';
        e.currentTarget.style.background = '#f3f4f6';
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.borderColor = 'var(--border-color)';
        e.currentTarget.style.background = 'var(--bg-light)';
      }}
    >
      <Icon size={40} color="var(--text-muted)" style={{ marginBottom: '0.75rem' }} />
      <h3 style={{ fontSize: '1rem', color: 'var(--text-dark)', margin: 0, textAlign: 'center', padding: '0 0.5rem' }}>{title}</h3>
    </div>
  );

  return (
    <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div style={{ width: '100%', maxWidth: '900px' }}>
        
        {!activePanel && (
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
            {renderCircle('preferences', 'Set Preferences', SettingsIcon)}
            {renderCircle('subscriptions', 'Subscriptions', CreditCard)}
            {renderCircle('fleets', 'Fleets', Car)}
            {renderCircle('transportAssociate', 'Transport Associate', Briefcase)}
            {renderCircle('appearance', 'App Appearance', Eye)}
          </div>
        )}

        {activePanel === 'preferences' && (
          <div style={{ animation: 'fadeIn 0.3s ease-in-out', maxWidth: '600px', margin: '0 auto', background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Set Preferences</h3>
              <button 
                onClick={() => setActivePanel(null)}
                style={{ background: 'var(--bg-light)', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
              >
                <X size={18} color="var(--text-dark)" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Choose which modules are visible and active in your dashboard.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <Toggle label="Bookings" checked={preferences.bookings} onChange={() => handleToggle('bookings')} />
              <Toggle label="Fleet (Vehicles)" checked={preferences.fleet} onChange={() => handleToggle('fleet')} />
              <Toggle label="Billing" checked={preferences.billing} onChange={() => handleToggle('billing')} />
              <Toggle label="Profile" checked={preferences.profile} onChange={() => handleToggle('profile')} />
              <Toggle label="One Mile" checked={preferences.oneMile} onChange={() => handleToggle('oneMile')} />
            </div>
          </div>
        )}

        {activePanel === 'appearance' && (
          <div style={{ animation: 'fadeIn 0.3s ease-in-out', maxWidth: '600px', margin: '0 auto', background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>App Appearance</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: 'var(--bg-light)', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <X size={18} color="var(--text-dark)" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Customize how the app looks on your device.
            </p>
            <Toggle label="Dark Mode" checked={isDarkMode} onChange={toggleTheme} />
          </div>
        )}

        {activePanel === 'subscriptions' && (
          <div style={{ animation: 'fadeIn 0.3s ease-in-out', maxWidth: '600px', margin: '0 auto', background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Subscriptions</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: 'var(--bg-light)', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <X size={18} color="var(--text-dark)" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No active subscriptions found.</p>
          </div>
        )}

        {activePanel === 'fleets' && (
          <div style={{ animation: 'fadeIn 0.3s ease-in-out', maxWidth: '600px', margin: '0 auto', background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Fleets</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: 'var(--bg-light)', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <X size={18} color="var(--text-dark)" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Manage your fleet configuration here.</p>
          </div>
        )}

        {activePanel === 'transportAssociate' && (
          <div style={{ animation: 'fadeIn 0.3s ease-in-out', maxWidth: '600px', margin: '0 auto', background: 'white', padding: '2rem', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Transport Associate</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: 'var(--bg-light)', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <X size={18} color="var(--text-dark)" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Manage transport associates and personnel.</p>
          </div>
        )}

      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Settings;
