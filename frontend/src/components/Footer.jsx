import React from 'react';
import { Car } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', fontSize: '1.5rem', color: 'var(--text-dark)', letterSpacing: '-0.5px' }}>
        one<span style={{ color: 'var(--accent-yellow)' }}>mile</span>
      </div>
      <p className="footer-copyright">
        2026 &copy; onemile&trade; | All rights reserved | IT05304190878 | D.D.S. n&deg; 3451S7 | SEC-003
      </p>
    </footer>
  );
};

export default Footer;
