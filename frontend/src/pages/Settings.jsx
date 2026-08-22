import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon, X, CreditCard, Car, Briefcase, Eye,
  User, Calendar, MapPin, Users, ChevronRight, ArrowLeft, Trash2, Plus, Mail, Save, Shield,
} from 'lucide-react';
import { MODULE_REGISTRY, loadPrefsForType, savePrefsForType, roleToType } from '../modules';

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

// ── Clear Data Panel ──────────────────────────────────────────────
const ClearDataPanel = ({ onClose }) => {
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedWarnings, setAgreedWarnings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleClearData = async () => {
    if (!agreedTerms || !agreedWarnings) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/clear-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        setSuccess(true);
        // Trigger page updates if necessary
        window.dispatchEvent(new Event('bookingsUpdated'));
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Failed to clear data');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Panel>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0, color: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          ⚠️ Clear All Data
        </h3>
        <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
          <X size={18} color="#374151" />
        </button>
      </div>

      {success ? (
        <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
          <span style={{ fontSize: '2.5rem' }}>✅</span>
          <h4 style={{ fontSize: '1.1rem', fontWeight: '700', margin: '0.75rem 0 0.5rem 0', color: '#10b981' }}>Data Cleared Successfully</h4>
          <p style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: '1.5rem' }}>
            All calRide bookings, fleets, vendors, and personnel data for this organization have been permanently removed.
          </p>
          <button onClick={onClose} style={{ background: '#111827', color: 'white', border: 'none', padding: '0.6rem 2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: '700' }}>
            Done
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: '12px', padding: '1rem', color: '#991b1b', fontSize: '0.85rem' }}>
            <strong>CRITICAL WARNING:</strong> This action is permanent and cannot be undone.
            Proceeding will completely erase all data associated with this organization in the calRide system.
          </div>

          <div style={{ fontSize: '0.85rem', color: '#4b5563' }}>
            <p style={{ fontWeight: '700', margin: '0 0 0.5rem 0' }}>The following data will be permanently deleted:</p>
            <ul style={{ paddingLeft: '1.2rem', margin: 0, lineHeight: '1.6' }}>
              <li>All scheduled rides, history, and booking logs</li>
              <li>All registered fleet vehicles and transport categories</li>
              <li>All vendor associate accounts and preferences</li>
              <li>All assigned drivers and transport personnel</li>
              <li>All saved payment methods and system notifications</li>
            </ul>
            <p style={{ marginTop: '0.75rem', fontStyle: 'italic', color: '#6b7280' }}>
              * Note: Your core EMS (Employee Management System) database records will remain untouched.
            </p>
          </div>

          {error && (
            <div style={{ color: '#dc2626', fontSize: '0.8rem', fontWeight: '700' }}>
              ❌ {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid #f3f4f6', paddingTop: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer' }}>
              <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} style={{ marginTop: '0.2rem' }} />
              <span>I agree to the Terms & Conditions of data deletion and wish to proceed.</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer' }}>
              <input type="checkbox" checked={agreedWarnings} onChange={(e) => setAgreedWarnings(e.target.checked)} style={{ marginTop: '0.2rem' }} />
              <span>I have read the warnings and understand that this action is irreversible.</span>
            </label>
          </div>

          <button
            onClick={handleClearData}
            disabled={!agreedTerms || !agreedWarnings || loading}
            style={{
              background: (!agreedTerms || !agreedWarnings || loading) ? '#f3f4f6' : '#dc2626',
              color: (!agreedTerms || !agreedWarnings || loading) ? '#9ca3af' : 'white',
              border: 'none',
              padding: '0.8rem',
              borderRadius: '8px',
              fontWeight: '800',
              cursor: (!agreedTerms || !agreedWarnings || loading) ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              textAlign: 'center',
              boxShadow: (!agreedTerms || !agreedWarnings || loading) ? 'none' : '0 4px 12px rgba(220, 38, 38, 0.2)'
            }}
          >
            {loading ? 'Clearing Data...' : 'Permanently Clear All Data'}
          </button>
        </div>
      )}
    </Panel>
  );
};

