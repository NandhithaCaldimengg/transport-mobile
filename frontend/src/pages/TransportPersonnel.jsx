import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit3, Phone, Mail, FileText, User, Lock, Key, X, Check, Loader2, Car } from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api/drivers`;
const VEHICLES_API = `${window.API_BASE_URL || 'http://localhost:5004'}/api/vehicles`;

const TransportPersonnel = () => {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const fetchDrivers = async () => {
    try {
      const res = await fetch(API);
      const data = await res.json();
      if (Array.isArray(data)) setDrivers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await fetch(VEHICLES_API);
      const data = await res.json();
      if (Array.isArray(data)) setVehicles(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchDrivers(), fetchVehicles()]);
      setLoading(false);
    };
    loadAll();
  }, []);

  const openAddModal = () => {
    setEditingDriver(null);
    setName('');
    setPhone('');
    setEmail('');
    setLicenseNumber('');
    setVehicleId('');
    setUsername('');
    setPassword('');
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (driver) => {
    setEditingDriver(driver);
    setName(driver.name);
    setPhone(driver.phone);
    setEmail(driver.email);
    setLicenseNumber(driver.licenseNumber);
    setVehicleId(driver.vehicleId?._id || driver.vehicleId || '');
    setUsername(driver.username);
    setPassword(driver.password);
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !phone || !email || !licenseNumber || !username || !password) {
      setFormError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const payload = {
      name,
      phone,
      email,
      licenseNumber,
      vehicleId: vehicleId || null,
      username,
      password
    };

    try {
      const url = editingDriver ? `${API}/${editingDriver._id}` : API;
      const method = editingDriver ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save driver');
      }

      setShowModal(false);
      fetchDrivers();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transport personnel?')) return;
    try {
      const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchDrivers();
      }
    } catch (err) {
      alert('Failed to delete driver');
    }
  };

  const filteredDrivers = drivers.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.email.toLowerCase().includes(search.toLowerCase()) ||
    d.licenseNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      {/* Top action bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Transport Personnel</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Manage drivers, license credentials, vehicle assignments, and portal access.
          </p>
        </div>

        <button onClick={openAddModal} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#111827', color: '#fff', border: 'none', padding: '0.75rem 1.25rem', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }}>
          <Plus size={18} /> Add Driver
        </button>
      </div>

      {/* Search and Filters */}
      <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search drivers by name, email, or license..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '0.65rem 0.65rem 0.65rem 2.5rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
          />
        </div>
      </div>

      {/* Grid listing */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={32} color="var(--primary-color)" />
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', background: '#fff', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>No transport personnel found.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
          {filteredDrivers.map(d => (
            <div key={d._id} style={{ background: '#fff', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '1.5rem', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '700' }}>{d.name}</h3>
                  <div style={{ fontSize: '0.75rem', color: '#3b82f6', background: '#eff6ff', display: 'inline-block', padding: '0.2rem 0.5rem', borderRadius: '6px', fontWeight: '700', marginTop: '0.35rem' }}>
                    Driver Access
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => openEditModal(d)} style={{ background: '#f3f4f6', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <Edit3 size={14} color="#4b5563" />
                  </button>
                  <button onClick={() => handleDelete(d._id)} style={{ background: '#fee2e2', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <Trash2 size={14} color="#ef4444" />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-dark)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Phone size={15} color="#9ca3af" /> <span>{d.phone}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mail size={15} color="#9ca3af" /> <span>{d.email}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={15} color="#9ca3af" /> <span>License: {d.licenseNumber}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Car size={15} color="#9ca3af" />
                  <span>
                    Vehicle: {d.vehicleId?.name ? `${d.vehicleId.name} (${d.vehicleId.plateNumber || 'No plate'})` : 'Unassigned'}
                  </span>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '0.85rem', marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Key size={13} />
                  <span>Username: <strong>{d.username}</strong></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal dialog */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '500px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>{editingDriver ? 'Edit Driver' : 'Add New Driver'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Full Name *</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Phone *</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Email *</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>License Number *</label>
                <input type="text" value={licenseNumber} onChange={e => setLicenseNumber(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Assigned Vehicle</label>
                <select value={vehicleId} onChange={e => setVehicleId(e.target.value)} style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }}>
                  <option value="">No Vehicle Assigned</option>
                  {vehicles.map(v => (
                    <option key={v._id} value={v._id}>{v.name} {v.plateNumber ? `(${v.plateNumber})` : ''}</option>
                  ))}
                </select>
              </div>

              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <h4 style={{ margin: '0 0 1rem', fontSize: '0.95rem' }}>Login Credentials</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Username *</label>
                    <input type="text" value={username} onChange={e => setUsername(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Password *</label>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
                  </div>
                </div>
              </div>

              {formError && <p style={{ color: '#ef4444', fontSize: '0.85rem', margin: 0 }}>{formError}</p>}

              <button type="submit" disabled={submitting} style={{ background: '#111827', color: '#fff', border: 'none', padding: '0.75rem', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                {submitting ? <Loader2 className="animate-spin" size={16} /> : null}
                {editingDriver ? 'Update Personnel' : 'Add Personnel'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransportPersonnel;
