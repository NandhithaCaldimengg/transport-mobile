import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const baseUrl = window.API_BASE_URL || 'https://ems-transport.onrender.com';
        const res = await fetch(`${baseUrl}/api/platform-settings`);
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch (e) {
        console.error('Failed to fetch platform settings for footer:', e);
      }
    };
    fetchSettings();
  }, []);

  return (
    <footer id="help-section" style={{
      background: '#090a0f',
      color: '#9ca3af',
      padding: '4rem 2rem 2rem 2rem',
      borderTop: '1px solid #1f2937',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '3rem',
        marginBottom: '3rem'
      }}>
        {/* Logo and About */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ fontWeight: 'bold', fontSize: '1.5rem', color: 'white', letterSpacing: '-0.5px' }}>
            one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
          </div>
          <p style={{ fontSize: '0.88rem', lineHeight: '1.6' }}>
            Providing premium worldwide airport transfers and short-distance transport solutions. Committed to comfort, safety, and reliability.
          </p>
          {/* Social Icons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <a href="#" style={{ color: '#9ca3af', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fbbf24'} onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
            </a>
            <a href="#" style={{ color: '#9ca3af', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fbbf24'} onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
            </a>
            <a href="#" style={{ color: '#9ca3af', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fbbf24'} onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
            <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" style={{ color: '#9ca3af', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = '#fbbf24'} onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
            </a>
          </div>
        </div>

        {/* Contact Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h4 style={{ color: 'white', fontSize: '1rem', fontWeight: '700', margin: 0 }}>Contact Us</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Mail size={16} color="#fbbf24" />
              <span>{settings?.contactUsEmail || 'support@calems.com'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Phone size={16} color="#fbbf24" />
              <span>{settings?.contactPhone || '+1 (800) 555-0199'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'start', gap: '0.75rem' }}>
              <MapPin size={16} color="#fbbf24" style={{ marginTop: '2px', flexShrink: 0 }} />
              <span style={{ whiteSpace: 'pre-line' }}>{settings?.contactAddress || '123 EMS Boulevard, Suite 500\nSan Francisco, CA 94105'}</span>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h4 style={{ color: 'white', fontSize: '1rem', fontWeight: '700', margin: 0 }}>Help & Support</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
            <span>Help Center</span>
            <span>Safety Guidelines</span>
            <span>Terms of Service</span>
            <span>Privacy Policy</span>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        borderTop: '1px solid #1f2937',
        paddingTop: '2rem',
        textAlign: 'center',
        fontSize: '0.78rem',
        color: '#6b7280',
        lineHeight: '1.5'
      }}>
        2026&copy; CALDIM ENGINEERING PRIVATE LIMITED  | All rights reserved |
      </div>
    </footer>
  );
};

export default Footer;
