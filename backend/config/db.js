const mongoose = require('mongoose');
mongoose.set('autoIndex', false);
mongoose.plugin((schema) => {
  schema.set('autoIndex', false);
});
const { AsyncLocalStorage } = require('async_hooks');

const tenantStorage = new AsyncLocalStorage();

const activeTenantsCache = new Set();

const registerActiveTenant = (tenantId) => {
  if (tenantId) activeTenantsCache.add(tenantId.toLowerCase().trim());
};

const unregisterActiveTenant = (tenantId) => {
  if (tenantId) activeTenantsCache.delete(tenantId.toLowerCase().trim());
};

const getTenantDb = (tenantId) => {
  if (!tenantId || tenantId.toLowerCase().trim() === 'default') {
    return mongoose.connection.useDb('ems_transport', { useCache: true, autoIndex: false });
  }
  const cleanTenant = tenantId.toLowerCase().trim();
  if (activeTenantsCache.size > 0 && !activeTenantsCache.has(cleanTenant)) {
    throw new Error(`Database access denied: Tenant ${cleanTenant} is invalid or deleted.`);
  }
  const dbName = `ems_transport_${cleanTenant}`;
  return mongoose.connection.useDb(dbName, { useCache: true, autoIndex: false });
};

const originalModel = mongoose.model.bind(mongoose);

function createModelProxy(modelName, defaultModel) {
  return new Proxy(defaultModel, {
    construct(target, args, newTarget) {
      const store = tenantStorage.getStore();
      const tenantId = store ? store.emsTenantId : null;
      if (tenantId) {
        const tenantDb = getTenantDb(tenantId);
        const TenantModel = tenantDb.models[modelName] || tenantDb.model(modelName, defaultModel.schema);
        return Reflect.construct(TenantModel, args, newTarget);
      }
      return Reflect.construct(defaultModel, args, newTarget);
    },

    get(target, prop, receiver) {
      const store = tenantStorage.getStore();
      const tenantId = store ? store.emsTenantId : null;
      if (tenantId) {
        const tenantDb = getTenantDb(tenantId);
        const TenantModel = tenantDb.models[modelName] || tenantDb.model(modelName, defaultModel.schema);
        const value = Reflect.get(TenantModel, prop);
        if (typeof value === 'function') {
          return value.bind(TenantModel);
        }
        return value;
      }

      const value = Reflect.get(defaultModel, prop);
      if (typeof value === 'function') {
        return value.bind(defaultModel);
      }
      return value;
    }
  });
}

// Override mongoose.model to apply the proxy dynamically
mongoose.model = function(name, schema, collection) {
  if (arguments.length === 1 || (arguments.length === 2 && !schema)) {
    const defaultModel = originalModel(name);
    return createModelProxy(name, defaultModel);
  }
  const defaultModel = originalModel(name, schema, collection);
  return createModelProxy(name, defaultModel);
};

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB (ems_new)');

    // Seed active tenants cache
    try {
      const emsDb = mongoose.connection.useDb('ems_new');
      const orgs = await emsDb.db.collection('organizations').find({}).toArray();
      orgs.forEach(org => {
        if (org.tenantId) registerActiveTenant(org.tenantId);
      });
      console.log(`[TENANT CACHE] Seeded ${orgs.length} active tenants in transport DB wrapper.`);
    } catch (cacheErr) {
      console.error('[TENANT CACHE] Failed to seed active tenants:', cacheErr);
    }
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
};

module.exports = { connectDB, tenantStorage, getTenantDb, registerActiveTenant, unregisterActiveTenant };
