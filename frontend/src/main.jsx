import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

window.API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:5004' 
  : `${window.location.protocol}//${window.location.hostname}:5004`;

// Apply dark mode on application startup
if (localStorage.getItem('calRideDarkMode') === 'true') {
  document.body.classList.add('dark-mode');
} else {
  document.body.classList.remove('dark-mode');
}

// Clean up any stale auth keys that used to be stored in localStorage.
// Auth is now stored in sessionStorage (clears when tab/browser closes).
['calRideUser', 'calRideUserRole', 'calRideVendorId', 'calRideDriverVendorId', 'calRideUserEmail', 'calRidePhoto'].forEach(
  (key) => localStorage.removeItem(key)
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
