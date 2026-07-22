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
                {v.price > 0 && (
                  <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#059669', marginBottom: '0.3rem' }}>
                    ${v.price} / ride
                  </span>
                )}
                <div style={{ marginBottom: '0.5rem', display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.65rem', color: '#1e40af', background: '#eff6ff', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 'bold' }}>
                    Custom Seating Configured
                  </span>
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
const makeEmptyForm = (categories) => ({
  name: '', category: categories[0] || 'Cabs', description: '', seats: 4, luggage: 2, price: '', plateNumber: '', image: '',
  customSeats: []
});

const AddVehicleModal = ({ onClose, onSave, saving, categories }) => {
  const [form, setForm] = useState(makeEmptyForm(categories));
  const [err, setErr]   = useState('');

  const [seatLabel, setSeatLabel] = useState('');
  const [seatRow, setSeatRow]     = useState('Row 1');
  const [seatPos, setSeatPos]     = useState('Left');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleAddCustomSeat = () => {
    if (!seatLabel.trim()) return;
    const newSeatObj = {
      id: String(Date.now()),
      label: seatLabel.trim(),
      row: seatRow.trim() || 'Row 1',
      position: seatPos
    };
    const updated = [...(form.customSeats || []), newSeatObj];
    set('customSeats', updated);
    set('seats', updated.length);
    setSeatLabel('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr('Vehicle name is required.');
    setErr('');
    onSave({
      ...form,
      seats:   (form.customSeats || []).length || Number(form.seats || 0),
      luggage: Number(form.luggage || 0),
      price:   Number(form.price || 0),
    });
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      <label style={{ fontSize: '0.82rem', fontWeight: '700', color: '#374151' }}>{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
        placeholder={placeholder}
        style={{ padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '10px', fontSize: '0.9rem', outline: 'none' }}
      />
    </div>
  );

  // Extract unique rows present in customSeats
  const customRows = Array.from(new Set((form.customSeats || []).map(s => s.row)));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '760px', maxHeight: '90vh', overflowY: 'auto', padding: '2.5rem', boxShadow: '0 25px 70px rgba(0,0,0,0.3)', animation: 'fadeUp 0.25s ease' }} className="no-scrollbar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid #f3f4f6', paddingBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: '#111827' }}>Add New Vehicle</h3>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.85rem', color: '#6b7280' }}>Enter vehicle details and create your custom seating layout step by step.</p>
          </div>
          <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', borderRadius: '50%', width: '36px', height: '36px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} color="#374151" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: '700', color: '#374151' }}>Category</label>
            <select
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              style={{ padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '10px', fontSize: '0.9rem', outline: 'none' }}
            >
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>

          {field('Vehicle Name *', 'name', 'text', 'e.g. Toyota Camry / Shuttle Bus')}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: '700', color: '#374151' }}>Total Seats</label>
              <input
                type="number"
                disabled={(form.customSeats || []).length > 0}
                value={(form.customSeats || []).length || form.seats}
                onChange={(e) => set('seats', Math.max(1, Number(e.target.value)))}
                style={{
                  padding: '0.65rem 0.85rem',
                  border: '1px solid #cbd5e1',
                  borderRadius: '10px',
                  fontSize: '0.9rem',
                  outline: 'none',
                  background: (form.customSeats || []).length > 0 ? '#f9fafb' : '#ffffff',
                  fontWeight: '800',
                  color: '#2563eb'
                }}
              />
            </div>
            {field('Luggage Capacity', 'luggage', 'number', '2')}
          </div>

          {field('Plate Number', 'plateNumber', 'text', 'MH 01 AB 1234')}
          {field('Image URL', 'image', 'text', 'https://...')}

          {/* Description */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: '700', color: '#374151' }}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              placeholder="Brief description of the vehicle..."
              style={{ padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '10px', fontSize: '0.9rem', resize: 'vertical', outline: 'none' }}
            />
          </div>

          {/* Seat Layout Creator Section */}
          <div style={{ marginTop: '0.75rem', borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#111827', fontWeight: '800' }}>
              Seat Layout
            </h4>

            {/* Input Form for adding individual seat */}
            <div style={{ background: '#f9fafb', padding: '1rem', borderRadius: '12px', border: '1px solid #e5e7eb', marginBottom: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1.5fr auto', gap: '0.75rem', alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '0.25rem' }}>Seat Number</label>
                  <input
                    type="text"
                    value={seatLabel}
                    onChange={(e) => setSeatLabel(e.target.value)}
                    placeholder="e.g. 01, 02"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', outline: 'none', background: 'white' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '0.25rem' }}>Row</label>
                  <input
                    type="text"
                    value={seatRow}
                    onChange={(e) => setSeatRow(e.target.value)}
                    placeholder="e.g. Row 1, Row 2"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', outline: 'none', background: 'white' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#374151', display: 'block', marginBottom: '0.25rem' }}>Position</label>
                  <select
                    value={seatPos}
                    onChange={(e) => setSeatPos(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', outline: 'none', background: 'white' }}
                  >
                    <option value="Left">Left</option>
                    <option value="Center">Center</option>
                    <option value="Right">Right</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddCustomSeat}
                  style={{ background: '#374151', color: 'white', border: 'none', padding: '0.6rem 1.1rem', borderRadius: '8px', fontSize: '0.88rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  + Add Seat
                </button>
              </div>
            </div>

            {/* SEATING BLUEPRINT BOX */}
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e5e7eb',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '800', color: '#111827' }}>Vehicle Seating</span>
                <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#4b5563', background: '#f3f4f6', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                  Total: {(form.customSeats || []).length} Seats
                </span>
              </div>



              {/* Column Headers */}
              <div style={{ display: 'grid', gridTemplateColumns: '70px repeat(3, minmax(80px, 110px))', gap: '0.85rem', fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                <div>Row</div>
                <div>Left</div>
                <div>Center</div>
                <div>Right</div>
              </div>

              {/* Seats Layout Structure */}
              {(!form.customSeats || form.customSeats.length === 0) ? (
                <div style={{ padding: '1.25rem 1rem', background: '#fafafa', borderRadius: '10px', color: '#94a3b8', fontSize: '0.85rem' }}>
                  {/* Fixed Driver Seat on Right side in Empty Floorplan */}
                  <div style={{ display: 'grid', gridTemplateColumns: '70px repeat(3, minmax(80px, 110px))', gap: '0.85rem', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#475569' }}>Row 1</div>
                    <div />
                    <div />
                    <div style={{ minHeight: '36px', display: 'flex', alignItems: 'center' }}>
                      <div style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.35rem 0.65rem', display: 'inline-flex', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#334155' }}>Driver</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: '0.85rem', fontSize: '0.78rem', color: '#94a3b8' }}>
                    Enter seat details above to add passenger seats.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {customRows.map((r, rIdx) => {
                    const rowSeats = (form.customSeats || []).filter(s => s.row === r);
                    const isFirstRow = rIdx === 0;
                    return (
                      <div key={r} style={{ display: 'grid', gridTemplateColumns: '70px repeat(3, minmax(80px, 110px))', gap: '0.85rem', alignItems: 'center' }}>
                        {/* Row Label on the side */}
                        <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#475569' }}>{r}</div>

                        {/* Left, Center, Right columns */}
                        {['Left', 'Center', 'Right'].map((pos) => {
                          const posSeats = rowSeats.filter(s => s.position === pos);
                          const isDriverPos = isFirstRow && pos === 'Right';
                          return (
                            <div key={pos} style={{ minHeight: '36px', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                              {isDriverPos && (
                                <div title="Driver Seat (Fixed)" style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.35rem 0.65rem', display: 'inline-flex', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#334155' }}>Driver</span>
                                </div>
                              )}
                              {posSeats.map((s) => (
                                <div
                                  key={s.id}
                                  title={`Seat ${s.label}`}
                                  style={{
                                    background: '#ffffff',
                                    border: '1px solid #cbd5e1',
                                    borderRadius: '8px',
                                    padding: '0.35rem 0.65rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    position: 'relative',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                                  }}
                                >
                                  <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#374151' }}>{s.label}</span>

                                  {/* Small Cancel ✕ Badge at Top Right Corner */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const filtered = (form.customSeats || []).filter(x => x.id !== s.id);
                                      set('customSeats', filtered);
                                      set('seats', filtered.length);
                                    }}
                                    style={{
                                      position: 'absolute',
                                      top: '-6px',
                                      right: '-6px',
                                      background: '#9ca3af',
                                      color: 'white',
                                      border: 'none',
                                      borderRadius: '50%',
                                      width: '15px',
                                      height: '15px',
                                      fontSize: '9px',
                                      fontWeight: 'bold',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer',
                                      padding: 0,
                                      boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                                      transition: 'background 0.15s'
                                    }}
                                    onMouseOver={(e) => e.currentTarget.style.background = '#6b7280'}
                                    onMouseOut={(e) => e.currentTarget.style.background = '#9ca3af'}
                                    title="Remove Seat"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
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
