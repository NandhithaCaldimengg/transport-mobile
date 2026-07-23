import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

const PlaceAutocomplete = ({ placeholder, value, onChange, required }) => {
  const [inputValue, setInputValue] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const containerRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Sync internal input value if parent prop changes (e.g. form reset)
  useEffect(() => {
    setInputValue(value || '');
  }, [value]);

  // Click outside to close suggestion dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch suggestions with 400ms debounce
  const fetchSuggestions = (query) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/places/autocomplete?query=${encodeURIComponent(query.trim())}`);
        if (!response.ok) {
          throw new Error('Failed to fetch suggestions');
        }
        const data = await response.json();
        setSuggestions(data);
        setIsOpen(true);
      } catch (err) {
        console.error(err);
        setError('Failed to load places');
      } finally {
        setIsLoading(false);
      }
    }, 400);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputValue(val);
    // If user cleared the input, notify parent immediately
    if (!val.trim()) {
      onChange('', null);
    }
    fetchSuggestions(val);
  };

  const handleSelect = (place) => {
    setInputValue(place.display_name);
    setSuggestions([]);
    setIsOpen(false);
    // Notify parent component with selected string and details
    onChange(place.display_name, place);
  };

  // Extract primary name (before first comma) and secondary parts for cleaner travel-card presentation
  const getParsedName = (displayName) => {
    const parts = displayName.split(',');
    const primary = parts[0]?.trim() || '';
    const secondary = parts.slice(1).join(',')?.trim() || '';
    return { primary, secondary };
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          required={required}
          placeholder={placeholder}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          style={{
            width: '100%',
            padding: '0.8rem 1rem 0.8rem 2.5rem',
            borderRadius: '10px',
            border: '1px solid var(--border-color, #d1d5db)',
            outline: 'none',
            fontSize: '0.95rem',
            boxSizing: 'border-box',
            transition: 'border-color 0.2s',
          }}
          onFocusCapture={(e) => e.target.style.borderColor = '#fbbf24'}
          onBlurCapture={(e) => e.target.style.borderColor = 'var(--border-color, #d1d5db)'}
        />
        <MapPin size={18} color="#9ca3af" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
        
        {isLoading && (
          <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }}>
            <Loader2 size={16} className="animate-spin" color="#fbbf24" style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        )}
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '105%',
          left: 0,
          right: 0,
          background: 'white',
          border: '1px solid var(--border-color, #e5e7eb)',
          borderRadius: '12px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
          zIndex: 9999,
          maxHeight: '260px',
          overflowY: 'auto',
          boxSizing: 'border-box'
        }} className="no-scrollbar">
          {error ? (
            <div style={{ padding: '1rem', color: '#dc2626', fontSize: '0.85rem', textAlign: 'center' }}>
              ⚠️ {error}
            </div>
          ) : suggestions.length === 0 ? (
            <div style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.85rem', textAlign: 'center' }}>
              No locations found
            </div>
          ) : (
            suggestions.map((item) => {
              const displayName = item.display_name || item.description || '';
              const { primary, secondary } = getParsedName(displayName);
              return (
                <div
                  key={item.place_id}
                  onClick={() => {
                    const finalItem = { ...item, display_name: displayName };
                    handleSelect(finalItem);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    borderBottom: '1px solid #f3f4f6',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#f9fafb'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <MapPin size={16} color="#6b7280" style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', textAlign: 'left' }}>
                    <strong style={{ fontSize: '0.88rem', color: '#111827', fontWeight: '600' }}>{primary}</strong>
                    {secondary && (
                      <span style={{ fontSize: '0.75rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '320px' }}>
                        {secondary}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default PlaceAutocomplete;
