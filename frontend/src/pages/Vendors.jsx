import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit3, Phone, Mail, MapPin, Car, Key, X, Check, Loader2, Eye, EyeOff } from 'lucide-react';

const Vendors = () => {
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Search
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('add'); // 'add' or 'edit'
  const [currentVendorId, setCurrentVendorId] = useState(null);
  
  // Form fields
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    serviceType: '',
    username: '',
    password: ''
  });

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vendors`);
      if (!response.ok) throw new Error('Failed to fetch vendors');
      const data = await response.json();
      setVendors(data);
      setError('');
    } catch (err) {
      setError(err.message || 'Error listing vendors');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/configurations`);
      if (res.ok) {
        const data = await res.json();
        if (data.fares && Array.isArray(data.fares) && data.fares.length > 0) {
          setCategories(data.fares.map(f => f.vehicleType));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchVendors();
    fetchCategories();
  }, []);

  const handleOpenAddModal = () => {
    setForm({
      name: '',
      phone: '',
      email: '',
      address: '',
      serviceType: categories[0] || '',
      username: '',
      password: ''
    });
    setModalType('add');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (vendor) => {
    setForm({
      name: vendor.name || '',
      phone: vendor.phone || '',
      email: vendor.email || '',
      address: vendor.address || '',
      serviceType: vendor.serviceType || '',
      username: vendor.username || '',
      password: '' // leave blank unless changing
    });
    setCurrentVendorId(vendor._id);
    setModalType('edit');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const url = modalType === 'add' 
      ? `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vendors` 
      : `${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vendors/${currentVendorId}`;
    const method = modalType === 'add' ? 'POST' : 'PUT';
    
    // Validate password for new vendors
    if (modalType === 'add' && !form.password) {
      setError('Password is required for new vendors');
      return;
    }

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Operation failed');
      }

      setIsModalOpen(false);
      fetchVendors();
    } catch (err) {
      setError(err.message || 'Server error');
    }
  };

  const handleDeleteVendor = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vendor partner? They will lose access to the portal.')) {
      return;
    }

    try {
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/vendors/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete vendor');
      }

      fetchVendors();
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredVendors = vendors.filter(v => 
    v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ width: '100%' }}>
      {/* Metrics Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Car size={22} color="#fbbf24" />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Vendor Partners</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--text-dark)' }}>{vendors.length}</div>
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Check size={22} color="#10b981" />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Fleet Subscriptions</div>
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--text-dark)' }}>Active</div>
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative', flex: '1', maxWidth: '380px', minWidth: '260px' }}>
          <input
            type="text"
            placeholder="Search vendor partners..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem 0.75rem 2.5rem',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              outline: 'none',
              fontSize: '0.9rem',
              background: 'white',
              boxSizing: 'border-box'
            }}
          />
          <Search size={18} color="#9ca3af" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>

        <button
          onClick={handleOpenAddModal}
          style={{
            background: 'var(--bg-dark, #111827)',
            color: 'white',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: '50px',
            fontSize: '0.92rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            transition: 'all 0.2s',
          }}
          onMouseOver={(e) => e.currentTarget.style.background = '#1f2937'}
          onMouseOut={(e) => e.currentTarget.style.background = 'var(--bg-dark, #111827)'}
        >
          <Plus size={16} /> Add Vendor Partner
        </button>
      </div>

      {/* Vendors Table / List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4rem', color: '#9ca3af' }}>
          <Loader2 size={36} className="animate-spin" style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
          <span>Fetching vendor profiles...</span>
        </div>
      ) : filteredVendors.length === 0 ? (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '4rem', textAlign: 'center', color: '#9ca3af' }}>
          {searchQuery ? 'No vendors match your search terms.' : 'No vendor partners registered yet. Click "Add Vendor Partner" to start.'}
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.01)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#4b5563' }}>Vendor Name</th>
                  <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#4b5563' }}>Contact Info</th>
                  <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#4b5563' }}>Portal Credentials</th>
                  <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#4b5563' }}>Service Type</th>
                  <th style={{ padding: '1rem 1.5rem', fontWeight: '700', color: '#4b5563', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVendors.map((vendor) => (
                  <tr key={vendor._id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background 0.2s' }}>
                    {/* Name & Address */}
                    <td style={{ padding: '1.2rem 1.5rem' }}>
                      <div style={{ fontWeight: '700', color: '#111827', fontSize: '0.95rem' }}>{vendor.name}</div>
                      {vendor.address && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.78rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                          <MapPin size={12} /> {vendor.address}
                        </div>
                      )}
                    </td>
                    
                    {/* Contact info */}
                    <td style={{ padding: '1.2rem 1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#4b5563' }}>
                        <Mail size={13} color="#9ca3af" />
                        <span>{vendor.email}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#4b5563', marginTop: '0.25rem' }}>
                        <Phone size={13} color="#9ca3af" />
                        <span>{vendor.phone}</span>
                      </div>
                    </td>
                    
                    {/* Portal access */}
                    <td style={{ padding: '1.2rem 1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
                        <Key size={13} color="#fbbf24" />
                        <span style={{ fontWeight: '600', color: '#111827' }}>username:</span>
                        <code style={{ background: '#f3f4f6', padding: '0.1rem 0.35rem', borderRadius: '4px', fontSize: '0.78rem' }}>{vendor.username}</code>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: '500', marginTop: '0.25rem' }}>
                        ✓ Portal Account Active
                      </div>
                    </td>

                    {/* Service Type badge */}
                    <td style={{ padding: '1.2rem 1.5rem' }}>
                      <span style={{ 
                        background: '#fffbeb', 
                        color: '#b45309', 
                        fontSize: '0.75rem', 
                        fontWeight: '700', 
                        padding: '0.2rem 0.6rem', 
                        borderRadius: '50px',
                        border: '1px solid #fef3c7'
                      }}>
                        {vendor.serviceType || 'Cab'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '1.2rem 1.5rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleOpenEditModal(vendor)}
                          style={{
                            background: '#f3f4f6',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '0.45rem',
                            borderRadius: '8px',
                            color: '#4b5563',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteVendor(vendor._id)}
                          style={{
                            background: '#fef2f2',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '0.45rem',
                            borderRadius: '8px',
                            color: '#dc2626',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal Popup */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            width: '90%',
            maxWidth: '540px',
            padding: '2.5rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)',
            position: 'relative',
            boxSizing: 'border-box'
          }}>
            <button
              onClick={() => setIsModalOpen(false)}
              style={{
                position: 'absolute',
                top: '1.25rem', right: '1.25rem',
                background: '#f3f4f6',
                border: 'none',
                width: '32px', height: '32px',
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
                color: '#4b5563'
              }}
            >
              <X size={16} />
            </button>

            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#111827', margin: '0 0 1.5rem 0' }}>
              {modalType === 'add' ? 'Add New Vendor Partner' : 'Edit Vendor Partner Profile'}
            </h3>

            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '1.25rem' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.4rem' }}>Partner Name</label>
                  <input
                    type="text" required placeholder="e.g. Apex Cabs"
                    value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                 <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.4rem' }}>Service Category (Select one or more)</label>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    background: '#f9fafb',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    maxHeight: '120px',
                    overflowY: 'auto'
                  }}>
                    {categories.length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>No categories found. Configure in settings first.</span>
                    ) : (
                      categories.map(cat => {
                        const selectedList = form.serviceType ? form.serviceType.split(',').map(s => s.trim()) : [];
                        const isChecked = selectedList.includes(cat);
                        return (
                          <label key={cat} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                let newList;
                                if (e.target.checked) {
                                  newList = [...selectedList, cat];
                                } else {
                                  newList = selectedList.filter(s => s !== cat);
                                }
                                setForm({ ...form, serviceType: newList.join(', ') });
                              }}
                              style={{ width: '15px', height: '15px' }}
                            />
                            <span>{cat}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.4rem' }}>Official Email</label>
                  <input
                    type="email" required placeholder="contact@partner.com"
                    value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.4rem' }}>Contact Phone</label>
                  <input
                    type="text" required placeholder="10-digit number"
                    value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.4rem' }}>Business Address (Optional)</label>
                <input
                  type="text" placeholder="100 Metro Pkwy, Suite 400"
                  value={form.address} onChange={e => setForm({ ...form, address: e.target.value })}
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ padding: '1rem', background: '#f9fafb', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#111827', display: 'block', marginBottom: '0.75rem' }}>🔐 Portal Login Details</span>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.3rem' }}>Username</label>
                    <input
                      type="text" required placeholder="e.g. apex_partner"
                      value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}
                      autoComplete="off"
                      style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.85rem', boxSizing: 'border-box', background: 'white' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#4b5563', marginBottom: '0.3rem' }}>
                      {modalType === 'add' ? 'Password' : 'New Password (Optional)'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'} placeholder={modalType === 'add' ? '••••••••' : 'Leave blank to keep same'}
                        value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                        autoComplete="new-password"
                        style={{ width: '100%', padding: '0.6rem 2.2rem 0.6rem 0.8rem', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', fontSize: '0.85rem', boxSizing: 'border-box', background: 'white' }}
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

              <button
                type="submit"
                style={{
                  background: '#fbbf24',
                  color: '#111',
                  border: 'none',
                  padding: '0.85rem',
                  borderRadius: '50px',
                  fontWeight: '800',
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  marginTop: '0.75rem',
                  boxShadow: '0 4px 14px rgba(251, 191, 36, 0.25)',
                }}
              >
                {modalType === 'add' ? 'Create Partner Profile' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vendors;
