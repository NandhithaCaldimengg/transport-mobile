import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

window.API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:5004' 
  : `${window.location.protocol}//${window.location.hostname}:5004`;

// Intercept all fetch requests to inject the current organization's tenant ID
const originalFetch = window.fetch;
window.fetch = function(url, options = {}) {
  const isBackend = typeof url === 'string' && (url.includes('5004') || url.startsWith('/api'));
  if (isBackend) {
    const tenant = sessionStorage.getItem('calRideUserTenant');
    if (tenant) {
      if (!options.headers) {
        options.headers = {};
      }
      if (options.headers instanceof Headers) {
        options.headers.set('x-tenant-id', tenant);
      } else {
        options.headers['x-tenant-id'] = tenant;
      }
    }
  }
  return originalFetch(url, options);
};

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
