require('dotenv').config({ override: true });
const express = require('express');
// Trigger restart again
// Trigger restart
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectDB } = require('./config/db');
const { tenantMiddleware, authenticateToken } = require('./middleware/auth');

const app = express();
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
