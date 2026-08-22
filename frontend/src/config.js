/**
 * Central Configuration for API Base URL
 * Automatically switches between Local Development and Production (Vercel -> Render)
 */
export const DEFAULT_BACKEND_URL = 'https://caldimproducts.com/transport';

const isLocalHost = typeof window !== 'undefined' && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname.startsWith('192.168.') ||
  window.location.hostname.startsWith('10.') ||
  window.location.hostname.endsWith('.local')
);

// Force local development to use the live Render backend for testing mobile app sync
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || DEFAULT_BACKEND_URL;

if (typeof window !== 'undefined') {
  window.API_BASE_URL = API_BASE_URL;
}
