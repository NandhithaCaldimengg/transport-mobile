import React, { useState } from 'react';
import {
  Settings as SettingsIcon, X, CreditCard, Car, Briefcase, Eye,
  User, Calendar, MapPin, Users, ChevronRight, ArrowLeft,
} from 'lucide-react';
import { MODULE_REGISTRY, loadPrefsForType, savePrefsForType } from '../modules';

// MODULE_LIST is now driven by MODULE_REGISTRY (imported from modules.js)
// Adding a new module there auto-adds its toggle row here.

// ── Default prefs ──────────────────────────────────────────────────
const DEFAULT_PREFS = Object.fromEntries(
  MODULE_REGISTRY.map(({ key }) => [key, { visible: true, access: 'edit' }])
);

const storageKey = (type) => `calRideModulePrefs_${type}`;

const loadPrefs = (type) => loadPrefsForType(type);
const savePrefs = (type, prefs) => savePrefsForType(type, prefs);

// ── Access pill: Edit / View ───────────────────────────────────────
const AccessPill = ({ value, onChange, disabled }) => (
  <div style={{
    display: 'flex',
    borderRadius: '8px',
    overflow: 'hidden',
    border: '1px solid #e5e7eb',
    opacity: disabled ? 0.35 : 1,
    pointerEvents: disabled ? 'none' : 'auto',
    flexShrink: 0,
  }}>
    {['edit', 'view'].map((opt) => (
      <button
        key={opt}
        onClick={() => onChange(opt)}
        style={{
          padding: '0.3rem 0.75rem',
          fontSize: '0.72rem',
          fontWeight: '700',
          textTransform: 'capitalize',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.18s',
          background: value === opt ? (opt === 'edit' ? '#111827' : '#4b5563') : '#f9fafb',
          color: value === opt ? 'white' : '#9ca3af',
          letterSpacing: '0.03em',
        }}
      >
        {opt === 'edit' ? 'Edit' : 'View'}
      </button>
    ))}
  </div>
);

// ── Visibility toggle ──────────────────────────────────────────────
const VisToggle = ({ checked, onChange }) => (
  <label style={{ position: 'relative', display: 'inline-block', width: '46px', height: '25px', cursor: 'pointer', flexShrink: 0 }}>
    <input type="checkbox" checked={checked} onChange={onChange} style={{ opacity: 0, width: 0, height: 0 }} />
    <span style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: checked ? '#111827' : '#d1d5db',
      transition: '0.3s', borderRadius: '25px',
    }}>
      <span style={{
        position: 'absolute', height: '19px', width: '19px',
        left: checked ? '23px' : '3px', bottom: '3px',
        backgroundColor: 'white', transition: '0.3s',
        borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
      }} />
    </span>
  </label>
);

// ── Module row ─────────────────────────────────────────────────────
const ModuleRow = ({ label, icon: Icon, visible, access, onToggleVisible, onChangeAccess }) => (
  <div style={{
    display: 'flex', alignItems: 'center',
    padding: '0.85rem 0',
    borderBottom: '1px solid var(--border-color)',
    gap: '0.75rem',
  }}>
    {/* Icon box */}
    <div style={{
      width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
      background: visible ? '#fffbeb' : '#f3f4f6',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transition: 'background 0.25s',
    }}>
      <Icon size={16} color={visible ? '#d97706' : '#9ca3af'} />
    </div>

    {/* Label */}
    <span style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-dark)', flex: 1, minWidth: 0 }}>
      {label}
    </span>

    {/* Edit / View pill — only enabled when module is visible */}
    <AccessPill value={access} onChange={onChangeAccess} disabled={!visible} />

    {/* Visibility toggle */}
    <VisToggle checked={visible} onChange={onToggleVisible} />
  </div>
);

// ── Panel wrapper ─────────────────────────────────────────────────
const Panel = ({ children }) => (
  <div style={{
    animation: 'fadeIn 0.25s ease-in-out',
    maxWidth: '620px', margin: '0 auto',
    background: 'white', padding: '2rem',
    borderRadius: '16px', border: '1px solid var(--border-color)',
    boxShadow: '0 4px 20px rgba(0,0,0,0.07)',
  }}>
    {children}
  </div>
);

