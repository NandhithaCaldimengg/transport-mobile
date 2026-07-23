import React, { useState, useEffect } from 'react';
import {
  Sliders, DollarSign, Megaphone, ShieldCheck, Plus, Trash2, Save,
  CheckCircle2, AlertCircle, Info, Bell, Layers, UserCheck, Loader2
} from 'lucide-react';

const API = `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations`;

const Configurations = () => {
  const [activeTab, setActiveTab] = useState('fares');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Configuration States
  const [fares, setFares] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [rules, setRules] = useState([]);

  // New Announcement Form State
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnMsg, setNewAnnMsg] = useState('');
  const [newAnnPriority, setNewAnnPriority] = useState('info');
  const [newAnnTarget, setNewAnnTarget] = useState('All');
  const [durationMode, setDurationMode] = useState('relative'); // 'relative' | 'exact' | 'permanent'
  const [durationValue, setDurationValue] = useState('24');
  const [durationUnit, setDurationUnit] = useState('hours');
  const [customExpiresAt, setCustomExpiresAt] = useState('');

  // New Rule Form State
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRuleCat, setNewRuleCat] = useState('General');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchConfigurations = async () => {
    setLoading(true);
    try {
      const res = await fetch(API);
      if (res.ok) {
        const data = await res.json();
        setFares(data.fares || []);
        setAnnouncements(data.announcements || []);
        setRules(data.rules || []);
      }
    } catch (err) {
      console.error('Error fetching configurations:', err);
      showToast('Failed to load configurations', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigurations();
  }, []);

  // ── Save Fares ──────────────────────────────────────────────────
  const handleSaveFares = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/fares`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fares })
      });
      if (res.ok) {
        showToast('Fleet role fare configurations saved successfully!');
      } else {
        showToast('Failed to save fare settings', 'error');
      }
    } catch (err) {
      showToast('Error saving fares', 'error');
    } finally {
      setSaving(false);
    }
  };

  // New Fleet Category State
  const [newFleetType, setNewFleetType] = useState('');
  const [newBaseFare, setNewBaseFare] = useState('');
  const [newMileRate, setNewMileRate] = useState('');

  const handleAddFleetFare = (e) => {
    e.preventDefault();
    if (!newFleetType.trim()) return;
    const newFare = {
      vehicleType: newFleetType.trim(),
      baseFare: parseFloat(newBaseFare) || 0,
      perMileRate: parseFloat(newMileRate) || 0,
      roleDiscounts: { employee: 0, manager: 0, superadmin: 0, driver: 0, vendor: 0 }
    };
    setFares([...fares, newFare]);
    setNewFleetType('');
    setNewBaseFare('');
    setNewMileRate('');
    showToast(`Added "${newFleetType.trim()}" fare rule. Click Save to persist.`);
  };

  const handleDeleteFleetFare = (index) => {
    const updated = fares.filter((_, i) => i !== index);
    setFares(updated);
  };

  const updateFareField = (index, field, value) => {
    const updated = [...fares];
    updated[index][field] = value === '' ? '' : (parseFloat(value) || 0);
    setFares(updated);
  };

  const updateRoleDiscount = (fareIndex, role, value) => {
    const updated = [...fares];
    if (!updated[fareIndex].roleDiscounts) {
      updated[fareIndex].roleDiscounts = { employee: 0, manager: 0, superadmin: 0, driver: 0, vendor: 0 };
    }
    updated[fareIndex].roleDiscounts[role] = value === '' ? '' : (parseFloat(value) || 0);
    setFares(updated);
  };

  // ── Announcement Actions ────────────────────────────────────────
  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnMsg.trim()) return;
    try {
      const payload = {
        title: newAnnTitle,
        message: newAnnMsg,
        priority: newAnnPriority,
        targetRole: newAnnTarget
      };
      if (durationMode === 'relative') {
        payload.durationValue = durationValue;
        payload.durationUnit = durationUnit;
      } else if (durationMode === 'exact') {
        payload.customExpiresAt = customExpiresAt;
      } else {
        payload.durationUnit = 'permanent';
      }

      const res = await fetch(`${API}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements);
        setNewAnnTitle('');
        setNewAnnMsg('');
        showToast('Announcement published!');
        window.dispatchEvent(new CustomEvent('configurationsChanged'));
      }
    } catch (err) {
      showToast('Failed to publish announcement', 'error');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      const res = await fetch(`${API}/announcements/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements);
        showToast('Announcement deleted');
        window.dispatchEvent(new CustomEvent('configurationsChanged'));
      }
    } catch (err) {
      showToast('Error deleting announcement', 'error');
    }
  };

  // ── Rule Actions ────────────────────────────────────────────────
  const handleAddRule = async (e) => {
    e.preventDefault();
    if (!newRuleTitle.trim() || !newRuleDesc.trim()) return;
    try {
      const res = await fetch(`${API}/rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newRuleTitle,
          description: newRuleDesc,
          category: newRuleCat
        })
      });
      if (res.ok) {
        const data = await res.json();
        setRules(data.rules);
        setNewRuleTitle('');
        setNewRuleDesc('');
        showToast('System rule added!');
      }
    } catch (err) {
      showToast('Failed to add rule', 'error');
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      const res = await fetch(`${API}/rules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setRules(data.rules);
        showToast('System rule deleted');
      }
    } catch (err) {
      showToast('Error deleting rule', 'error');
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed', top: '1.25rem', right: '1.25rem', zIndex: 99999,
          background: toast.type === 'error' ? '#fef2f2' : '#ecfdf5',
          border: `1px solid ${toast.type === 'error' ? '#fca5a5' : '#6ee7b7'}`,
          color: toast.type === 'error' ? '#dc2626' : '#047857',
          padding: '0.85rem 1.4rem', borderRadius: '12px',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
          fontWeight: '700', fontSize: '0.88rem',
          display: 'flex', alignItems: 'center', gap: '0.6rem'
        }}>
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '800', margin: '0 0 0.4rem 0', color: 'var(--text-dark)' }}>
          System Configurations
        </h2>
        <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>
          Manage fares, announcements, and transport rules.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid #e5e7eb', marginBottom: '2rem' }}>
        {[
          { id: 'fares', label: 'Fleet & Role Fares', icon: DollarSign },
          { id: 'announcements', label: `Announcements (${announcements.length})`, icon: Megaphone },
          { id: 'rules', label: `Rules & Guidelines (${rules.length})`, icon: ShieldCheck }
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                background: 'none', border: 'none',
                padding: '0.85rem 1.25rem', fontSize: '0.95rem', fontWeight: '700',
                color: isActive ? '#111827' : '#6b7280',
                borderBottom: isActive ? '3px solid #fbbf24' : '3px solid transparent',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                transition: 'all 0.2s'
              }}
            >
              <Icon size={18} color={isActive ? '#fbbf24' : '#9ca3af'} />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '5rem 0', color: '#9ca3af' }}>
          <Loader2 size={36} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
          <span>Loading configurations...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: FLEET & ROLE FARES */}
          {activeTab === 'fares' && (
            <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '2rem', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800', color: '#111827' }}>Fare Settings</h3>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.83rem', color: '#6b7280' }}>
                    Set rates per vehicle category and defined discounts.
                  </p>
                </div>
                <button
                  onClick={handleSaveFares}
                  disabled={saving}
                  style={{
                    background: '#111827', color: 'white', border: 'none',
                    padding: '0.7rem 1.4rem', borderRadius: '10px', fontWeight: '700',
                    fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                  }}
                >
                  <Save size={16} /> {saving ? 'Saving...' : 'Save Fare Matrix'}
                </button>
              </div>

              {/* Add New Fleet Category Form */}
              <form onSubmit={handleAddFleetFare} style={{ background: '#f9fafb', padding: '1rem', borderRadius: '12px', border: '1px solid #f3f4f6', marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
                <div style={{ flex: 1, minWidth: '160px' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.2rem' }}>Vehicle / Fleet Category Name</label>
                  <input
                    type="text"
                    value={newFleetType}
                    onChange={(e) => setNewFleetType(e.target.value)}
                    placeholder="e.g. Executive Sedan"
                    style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                    required
                  />
                </div>
                <div style={{ width: '110px' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.2rem' }}>Base Fare ($)</label>
                  <input
                    type="number"
                    value={newBaseFare}
                    onChange={(e) => setNewBaseFare(e.target.value)}
                    placeholder="5.00"
                    style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                  />
                </div>
                <div style={{ width: '110px' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.2rem' }}>Per Mile ($)</label>
                  <input
                    type="number"
                    value={newMileRate}
                    onChange={(e) => setNewMileRate(e.target.value)}
                    placeholder="2.00"
                    style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                  />
                </div>
                <button
                  type="submit"
                  style={{ background: '#fbbf24', color: '#111', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Plus size={14} /> Add Category
                </button>
              </form>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e5e7eb', color: '#4b5563', fontSize: '0.8rem', fontWeight: '800', textTransform: 'uppercase' }}>
                      <th style={{ padding: '0.75rem 1rem' }}>Vehicle Category</th>
                      <th style={{ padding: '0.75rem 1rem' }}>Base Fare ($)</th>
                      <th style={{ padding: '0.75rem 1rem' }}>Per Mile Rate ($)</th>
                      <th style={{ padding: '0.75rem 1rem' }}>Employee Disc (%)</th>
                      <th style={{ padding: '0.75rem 1rem' }}>Manager Disc (%)</th>
                      <th style={{ padding: '0.75rem 1rem' }}>Superadmin Disc (%)</th>
                      <th style={{ padding: '0.75rem 1rem', width: '40px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {fares.map((f, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f3f4f6', fontSize: '0.88rem' }}>
                        <td style={{ padding: '1rem', fontWeight: '700', color: '#111827' }}>
                          {f.vehicleType}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <input
                            type="number"
                            value={f.baseFare}
                            onChange={(e) => updateFareField(i, 'baseFare', e.target.value)}
                            style={{ width: '80px', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.88rem' }}
                          />
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <input
                            type="number"
                            value={f.perMileRate}
                            onChange={(e) => updateFareField(i, 'perMileRate', e.target.value)}
                            style={{ width: '80px', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.88rem' }}
                          />
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <input
                            type="number"
                            value={f.roleDiscounts?.employee || 0}
                            onChange={(e) => updateRoleDiscount(i, 'employee', e.target.value)}
                            style={{ width: '80px', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.88rem' }}
                          />
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <input
                            type="number"
                            value={f.roleDiscounts?.manager || 0}
                            onChange={(e) => updateRoleDiscount(i, 'manager', e.target.value)}
                            style={{ width: '80px', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.88rem' }}
                          />
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <input
                            type="number"
                            value={f.roleDiscounts?.superadmin || 0}
                            onChange={(e) => updateRoleDiscount(i, 'superadmin', e.target.value)}
                            style={{ width: '80px', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '0.88rem' }}
                          />
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <button
                            onClick={() => handleDeleteFleetFare(i)}
                            style={{ background: '#fef2f2', border: 'none', color: '#dc2626', padding: '0.35rem', borderRadius: '6px', cursor: 'pointer' }}
                            title="Remove category"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
              {/* Creator Form */}
              <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '1.75rem', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: '800', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Megaphone size={18} color="#fbbf24" /> Publish Announcement
                </h3>
                <form onSubmit={handleAddAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                      Title
                    </label>
                    <input
                      type="text"
                      value={newAnnTitle}
                      onChange={(e) => setNewAnnTitle(e.target.value)}
                      placeholder="e.g. System Maintenance Notice"
                      style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                      Message Content
                    </label>
                    <textarea
                      value={newAnnMsg}
                      onChange={(e) => setNewAnnMsg(e.target.value)}
                      placeholder="Enter announcement details for users..."
                      rows={3}
                      style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none', resize: 'vertical' }}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                        Priority
                      </label>
                      <select
                        value={newAnnPriority}
                        onChange={(e) => setNewAnnPriority(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                      >
                        <option value="info">Info (Blue)</option>
                        <option value="alert">Alert (Amber)</option>
                        <option value="urgent">Urgent (Red)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                        Target Audience
                      </label>
                      <select
                        value={newAnnTarget}
                        onChange={(e) => setNewAnnTarget(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                      >
                        <option value="All">All Users</option>
                        <option value="Employees">Employees Only</option>
                        <option value="Drivers">Drivers Only</option>
                        <option value="Vendors">Vendors Only</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.4rem' }}>
                      Banner Duration & Expiration Mode
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      {[
                        { id: 'relative', label: 'Custom Duration' },
                        { id: 'exact', label: 'Specific Date & Time' },
                        { id: 'permanent', label: 'Permanent' }
                      ].map(m => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setDurationMode(m.id)}
                          style={{
                            flex: 1, padding: '0.45rem 0.5rem', borderRadius: '6px',
                            border: `1px solid ${durationMode === m.id ? '#fbbf24' : '#d1d5db'}`,
                            background: durationMode === m.id ? '#fffbe6' : 'white',
                            color: durationMode === m.id ? '#d97706' : '#4b5563',
                            fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer'
                          }}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {durationMode === 'relative' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        <div>
                          <input
                            type="number"
                            min="1"
                            value={durationValue}
                            onChange={(e) => setDurationValue(e.target.value)}
                            placeholder="e.g. 24"
                            style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                            required
                          />
                        </div>
                        <div>
                          <select
                            value={durationUnit}
                            onChange={(e) => setDurationUnit(e.target.value)}
                            style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                          >
                            <option value="hours">Hours</option>
                            <option value="days">Days</option>
                            <option value="weeks">Weeks</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {durationMode === 'exact' && (
                      <input
                        type="datetime-local"
                        value={customExpiresAt}
                        onChange={(e) => setCustomExpiresAt(e.target.value)}
                        style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                        required
                      />
                    )}

                    {durationMode === 'permanent' && (
                      <div style={{ fontSize: '0.8rem', color: '#6b7280', background: '#f3f4f6', padding: '0.6rem 0.8rem', borderRadius: '8px' }}>
                        ♾️ Banner will remain active until manually deleted.
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    style={{
                      marginTop: '0.5rem', background: '#fbbf24', color: '#111',
                      border: 'none', padding: '0.75rem', borderRadius: '8px',
                      fontWeight: '800', fontSize: '0.88rem', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem'
                    }}
                  >
                    <Plus size={16} /> Broadcast Announcement
                  </button>
                </form>
              </div>

              {/* Announcement List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#111827' }}>
                  Active System Broadcasts
                </h3>
                {announcements.length === 0 ? (
                  <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
                    No announcements published yet.
                  </div>
                ) : (
                  announcements.map((a) => {
                    const isUrgent = a.priority === 'urgent';
                    const isAlert = a.priority === 'alert';
                    const badgeBg = isUrgent ? '#fef2f2' : isAlert ? '#fffbe6' : '#eff6ff';
                    const badgeColor = isUrgent ? '#dc2626' : isAlert ? '#d97706' : '#2563eb';
                    return (
                      <div key={a._id} style={{
                        background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb',
                        padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                        display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.68rem', fontWeight: '800', textTransform: 'uppercase', background: badgeBg, color: badgeColor, padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
                              {a.priority}
                            </span>
                            <span style={{ fontSize: '0.72rem', background: '#f3f4f6', color: '#4b5563', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: '700' }}>
                              Audience: {a.targetRole || 'All'}
                            </span>
                            <span style={{ fontSize: '0.72rem', background: '#fef3c7', color: '#b45309', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: '700' }}>
                              ⏳ {a.expiresAt ? `Expires: ${new Date(a.expiresAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'Permanent'}
                            </span>
                          </div>
                          <h4 style={{ margin: '0 0 0.3rem 0', fontSize: '1rem', fontWeight: '800', color: '#111827' }}>{a.title}</h4>
                          <p style={{ margin: 0, fontSize: '0.85rem', color: '#4b5563', lineHeight: '1.4' }}>{a.message}</p>
                          <span style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: '0.5rem', display: 'block' }}>
                            {new Date(a.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteAnnouncement(a._id)}
                          style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', padding: '0.4rem', borderRadius: '8px', cursor: 'pointer' }}
                          title="Delete announcement"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: RULES & GUIDELINES */}
          {activeTab === 'rules' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
              {/* Rule Form */}
              <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '1.75rem', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', fontWeight: '800', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={18} color="#fbbf24" /> Add Transport Guideline
                </h3>
                <form onSubmit={handleAddRule} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                      Rule Title
                    </label>
                    <input
                      type="text"
                      value={newRuleTitle}
                      onChange={(e) => setNewRuleTitle(e.target.value)}
                      placeholder="e.g. Booking Lead Time Requirement"
                      style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                      Category
                    </label>
                    <select
                      value={newRuleCat}
                      onChange={(e) => setNewRuleCat(e.target.value)}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none' }}
                    >
                      <option value="Booking">Booking & Scheduling</option>
                      <option value="Policies">Cancellation & Refunds</option>
                      <option value="Drivers">Driver Code of Conduct</option>
                      <option value="Safety">Safety & Compliance</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#374151', marginBottom: '0.3rem' }}>
                      Rule Description & Policy
                    </label>
                    <textarea
                      value={newRuleDesc}
                      onChange={(e) => setNewRuleDesc(e.target.value)}
                      placeholder="Describe the policy or guideline in detail..."
                      rows={4}
                      style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.85rem', outline: 'none', resize: 'vertical' }}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      marginTop: '0.5rem', background: '#111827', color: 'white',
                      border: 'none', padding: '0.75rem', borderRadius: '8px',
                      fontWeight: '800', fontSize: '0.88rem', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem'
                    }}
                  >
                    <Plus size={16} /> Add Rule
                  </button>
                </form>
              </div>

              {/* Rules List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#111827' }}>
                  Transport Policies & Rules
                </h3>
                {rules.length === 0 ? (
                  <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '3rem', textAlign: 'center', color: '#9ca3af' }}>
                    No system rules configured yet.
                  </div>
                ) : (
                  rules.map((r) => (
                    <div key={r._id} style={{
                      background: 'white', borderRadius: '16px', border: '1px solid #e5e7eb',
                      padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                      display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.68rem', fontWeight: '800', textTransform: 'uppercase', background: '#f3f4f6', color: '#374151', padding: '0.15rem 0.5rem', borderRadius: '4px', marginBottom: '0.4rem', display: 'inline-block' }}>
                          Category: {r.category}
                        </span>
                        <h4 style={{ margin: '0 0 0.3rem 0', fontSize: '1rem', fontWeight: '800', color: '#111827' }}>{r.title}</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#4b5563', lineHeight: '1.4' }}>{r.description}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteRule(r._id)}
                        style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', padding: '0.4rem', borderRadius: '8px', cursor: 'pointer' }}
                        title="Delete rule"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Configurations;
