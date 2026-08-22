require('dotenv').config({ override: true });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectDB } = require('./config/db');
const { tenantMiddleware, authenticateToken } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5002;

// Connect to MongoDB
connectDB();

app.use(helmet());

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5180',
  'https://caldimproducts.com',
  
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1 || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// ═══════════════════════════════════════════════════════════════════
// Ultra-fast in-process GET response cache middleware
// Serves cached responses in <5ms, bypassing MongoDB on repeated calls
// ═══════════════════════════════════════════════════════════════════
const _responseCache = new Map();
const _CACHE_TTL = {
  default: 30000,       // 30s default
  // Per-path overrides (matched by URL ending)
  menu: 600000,         // 10min
  settings: 300000,     // 5min
  config: 300000,       // 5min
  'platform-config': 300000,
  profile: 120000,      // 2min
  vendors: 60000,       // 1min
  food: 30000,
  orders: 30000,
  notifications: 30000,
  announcements: 60000,
  bookings: 30000,
  routes: 60000,
  vehicles: 60000,
  drivers: 60000,
  dashboard: 30000,
  stats: 30000,
};

function _getTTL(url) {
  const path = url.split('?')[0];
  const seg = path.split('/').pop() || '';
  return _CACHE_TTL[seg] || _CACHE_TTL.default;
}

const _cacheMiddleware = (req, res, next) => {
  if (req.method !== 'GET') {
    // On mutations: clear related cache entries for this tenant
    const tenantId = req.user?.tenantId || req.headers['x-tenant-id'] || 'global';
    const prefix = tenantId + '::';
    for (const key of _responseCache.keys()) {
      if (key.startsWith(prefix)) _responseCache.delete(key);
    }
    return next();
  }

  // Extract tenantId from JWT without full verification (fast)
  let tenantId = req.headers['x-tenant-id'] || 'global';
  try {
    const auth = req.headers['authorization'] || '';
    if (auth.startsWith('Bearer ')) {
      const payload = JSON.parse(Buffer.from(auth.split('.')[1], 'base64').toString('utf8'));
      tenantId = payload.tenantId || payload.organizationName || payload.id || 'global';
    }
  } catch (_) {}

  const cacheKey = tenantId + '::' + req.url.split('?')[0];
  const ttl = _getTTL(req.url);
  const cached = _responseCache.get(cacheKey);

  if (cached && Date.now() - cached.ts < ttl) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('ETag', cached.etag);
    res.setHeader('Cache-Control', 'private, max-age=' + Math.floor(ttl / 1000));
    return res.status(200).send(cached.payload);
  }

  // Intercept the response to cache it
  const origJson = res.json.bind(res);
  const origSend = res.send.bind(res);

  function cacheAndSend(body) {
    if (res.statusCode >= 200 && res.statusCode < 400) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      const etag = '"' + require('crypto').createHash('md5').update(payload).digest('hex').slice(0, 16) + '"';
      _responseCache.set(cacheKey, { payload, etag, ts: Date.now() });
      res.setHeader('ETag', etag);
      res.setHeader('X-Cache', 'MISS');
      res.setHeader('Cache-Control', 'private, max-age=' + Math.floor(ttl / 1000));
    }
  }

  res.json = function(body) {
    cacheAndSend(body);
    return origJson(body);
  };
  res.send = function(body) {
    if (typeof body === 'object' || (typeof body === 'string' && body.startsWith('{'))) {
      cacheAndSend(body);
    }
    return origSend(body);
  };

  next();
};

// Cleanup expired entries every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of _responseCache.entries()) {
    if (now - entry.ts > 600000) _responseCache.delete(key);
  }
}, 120000);

// ── Apply cache middleware globally ──
app.use(_cacheMiddleware);

app.use(express.json());

// Rate Limiting (DDoS Protection)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per window
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Tenant context assignment middleware (Must run first to bind AsyncLocalStorage context)
app.use(tenantMiddleware);

// Global JWT authentication middleware
app.use(authenticateToken);

// Root & Health Check routes (Public)
app.get('/', (req, res) => {
  res.send('EMS Transport API is running.');
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mounted Routers (Strictly Backward Compatible Paths)
app.use('/api', require('./routes/auth'));           // /api/login, /api/user-role/:username
app.use('/api/bookings', require('./routes/bookings')); // /api/bookings/*
app.use('/api', require('./routes/billing'));        // /api/billing-addresses, /api/payment-methods
app.use('/api/vendors', require('./routes/vendors'));   // /api/vendors/*
app.use('/api/vehicles', require('./routes/vehicles')); // /api/vehicles/*
app.use('/api/drivers', require('./routes/drivers'));   // /api/drivers/*
app.use('/api/configurations', require('./routes/configurations')); // /api/configurations/*
app.use('/api/notifications', require('./routes/notifications'));   // /api/notifications/*
app.use('/api/profile', require('./routes/profile'));   // /api/profile/*
app.use('/api', require('./routes/gps'));           // /api/directions, /api/places/autocomplete
app.use('/api/support-tickets', require('./routes/support'));       // /api/support-tickets/*

// Backward compatible paths for stats, settings, clear-data, and vehicle categories
const { getVehicleCategories } = require('./controllers/vehicleController');
const {
  getDashboardStats,
  getPlatformSettings,
  getTransportSettings,
  clearOrganizationData
} = require('./controllers/configController');

app.get('/api/dashboard/stats', getDashboardStats);
app.get('/api/platform-settings', getPlatformSettings);
app.get('/api/transport-settings', getTransportSettings);
app.post('/api/clear-data', clearOrganizationData);
app.get('/api/vehicle-categories', getVehicleCategories);

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;