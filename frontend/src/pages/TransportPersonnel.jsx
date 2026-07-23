import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit3, Phone, Mail, FileText, User, Lock, Key, X, Check, Loader2, Car, Eye, EyeOff } from 'lucide-react';

const API = `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/drivers`;
const VEHICLES_API = `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vehicles`;

const TransportPersonnel = () => {
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [showPassword, setShowPassword] = useState(false);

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

  const isVendor = sessionStorage.getItem('calRideUserRole') === 'vendor';
  const vendorId = isVendor ? (sessionStorage.getItem('calRideVendorId') || '') : '';

  const fetchDrivers = async () => {
    try {
      const res = await fetch(`${API}${vendorId ? `?vendorId=${vendorId}` : ''}`);
      const data = await res.json();
      if (Array.isArray(data)) setDrivers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await fetch(`${VEHICLES_API}${vendorId ? `?vendorId=${vendorId}` : ''}`);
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
  }, [vendorId]);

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
    setShowPassword(false);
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
    setPassword(''); // Always clear password on edit - user must re-enter if changing
    setFormError('');
    setShowPassword(false);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !phone || !email || !licenseNumber || !username) {
      setFormError('Please fill in all required fields.');
      return;
    }
    if (!editingDriver && !password) {
      setFormError('Password is required for new drivers.');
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
      vendorId: vendorId || null,
      username,
      ...(password ? { password } : {}) // Only send password if provided (edit: optional)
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

  const filteredDrivers = drivers.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.email.toLowerCase().includes(search.toLowerCase()) ||
      d.licenseNumber.toLowerCase().includes(search.toLowerCase()) ||
      d.phone.toLowerCase().includes(search.toLowerCase());

    const isAssigned = !!(d.vehicleId?.name || d.vehicleId);
    if (assignmentFilter === 'assigned') {
      return matchesSearch && isAssigned;
    }
    if (assignmentFilter === 'unassigned') {
      return matchesSearch && !isAssigned;
    }
    return matchesSearch;
  });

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
      <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search drivers by name, email, phone or license..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '0.65rem 0.65rem 0.65rem 2.5rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
          />
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#4b5563' }}>Vehicle Assignment:</label>
          <select
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            style={{ padding: '0.65rem 1rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none', background: '#fff', cursor: 'pointer' }}
          >
            <option value="all">All Drivers</option>
            <option value="assigned">Assigned Only</option>
            <option value="unassigned">Unassigned Only</option>
          </select>
        </div>
      </div>

      {/* Table listing */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <Loader2 className="animate-spin" size={32} color="var(--primary-color)" />
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', background: '#fff', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>No transport personnel found.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>Name</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>Phone</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>Email</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>License Number</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>Assigned Vehicle</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151' }}>Username</th>
                <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#374151', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrivers.map((d, index) => {
                const vehicleName = d.vehicleId?.name 
                  ? `${d.vehicleId.name} (${d.vehicleId.plateNumber || 'No plate'})`
                  : 'Unassigned';
                const isAssigned = !!d.vehicleId?.name;

                return (
                  <tr 
                    key={d._id} 
                    style={{ 
                      borderBottom: index === filteredDrivers.length - 1 ? 'none' : '1px solid #e5e7eb',
                      transition: 'background 0.15s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <td style={{ padding: '1rem 1.5rem', fontWeight: '600', color: 'var(--text-dark)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{d.name}</span>
                        <span style={{ fontSize: '0.7rem', color: '#3b82f6', fontWeight: '700', marginTop: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Driver Access</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)' }}>{d.phone}</td>
                    <td style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)' }}>{d.email}</td>
                    <td style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{d.licenseNumber}</td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '6px',
                        fontSize: '0.78rem',
                        fontWeight: '600',
                        color: isAssigned ? '#065f46' : '#92400e',
                        background: isAssigned ? '#d1fae5' : '#fef3c7',
                        border: isAssigned ? '1px solid #a7f3d0' : '1px solid #fde68a'
                      }}>
                        {vehicleName}
                      </span>
                    </td>
                    <td style={{ padding: '1rem 1.5rem', color: '#4b5563', fontWeight: '600' }}>{d.username}</td>
                    <td style={{ padding: '1rem 1.5rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button 
                          onClick={() => openEditModal(d)} 
                          title="Edit"
                          style={{ background: '#f3f4f6', border: 'none', borderRadius: '8px', padding: '0.45rem', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.2s' }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#e5e7eb'}
                          onMouseOut={(e) => e.currentTarget.style.background = '#f3f4f6'}
                        >
                          <Edit3 size={14} color="#4b5563" />
                        </button>
                        <button 
                          onClick={() => handleDelete(d._id)} 
                          title="Delete"
                          style={{ background: '#fee2e2', border: 'none', borderRadius: '8px', padding: '0.45rem', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.2s' }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#fecaca'}
                          onMouseOut={(e) => e.currentTarget.style.background = '#fee2e2'}
                        >
                          <Trash2 size={14} color="#ef4444" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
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



              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <h4 style={{ margin: '0 0 1rem', fontSize: '0.95rem' }}>Login Credentials</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>Username *</label>
                    <input type="text" value={username} onChange={e => setUsername(e.target.value)} required autoComplete="off" style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '8px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '0.35rem' }}>
                      Password {editingDriver ? <span style={{ fontWeight: 'normal', color: '#6b7280', fontSize: '0.8rem' }}>(leave blank to keep current)</span> : '*'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required={!editingDriver}
                        autoComplete="new-password"
                        placeholder={editingDriver ? 'Leave blank to keep current password' : ''}
                        style={{ width: '100%', padding: '0.6rem 2.2rem 0.6rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '8px', boxSizing: 'border-box' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        {showPassword ? <EyeOff size={16} color="#6b7280" /> : <Eye size={16} color="#6b7280" />}
                      </button>
                    </div>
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
