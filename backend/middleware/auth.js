const jwt = require('jsonwebtoken');
const { tenantStorage, registerActiveTenant, unregisterActiveTenant } = require('../config/db');
const mongoose = require('mongoose');

const tenantMiddleware = async (req, res, next) => {
  let tenantId = req.headers['x-tenant-id'] || req.query.tenant || '';
  
  if (!tenantId) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
      try {
        const decoded = jwt.decode(token);
        if (decoded && decoded.tenantId) {
          tenantId = decoded.tenantId;
        }
      } catch (err) {
        // ignore decoding errors
      }
    }
  }

  const cleanTenant = (tenantId || '').toLowerCase().trim();
  const reqPath = req.path || '';

  const publicRoutes = [
    '/',
    '/api/health',
    '/api/login',
    '/api/configurations',
    '/api/platform-settings',
    '/api/transport-settings',
    '/api/vehicle-categories'
  ];

  const isPublic = publicRoutes.includes(reqPath) || reqPath.startsWith('/api/user-role/');

  if (!isPublic) {
    if (!cleanTenant || cleanTenant === 'default') {
      return res.status(400).json({ success: false, error: 'Bad Request: Missing or invalid tenant context.' });
    }

    try {
      if (mongoose.connection.readyState !== 1) {
        await new Promise(resolve => mongoose.connection.once('connected', resolve));
      }
      const emsDb = mongoose.connection.useDb('ems_new');
      const org = await emsDb.db.collection('organizations').findOne({ tenantId: cleanTenant });
      if (!org) {
        unregisterActiveTenant(cleanTenant);
        return res.status(403).json({ success: false, error: 'Forbidden: Tenant has been deleted or is invalid.' });
      } else {
        registerActiveTenant(cleanTenant);
      }
    } catch (dbErr) {
      console.error('Failed to validate tenant in transport middleware:', dbErr);
    }
  }

  req.emsTenantId = cleanTenant;
  tenantStorage.run({ emsTenantId: req.emsTenantId }, () => {
    next();
  });
};

const authenticateToken = (req, res, next) => {
  const publicRoutes = [
    '/',
    '/api/health',
    '/api/login',
    '/api/configurations',
    '/api/platform-settings',
    '/api/transport-settings',
    '/api/vehicle-categories'
  ];
  if (publicRoutes.includes(req.path) || req.path.startsWith('/api/user-role/')) {
    return next();
  }

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'zoho_clone_secret_key_2026', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    
    // Strict Tenant Isolation validation
    const requestedTenant = req.emsTenantId || '';
    const userTenant = user.tenantId || '';
    
    const isSuperAdmin = ['superadmin', 'admin'].includes(String(user.role).toLowerCase());
    
    if (!isSuperAdmin && requestedTenant && requestedTenant.toLowerCase().trim() !== userTenant.toLowerCase().trim()) {
      return res.status(403).json({ error: 'Access Denied: Tenant isolation breach' });
    }

    // Always re-bind the tenant connection storage context here, 
    // because jwt.verify's async callback loses the AsyncLocalStorage context!
    req.emsTenantId = requestedTenant || userTenant;
    tenantStorage.run({ emsTenantId: req.emsTenantId }, () => {
      req.user = user;
      next();
    });
  });
};

module.exports = { tenantMiddleware, authenticateToken };
