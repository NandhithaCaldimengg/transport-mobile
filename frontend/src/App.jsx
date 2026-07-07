import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Header from './components/Header';
import DestinationCTA from './components/DestinationCTA';
import AppPromo from './components/AppPromo';
import Footer from './components/Footer';
import Bookings from './pages/Bookings';
import Billing from './pages/Billing';
import Landing from './pages/Landing';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Vehicles from './pages/Vehicles';
import OneMile from './pages/OneMile';

const AppContent = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const userFromUrl = params.get('user');
  const storedUser = localStorage.getItem('calRideUser');
  
  const isLoggedIn = Boolean(userFromUrl || storedUser);

  if (location.pathname === '/') {
    if (isLoggedIn) {
      return <Navigate to={`/bookings${location.search}`} replace />;
    } else {
      return (
        <Routes>
          <Route path="/" element={<Landing />} />
        </Routes>
      );
    }
  }

  return (
    <div className="app-container">
      <Header />
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1rem 2rem 0 2rem' }}>
        <DestinationCTA />
      </div>
      
      <Routes>
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/onemile" element={<OneMile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 2rem' }}>
        <AppPromo />
      </div>
      <Footer />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