// ── Main component ─────────────────────────────────────────────────
const Settings = () => {
  const [activePanel, setActivePanel]   = useState(null);
  const [prefSubPanel, setPrefSubPanel] = useState(null);
  const [isDarkMode, setIsDarkMode]     = useState(document.body.classList.contains('dark-mode'));
  const [employeePrefs, setEmployeePrefs] = useState(() => loadPrefs('employee'));
  const [vendorPrefs,   setVendorPrefs]   = useState(() => loadPrefs('vendor'));
  const [driverPrefs,   setDriverPrefs]   = useState(() => loadPrefs('driver'));

  const getPrefs = (type) => {
    if (type === 'employee') return employeePrefs;
    if (type === 'vendor') return vendorPrefs;
    return driverPrefs;
  };
  const setPrefs = (type, val) => {
    if (type === 'employee') setEmployeePrefs(val);
    else if (type === 'vendor') setVendorPrefs(val);
    else setDriverPrefs(val);
  };

  const handleToggleVisible = (type, module) => {
    const current = getPrefs(type);
    const updated = {
      ...current,
      [module]: { ...current[module], visible: !current[module].visible },
    };
    setPrefs(type, updated);
    savePrefs(type, updated);
  };

  const handleAccess = (type, module, access) => {
    const current = getPrefs(type);
    const updated = {
      ...current,
      [module]: { ...current[module], access },
    };
    setPrefs(type, updated);
    savePrefs(type, updated);
  };

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    document.body.classList.toggle('dark-mode', next);
    localStorage.setItem('calRideDarkMode', String(next));
  };

  const goBack = () => {
    if (prefSubPanel) setPrefSubPanel(null);
    else setActivePanel(null);
  };

  // ── circle helper ────────────────────────────────────────────────
  const renderCircle = (id, title, Icon) => (
    <div
      onClick={() => { setActivePanel(id); setPrefSubPanel(null); }}
      style={{
        width: '160px', height: '160px', borderRadius: '50%',
        background: 'var(--bg-light)', border: '2px dashed var(--border-color)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', transition: 'all 0.3s',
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

  // ── user-type card ────────────────────────────────────────────────
  const renderTypeCard = (type, title, Icon, accent) => (
    <div
      onClick={() => setPrefSubPanel(type)}
      style={{
        flex: 1, minWidth: '180px',
        border: `2px solid ${accent}22`, borderRadius: '16px',
        padding: '1.75rem 1.5rem', cursor: 'pointer',
        background: `${accent}08`, transition: 'all 0.22s',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: '0.75rem', textAlign: 'center',
      }}
      onMouseOver={(e) => {
        e.currentTarget.style.background = `${accent}18`;
        e.currentTarget.style.borderColor = accent;
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = `0 6px 20px ${accent}22`;
      }}
      onMouseOut={(e) => {
        e.currentTarget.style.background = `${accent}08`;
        e.currentTarget.style.borderColor = `${accent}22`;
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{
        width: '52px', height: '52px', borderRadius: '14px',
        background: `${accent}18`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={26} color={accent} />
      </div>
      <div>
        <div style={{ fontWeight: '700', fontSize: '1rem', color: '#111827' }}>{title}</div>
        <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.25rem' }}>
          Configure visible modules
        </div>
      </div>
      <ChevronRight size={18} color={accent} style={{ marginTop: '0.25rem' }} />
    </div>
  );

  // ── module toggles panel ──────────────────────────────────────────
  const renderModulePanel = (type) => {
    const prefs  = getPrefs(type);
    let accent = '#3b82f6';
    let Icon   = Users;
    let title  = 'Employees';

    if (type === 'vendor') {
      accent = '#d97706';
      Icon   = Briefcase;
      title  = 'Vendors';
    } else if (type === 'driver') {
      accent = '#10b981';
      Icon   = User;
      title  = 'Fleet Personnel';
    }

    return (
      <Panel>
        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
          <button onClick={goBack} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.45rem', borderRadius: '50%', display: 'flex', alignItems: 'center' }}>
            <ArrowLeft size={16} color="#374151" />
          </button>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: 0 }}>
            Set Preferences — {title}
          </h3>
          <button onClick={() => { setActivePanel(null); setPrefSubPanel(null); }} style={{ marginLeft: 'auto', background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.45rem', borderRadius: '50%', display: 'flex', alignItems: 'center' }}>
            <X size={16} color="#374151" />
          </button>
        </div>

        {/* badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          background: `${accent}12`, borderRadius: '20px',
          padding: '0.35rem 0.9rem', marginBottom: '1rem',
        }}>
          <Icon size={13} color={accent} />
          <span style={{ fontSize: '0.72rem', fontWeight: '700', color: accent, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {title} Module Access
          </span>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 0.5rem 0' }}>
          Toggle visibility and set access level for each module.
        </p>

        {/* column labels */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0', marginBottom: '0.25rem' }}>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', width: '90px', textAlign: 'center' }}>Access</span>
          <span style={{ fontSize: '0.68rem', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', width: '46px', textAlign: 'center' }}>Visible</span>
        </div>

        {/* module rows */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {MODULE_REGISTRY.map(({ key, label, icon }) => (
            <ModuleRow
              key={key}
              label={label}
              icon={icon}
              visible={prefs[key]?.visible ?? true}
              access={prefs[key]?.access ?? 'edit'}
              onToggleVisible={() => handleToggleVisible(type, key)}
              onChangeAccess={(val) => handleAccess(type, key, val)}
            />
          ))}
        </div>
      </Panel>
    );
  };

  return (
    <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <div style={{ width: '100%', maxWidth: '900px' }}>

        {/* ── Main circles ─────────────────────────────────────── */}
        {!activePanel && (
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
            {renderCircle('preferences',       'Set Preferences',     SettingsIcon)}
            {renderCircle('subscriptions',     'Subscriptions',       CreditCard  )}
            {renderCircle('fleets',            'Fleets',              Car         )}
            {renderCircle('transportAssociate','Transport Associate',  Briefcase   )}
            {renderCircle('appearance',        'App Appearance',      Eye         )}
          </div>
        )}

        {/* ── Preferences: type picker ──────────────────────────── */}
        {activePanel === 'preferences' && !prefSubPanel && (
          <Panel>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Set Preferences</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
                <X size={18} color="#374151" />
              </button>
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: '0 0 1.75rem 0' }}>
              Select a user type to configure which modules are visible and how they can be accessed.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {renderTypeCard('employee', 'Employees', Users,     '#3b82f6')}
              {renderTypeCard('vendor',   'Vendors',   Briefcase, '#d97706')}
              {renderTypeCard('driver',   'Fleet Personnel', User, '#10b981')}
            </div>
          </Panel>
        )}

        {/* ── Module toggles ────────────────────────────────────── */}
        {activePanel === 'preferences' && prefSubPanel && renderModulePanel(prefSubPanel)}

        {/* ── Appearance ───────────────────────────────────────── */}
        {activePanel === 'appearance' && (
          <Panel>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>App Appearance</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
                <X size={18} color="#374151" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Customize how the app looks on your device.</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 0' }}>
              <span style={{ fontSize: '0.95rem', fontWeight: '600' }}>Dark Mode</span>
              <VisToggle checked={isDarkMode} onChange={toggleTheme} />
            </div>
          </Panel>
        )}

        {/* ── Subscriptions ─────────────────────────────────────── */}
        {activePanel === 'subscriptions' && (
          <Panel>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Subscriptions</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
                <X size={18} color="#374151" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No active subscriptions found.</p>
          </Panel>
        )}

        {/* ── Fleets ───────────────────────────────────────────── */}
        {activePanel === 'fleets' && (
          <Panel>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Fleets</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
                <X size={18} color="#374151" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Manage your fleet configuration here.</p>
          </Panel>
        )}

        {/* ── Transport Associate ───────────────────────────────── */}
        {activePanel === 'transportAssociate' && (
          <Panel>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Transport Associate</h3>
              <button onClick={() => setActivePanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
                <X size={18} color="#374151" />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Manage transport associates and personnel.</p>
          </Panel>
        )}

      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Settings;