// ── Vehicle Categories Panel ──────────────────────────────────────
const VehicleCategoriesPanel = ({ onClose }) => {
  const API_BASE = window.API_BASE_URL || 'https://ems-transport.onrender.com';
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/vehicle-categories`)
      .then(r => r.json())
      .then(d => { setCategories(d.categories || []); setLoading(false); })
      .catch(() => { setCategories(['Cabs', 'Shuttles', 'Buses', 'Other']); setLoading(false); });
  }, []);

  const save = async (updated) => {
    setSaving(true);
    try {
      await fetch(`${API_BASE}/api/vehicle-categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: updated }),
      });
      setCategories(updated);
      setMsg('Saved!');
      setTimeout(() => setMsg(''), 2000);
    } catch { setMsg('Failed to save.'); }
    finally { setSaving(false); }
  };

  const handleAdd = () => {
    const trimmed = newCat.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    const updated = [...categories, trimmed];
    setNewCat('');
    save(updated);
  };

  const handleDelete = (cat) => {
    const updated = categories.filter(c => c !== cat);
    save(updated);
  };

  return (
    <Panel>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1.2rem', margin: 0 }}>Vehicle Categories</h3>
        <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
          <X size={18} color="#374151" />
        </button>
      </div>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>Add or remove vehicle categories. These appear in the dropdown when vendors add vehicles.</p>

      {loading ? <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading...</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
          {categories.map(cat => (
            <div key={cat} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0.6rem 0.9rem' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: '600', color: '#111827' }}>{cat}</span>
              <button onClick={() => handleDelete(cat)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center' }} title="Remove">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {categories.length === 0 && <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>No categories yet.</p>}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <input
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder="New category name..."
          style={{ flex: 1, padding: '0.55rem 0.8rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
        />
        <button
          onClick={handleAdd}
          disabled={saving || !newCat.trim()}
          style={{ background: '#111827', color: 'white', border: 'none', borderRadius: '8px', padding: '0.55rem 1rem', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: (!newCat.trim() || saving) ? 0.5 : 1 }}
        >
          <Plus size={15} /> Add
        </button>
      </div>

      {msg && <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: msg === 'Saved!' ? '#16a34a' : '#ef4444', fontWeight: '600' }}>{msg}</p>}
    </Panel>
  );
};

// ── Main component ─────────────────────────────────────────────────
const Settings = () => {
  const [activePanel, setActivePanel] = useState(null);
  const [prefSubPanel, setPrefSubPanel] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(document.body.classList.contains('dark-mode'));
  const [employeePrefs, setEmployeePrefs] = useState(() => loadPrefs('employee'));
  const [vendorPrefs, setVendorPrefs] = useState(() => loadPrefs('vendor'));
  const [driverPrefs, setDriverPrefs] = useState(() => loadPrefs('driver'));
  const [transportExecutivePrefs, setTransportExecutivePrefs] = useState(() => loadPrefs('transport_executive'));

  const getPrefs = (type) => {
    if (type === 'employee') return employeePrefs;
    if (type === 'vendor') return vendorPrefs;
    if (type === 'driver') return driverPrefs;
    return transportExecutivePrefs;
  };
  const setPrefs = (type, val) => {
    if (type === 'employee') setEmployeePrefs(val);
    else if (type === 'vendor') setVendorPrefs(val);
    else if (type === 'driver') setDriverPrefs(val);
    else setTransportExecutivePrefs(val);
  };

  const handleToggleVisible = (type, module) => {
    const current = getPrefs(type);
    const newVisible = !current[module].visible;
    const updated = {
      ...current,
      [module]: { ...current[module], visible: newVisible },
    };

    if (module === 'settings' && !newVisible) {
      Object.keys(updated).forEach(k => {
        if (k.startsWith('pref_')) {
          updated[k] = { ...updated[k], visible: false };
        }
      });
    }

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

  // ── Support Email Settings Panel ──────────────────────────────────
  const SupportEmailPanel = ({ onClose }) => {
    const [supportEmail, setSupportEmail] = useState('support@calems.com');
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toastMsg, setToastMsg] = useState(null);

    useEffect(() => {
      fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations`)
        .then(res => res.json())
        .then(data => {
          if (data.supportEmail) setSupportEmail(data.supportEmail);
          if (typeof data.emailNotifications === 'boolean') setEmailNotifications(data.emailNotifications);
        })
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
        const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations/support-email`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ supportEmail, emailNotifications })
        });
        if (res.ok) {
          setToastMsg('Support & Compliance email settings saved!');
          setTimeout(() => setToastMsg(null), 3000);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setSaving(false);
      }
    };

    return (
      <Panel>
        {toastMsg && (
          <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#047857', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontWeight: '700', fontSize: '0.85rem' }}>
            ✓ {toastMsg}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h3 style={{ fontSize: '1.2rem', margin: 0, fontWeight: '800' }}>Raise Ticket & Compliance Email Settings</h3>
          <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', borderRadius: '50%' }}>
            <X size={18} color="#374151" />
          </button>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          Configure the target email address where all user support tickets, feedback, and compliance reports will be dispatched.
        </p>

        {loading ? (
          <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>Loading settings...</p>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                Target Support & Compliance Email Address *
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="e.g. support@calride.com"
                style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem', outline: 'none' }}
                required
              />
              <span style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.3rem', display: 'block' }}>
                All tickets raised via the top <strong>?</strong> icon or Raise Ticket portal will send an email notification copy to this address.
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderTop: '1px solid #f3f4f6' }}>
              <div>
                <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#111827', display: 'block' }}>Instant Email Dispatch</span>
                <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>Automatically email support inbox when a ticket/report is submitted</span>
              </div>
              <VisToggle checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} />
            </div>

            <button
              type="submit"
              disabled={saving}
              style={{
                alignSelf: 'flex-start', background: '#111827', color: 'white', border: 'none',
                padding: '0.65rem 1.4rem', borderRadius: '8px', fontWeight: '700',
                fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem'
              }}
            >
              <Save size={16} /> {saving ? 'Saving...' : 'Save Email Settings'}
            </button>
          </form>
        )}
      </Panel>
    );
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
    const prefs = getPrefs(type);
    let accent = '#3b82f6';
    let Icon = Users;
    let title = 'Employees';

    if (type === 'vendor') {
      accent = '#d97706';
      Icon = Briefcase;
      title = 'Vendors';
    } else if (type === 'driver') {
      accent = '#10b981';
      Icon = User;
      title = 'Fleet Personnel';
    } else if (type === 'transport_executive') {
      accent = '#8b5cf6';
      Icon = Shield;
      title = 'Transport Executive';
    }

    return (
      <Panel>
        {/* header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
          <button onClick={() => setPrefSubPanel(null)} style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer', padding: '0.45rem', borderRadius: '50%', display: 'flex', alignItems: 'center' }}>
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
        {!activePanel && (() => {
          const activeRole = sessionStorage.getItem('calRideUserRole') || 'passenger';
          const activeType = roleToType(activeRole);
          const activePrefs = getPrefs(activeType);

          const isSuper = ['superadmin', 'organization owner', 'owner', 'admin', 'companyadmin'].includes(activeRole.toLowerCase());
          const showSupportMail = isSuper || activePrefs['pref_supportEmail']?.visible !== false;
          const showAssoc = isSuper || activePrefs['pref_transportAssociate']?.visible !== false;
          const showApp = isSuper || activePrefs['pref_appearance']?.visible !== false;
          const showCats = isSuper || activePrefs['pref_vehicleCategories']?.visible !== false;
          const showClear = isSuper || activePrefs['pref_clearData']?.visible !== false;

          return (
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2rem' }}>
              {isSuper && renderCircle('preferences', 'Set Preferences', SettingsIcon)}
              {showSupportMail && renderCircle('supportEmail', 'Raise Ticket Mail', Mail)}
              {showAssoc && renderCircle('transportAssociate', 'Transport Associate', Briefcase)}
              {showApp && renderCircle('appearance', 'App Appearance', Eye)}
              {showCats && renderCircle('vehicleCategories', 'Vehicle Categories', Car)}
              {showClear && renderCircle('clearData', 'Clear All Data', Trash2)}
            </div>
          );
        })()}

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
              {renderTypeCard('employee', 'Employees', Users, '#3b82f6')}
              {renderTypeCard('vendor', 'Vendors', Briefcase, '#d97706')}
              {renderTypeCard('driver', 'Fleet Personnel', User, '#10b981')}
              {renderTypeCard('transport_executive', 'Transport Executive', Shield, '#8b5cf6')}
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

        {/* ── Support & Ticket Email ───────────────────────────── */}
        {activePanel === 'supportEmail' && (
          <SupportEmailPanel onClose={() => setActivePanel(null)} />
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

        {activePanel === 'clearData' && (
          <ClearDataPanel onClose={() => setActivePanel(null)} />
        )}

        {activePanel === 'vehicleCategories' && (
          <VehicleCategoriesPanel onClose={() => setActivePanel(null)} />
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
