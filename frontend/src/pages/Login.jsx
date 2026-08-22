import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Car, Eye, EyeOff, AlertCircle, Building } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tenant, setTenant] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // First try to authenticate against vendor/driver credentials on the backend
      const response = await fetch(`${window.API_BASE_URL || 'https://ems-transport.onrender.com'}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
          tenant: tenant.trim() || undefined
        })
      });

      const data = await response.json();

      if (response.ok && data.success && data.user) {
        sessionStorage.setItem('calRideUser', data.user.email || data.user.name);
        sessionStorage.setItem('calRideUserName', data.user.name);
        sessionStorage.setItem('calRideUserRole', data.user.role);
        sessionStorage.setItem('calRideVendorId', data.user.id);
        if (data.user.tenantId) {
          sessionStorage.setItem('calRideUserTenant', data.user.tenantId);
        } else if (tenant.trim()) {
          sessionStorage.setItem('calRideUserTenant', tenant.trim());
        } else {
          sessionStorage.removeItem('calRideUserTenant');
        }

        if (data.user.role === 'driver' && data.user.vendorId) {
          sessionStorage.setItem('calRideDriverVendorId', data.user.vendorId);
        } else {
          sessionStorage.removeItem('calRideDriverVendorId');
        }
        if (data.user.email) {
          sessionStorage.setItem('calRideUserEmail', data.user.email);
        }
        navigate('/');
      } else {
        throw new Error(data.error || 'Invalid username or password');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container" style={{
      display: 'flex',
      minHeight: '100vh',
      background: '#f9fafb',
      boxSizing: 'border-box',
    }}>
      {/* Left side: Second Image Banner (Black Mockups Card) */}
      <div className="login-banner" style={{
        flex: 1,
        background: '#000000',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '6rem 8rem',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Background glow */}
        <div style={{
          position: 'absolute',
          top: '-10%',
          right: '-10%',
          width: '550px',
          height: '550px',
          borderRadius: '50%',
          background: 'rgba(251, 191, 36, 0.18)',
          filter: 'blur(120px)',
          pointerEvents: 'none'
        }} />

        <div style={{ zIndex: 2 }}>
          <h2 style={{ fontSize: '4.8rem', fontWeight: '900', marginBottom: '1.25rem', fontFamily: '"Outfit", sans-serif', letterSpacing: '-1.5px', lineHeight: '1.05' }}>
            Take it <span style={{ color: '#fbbf24' }}>easy!</span>
          </h2>
          <p style={{ fontSize: '1.45rem', color: '#a0aec0', marginBottom: '2.5rem', lineHeight: '1.6', maxWidth: '580px' }}>
            Book, track and manage all your rides effortlessly with onemile.
          </p>

          {/* Features checkmarks to fill the empty spacing */}
          <div style={{ display: 'flex', gap: '2.5rem', marginBottom: '3.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#cbd5e1', fontSize: '1.05rem', fontWeight: '500' }}>
              <span style={{ fontSize: '1.25rem' }}>⚡</span> Real-time Tracking
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#cbd5e1', fontSize: '1.05rem', fontWeight: '500' }}>
              <span style={{ fontSize: '1.25rem' }}>🛡️</span> Safe & Reliable
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#cbd5e1', fontSize: '1.05rem', fontWeight: '500' }}>
              <span style={{ fontSize: '1.25rem' }}>⏱️</span> Timely Arrivals
            </div>
          </div>

          <div style={{ display: 'flex', gap: '3.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* QR Code */}
            <div style={{
              background: '#111111',
              border: '1px solid #222222',
              borderRadius: '24px',
              padding: '1.5rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '180px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '0.75rem', letterSpacing: '0.5px' }}>Scan to open</span>
              <img src="/qr_code.png" alt="QR Code" style={{ width: '120px', height: '120px', borderRadius: '12px' }} />
            </div>

            {/* Mobile Mockups */}
            <div style={{ display: 'flex' }}>
              <img src="/mockups.png?v=7" alt="Phone App Mockup" style={{ height: '380px', objectFit: 'contain' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Login Form */}
      <div className="login-form-wrapper" style={{
        width: '50%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '4rem 3rem',
        position: 'relative',
        boxSizing: 'border-box',
        background: 'radial-gradient(circle at 80% 20%, rgba(251, 191, 36, 0.06) 0%, #ffffff 80%)'
      }}>
        <div className="login-card" style={{
          background: 'var(--card-bg, #ffffff)',
          border: '1px solid var(--border-color, #e5e7eb)',
          borderRadius: '28px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.05)',
          width: '100%',
          maxWidth: '480px',
          padding: '3.5rem 3rem',
          boxSizing: 'border-box',
        }}>
          {/* Brand/Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '56px',
              height: '56px',
              background: '#fffbeb',
              borderRadius: '16px',
              marginBottom: '1rem',
              border: '1px solid #fef3c7'
            }}>
              <Car size={28} color="#d97706" />
            </div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-dark, #111827)', margin: '0 0 0.5rem 0' }}>
              one<span style={{ color: '#fbbf24' }}>mile</span> Partner Portal
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted, #6b7280)', margin: 0 }}>
              Sign in to access your ride scheduling platform
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: '#fef2f2',
              border: '1px solid #fee2e2',
              color: '#dc2626',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              fontSize: '0.85rem',
              fontWeight: '600',
              marginBottom: '1.5rem',
            }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#4b5563' }}>
                Organization Name
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  required
                  placeholder="e.g. salesforce"
                  value={tenant}
                  onChange={(e) => setTenant(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem 0.85rem 2.5rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color, #e5e7eb)',
                    fontSize: '0.95rem',
                    background: '#ffffff',
                    color: 'var(--text-dark, #111827)',
                    boxSizing: 'border-box',
                    outline: 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                />
                <Building size={18} color="#9ca3af" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#4b5563' }}>
                Username or Email
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sujitha or suji"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem 0.85rem 2.5rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color, #e5e7eb)',
                    outline: 'none',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#fbbf24'}
                  onBlur={(e) => e.target.style.borderColor = 'var(--border-color, #e5e7eb)'}
                />
                <User size={18} color="#9ca3af" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '700', marginBottom: '0.5rem', color: '#4b5563' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="•••••••• (Optional for Passengers)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.85rem 2.5rem 0.85rem 2.5rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color, #e5e7eb)',
                    outline: 'none',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#fbbf24'}
                  onBlur={(e) => e.target.style.borderColor = 'var(--border-color, #e5e7eb)'}
                />
                <Lock size={18} color="#9ca3af" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.85rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} color="#9ca3af" /> : <Eye size={18} color="#9ca3af" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#fbbf24',
                color: '#111',
                border: 'none',
                padding: '1rem',
                borderRadius: '50px',
                fontWeight: '800',
                fontSize: '1rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: '0.5rem',
                opacity: loading ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(251, 191, 36, 0.3)',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
              onMouseOver={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(251, 191, 36, 0.4)';
                }
              }}
              onMouseOut={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(251, 191, 36, 0.3)';
                }
              }}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* Back option under sign in button */}
          <div style={{ textAlign: 'center', marginTop: '1.75rem', borderTop: '1px solid #f3f4f6', paddingTop: '1.25rem' }}>
            <button
              onClick={() => navigate('/')}
              style={{
                background: 'none',
                border: 'none',
                color: '#9ca3af',
                fontSize: '0.95rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => { e.currentTarget.style.color = '#4b5563'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseOut={(e) => { e.currentTarget.style.color = '#9ca3af'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
