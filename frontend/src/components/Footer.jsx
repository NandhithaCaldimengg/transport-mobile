import React from 'react';
import { Car } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Car size={24} color="var(--bg-dark)" style={{ color: 'var(--accent-yellow)' }} /> CALRIDE
      </div>
      <p className="footer-copyright">
        2026 &copy; CALRIDE&trade; | All rights reserved | IT05304190878 | D.D.S. n&deg; 3451S7 | SEC-003
      </p>
    </footer>
  );
};

export default Footer;
