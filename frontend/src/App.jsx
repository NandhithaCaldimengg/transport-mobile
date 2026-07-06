import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import DestinationCTA from './components/DestinationCTA';
import AppPromo from './components/AppPromo';
import Footer from './components/Footer';
import Bookings from './pages/Bookings';
import Billing from './pages/Billing';

function App() {
  return (
    <Router>
      <div className="app-container">
        <Header />
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
          <DestinationCTA />
        </div>
        
        <Routes>
          <Route path="/" element={<Navigate to="/bookings" replace />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/profile" element={<div className="page-container"><h2>Profile (Coming Soon)</h2></div>} />
        </Routes>
        
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
          <AppPromo />
        </div>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
