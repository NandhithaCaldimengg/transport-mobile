import React, { useRef, useState, useEffect } from 'react';
import { Plus, Trash2, ChevronRight, ChevronLeft, Car, X, AlertCircle, Loader } from 'lucide-react';

const API = `${window.API_BASE_URL || 'http://localhost:5004'}/api/vehicles`;
const CATEGORIES_API = `${window.API_BASE_URL || 'http://localhost:5004'}/api/vehicle-categories`;

const DEFAULT_CATEGORIES = ['Cabs', 'Shuttles', 'Buses', 'Other'];



// ── Horizontal scrollable row ──────────────────────────────────────
const CategoryRow = ({ category, vehicles, isVendor, onDelete }) => {
  const scrollRef = useRef(null);
  const [showLeft, setShowLeft]   = useState(false);
  const [showRight, setShowRight] = useState(false);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setShowLeft(scrollLeft > 0);
    setShowRight(scrollLeft < scrollWidth - clientWidth - 1);
  };

  useEffect(() => {
    handleScroll();
    window.addEventListener('resize', handleScroll);
    return () => window.removeEventListener('resize', handleScroll);
  }, [vehicles]);

  const scroll = (dir) => scrollRef.current?.scrollBy({ left: dir === 'left' ? -300 : 300, behavior: 'smooth' });

  if (!vehicles.length) return null;

  return (
    <div style={{ marginBottom: '4rem' }}>
      <div style={{ marginBottom: '1.5rem', borderBottom: '2px solid var(--border-color)', paddingBottom: '1rem' }}>
        <h3 style={{ fontSize: '1.8rem', color: 'var(--primary-color)', margin: '0 0 0.5rem 0' }}>{category}</h3>
      </div>

      <div style={{ position: 'relative' }}>
        {showLeft && (
          <button onClick={() => scroll('left')} style={{ position: 'absolute', left: '-20px', top: '40%', transform: 'translateY(-50%)', zIndex: 10, background: '#e5e7eb', border: 'none', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
            <ChevronLeft size={28} color="#4b5563" />
          </button>
        )}
        {showRight && (
          <button onClick={() => scroll('right')} style={{ position: 'absolute', right: '-20px', top: '40%', transform: 'translateY(-50%)', zIndex: 10, background: '#e5e7eb', border: 'none', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
            <ChevronRight size={28} color="#4b5563" />
          </button>
        )}

        <div ref={scrollRef} onScroll={handleScroll}
          style={{ display: 'flex', overflowX: 'auto', gap: '1.5rem', paddingBottom: '1.5rem', scrollbarWidth: 'none' }}>
          <style>{`div::-webkit-scrollbar{display:none}`}</style>

          {vehicles.map((v) => (
            <div key={v._id} style={{ minWidth: '260px', flex: '0 0 auto', background: 'white', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', position: 'relative' }}>
              {/* Delete btn — vendor only, and only for DB records */}
              {isVendor && !v._id.startsWith('s') && (
                <button
                  onClick={() => onDelete(v._id)}
                  style={{ position: 'absolute', top: '8px', right: '8px', zIndex: 5, background: '#ef4444', border: 'none', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.25)' }}
                  title="Delete vehicle"
                >
                  <Trash2 size={14} color="white" />
                </button>
              )}

              <div style={{ height: '140px', width: '100%', overflow: 'hidden' }}>
                {v.image
                  ? <img src={v.image} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : <div style={{ width: '100%', height: '100%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Car size={40} color="#9ca3af" /></div>
                }
              </div>

              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ marginBottom: '0.25rem' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '700' }}>{v.name}</h4>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  {v.seats} Seats • {v.luggage} Luggage{v.plateNumber ? ` • ${v.plateNumber}` : ''}
                </span>
                <div style={{ marginBottom: '0.5rem' }}>
                  {v.gpsProvider && v.gpsDeviceId ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem', color: '#16a34a', background: '#f0fdf4', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 'bold' }}>
                      📡 GPS Active ({v.gpsProvider})
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem', color: '#6b7280', background: '#f3f4f6', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 'bold' }}>
                      🤖 Simulated GPS
                    </span>
                  )}
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.83rem', flex: 1, lineHeight: '1.4', margin: '0 0 1rem 0' }}>
                  {v.description}
                </p>
                <button style={{ width: '100%', background: 'var(--bg-dark)', color: 'white', border: 'none', padding: '0.65rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
                  Book Now <ChevronRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Add Vehicle Modal ──────────────────────────────────────────────
const makeEmptyForm = (categories) => ({ name: '', category: categories[0] || 'Cabs', description: '', seats: '', luggage: '', plateNumber: '', image: '', gpsProvider: '', gpsApiKey: '', gpsBaseUrl: '', gpsDeviceId: '' });

const AddVehicleModal = ({ onClose, onSave, saving, categories }) => {
  const [form, setForm] = useState(makeEmptyForm(categories));
  const [err, setErr]   = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr('Vehicle name is required.');
    if (!form.seats || isNaN(form.seats) || Number(form.seats) < 1) return setErr('Enter a valid seat count.');
    setErr('');
    onSave({
      ...form,
      seats:   Number(form.seats),
      luggage: Number(form.luggage || 0),
    });
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#374151' }}>{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
        placeholder={placeholder}
        style={{ padding: '0.55rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
      />
    </div>
  );

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', animation: 'fadeUp 0.25s ease' }} className="no-scrollbar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '800' }}>Add New Vehicle</h3>
          <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color="#374151" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#374151' }}>Category</label>
            <select
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              style={{ padding: '0.55rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
            >
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {field('Vehicle Name *', 'name', 'text', 'e.g. Toyota Camry')}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            {field('Seats *', 'seats', 'number', '4')}
            {field('Luggage', 'luggage', 'number', '2')}
          </div>

          {field('Plate Number', 'plateNumber', 'text', 'MH 01 AB 1234')}
          {field('Image URL', 'image', 'text', 'https://...')}

          {/* Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#374151' }}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              placeholder="Brief description of the vehicle..."
              style={{ padding: '0.55rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', resize: 'vertical', outline: 'none' }}
            />
          </div>

          {/* GPS Config section */}
          <div style={{ marginTop: '0.5rem', borderTop: '1px solid #e5e7eb', paddingTop: '0.75rem' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: '#111827', fontWeight: '800' }}>GPS Tracking Configuration</h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '700', color: '#374151' }}>GPS Provider</label>
                <select
                  value={form.gpsProvider}
                  onChange={(e) => set('gpsProvider', e.target.value)}
                  style={{ padding: '0.55rem 0.75rem', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.9rem', outline: 'none' }}
                >
                  <option value="">No GPS Integration (Simulated)</option>
                  <option value="FleetX">FleetX</option>
                  <option value="LocoNav">LocoNav</option>
                  <option value="Wialon">Wialon</option>
                  <option value="Geotab">Geotab</option>
                  <option value="Custom">Custom REST API</option>
                </select>
              </div>
              {field('GPS Device ID', 'gpsDeviceId', 'text', 'e.g. DEV-12938')}
            </div>

            {form.gpsProvider && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {field('GPS API Key / Token', 'gpsApiKey', 'text', 'Enter authentication secret')}
                {field('Base API URL (Optional)', 'gpsBaseUrl', 'text', 'e.g. https://api.loconav.com')}
              </div>
            )}
          </div>

          {err && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444', fontSize: '0.85rem', background: '#fef2f2', padding: '0.6rem 0.8rem', borderRadius: '8px' }}>
              <AlertCircle size={15} /> {err}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            style={{ background: '#111827', color: 'white', border: 'none', borderRadius: '10px', padding: '0.75rem', fontWeight: '700', fontSize: '0.95rem', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: saving ? 0.7 : 1 }}
          >
            {saving ? <><Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> Saving...</> : <><Plus size={16} /> Add Vehicle</>}
          </button>
        </form>
      </div>
      <style>{`
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
        @keyframes spin { to{transform:rotate(360deg)} }
      `}</style>
    </div>
  );
};

// ── Main Vehicles page ─────────────────────────────────────────────
const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // id to confirm delete

  const isVendor  = sessionStorage.getItem('calRideUserRole') === 'vendor';
  const isDriver  = sessionStorage.getItem('calRideUserRole') === 'driver';
  const vendorId  = isDriver 
    ? (sessionStorage.getItem('calRideDriverVendorId') || '')
    : (sessionStorage.getItem('calRideVendorId') || '');

  // ── Fetch vehicles from DB ─────────────────────────────────────
  const fetchVehicles = async () => {
    setLoading(true);
    try {
      // Vendors and drivers see only their own vehicles; employees see all
      const url = (isVendor || isDriver) && vendorId ? `${API}?vendorId=${vendorId}` : API;
      const res  = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setVehicles(data);
      } else {
        setVehicles([]);
      }
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch categories from DB ───────────────────────────────────
  const fetchCategories = async () => {
    try {
      const res = await fetch(CATEGORIES_API);
      const data = await res.json();
      if (data.categories && Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
    } catch {
      setCategories(DEFAULT_CATEGORIES);
    }
  };

  useEffect(() => { fetchVehicles(); fetchCategories(); }, []);

  // ── Add vehicle ────────────────────────────────────────────────
  const handleAdd = async (formData) => {
    setSaving(true);
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, vendorId: vendorId || undefined }),
      });
      if (!res.ok) throw new Error();
      setShowModal(false);
      fetchVehicles();
    } catch {
      alert('Failed to add vehicle. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete vehicle ─────────────────────────────────────────────
  const handleDelete = async (id) => {
    try {
      await fetch(`${API}/${id}`, { method: 'DELETE' });
      fetchVehicles();
    } catch {
      alert('Failed to delete vehicle.');
    } finally {
      setDeleteConfirm(null);
    }
  };

  // ── Group by category ─────────────────────────────────────────
  // Group by fetched categories; also include vehicles with unknown categories
  const grouped = (() => {
    const result = [];
    const knownCats = new Set(categories);
    categories.forEach((cat) => {
      const list = vehicles.filter((v) => v.category === cat);
      if (list.length) result.push({ category: cat, vehicles: list });
    });
    // vehicles with a category not in the list (e.g. old data)
    const others = vehicles.filter((v) => !knownCats.has(v.category));
    if (others.length) result.push({ category: 'Other', vehicles: others });
    return result;
  })();

  return (
    <div className="page-container">
      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0 }}>Our Fleet</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginTop: '0.5rem' }}>
            {isVendor ? 'Manage your vehicles — add or remove from your fleet.' : 'Explore our range of vehicles designed for all your travel needs.'}
          </p>
        </div>

        {/* Add Vehicle button — vendor only */}
        {isVendor && (
          <button
            onClick={() => setShowModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#111827', color: 'white', border: 'none', padding: '0.7rem 1.4rem', borderRadius: '10px', fontWeight: '700', fontSize: '0.9rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
          >
            <Plus size={17} /> Add Vehicle
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <Loader size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
          <p>Loading fleet...</p>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      )}

      {/* Vehicle rows by category */}
      {!loading && grouped.map(({ category, vehicles: list }) => (
        <CategoryRow
          key={category}
          category={category}
          vehicles={list}
          isVendor={isVendor}
          onDelete={(id) => setDeleteConfirm(id)}
        />
      ))}

      {/* Add Vehicle Modal */}
      {showModal && <AddVehicleModal onClose={() => setShowModal(false)} onSave={handleAdd} saving={saving} categories={categories} />}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '2rem', maxWidth: '380px', width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', background: '#fef2f2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Trash2 size={22} color="#ef4444" />
            </div>
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>Delete Vehicle?</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0 0 1.5rem' }}>
              This will remove the vehicle from your fleet. This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setDeleteConfirm(null)} style={{ flex: 1, padding: '0.65rem', border: '1px solid #e5e7eb', borderRadius: '8px', background: 'white', cursor: 'pointer', fontWeight: '600' }}>
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirm)} style={{ flex: 1, padding: '0.65rem', border: 'none', borderRadius: '8px', background: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: '700' }}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vehicles;
