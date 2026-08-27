const mongoose = require('mongoose');
const Vendor = require('../models/Vendor');
const Driver = require('../models/Driver');

async function resolveAllUsersByUsernameOrEmail(username, limitTenantId = null) {
  const cleanUsername = username.trim().toLowerCase();
  const results = [];
  const cleanLimitTenant = limitTenantId ? limitTenantId.trim().toLowerCase() : null;

  if (mongoose.connection.readyState !== 1) {
    await new Promise(resolve => mongoose.connection.once('connected', resolve));
  }

  const emsDb = mongoose.connection.useDb('ems_new');
  const orgs = await emsDb.db.collection('organizations').find({}).toArray();

  for (const org of orgs) {
    if (!org.tenantId) continue;
    if (!cleanLimitTenant) {
      continue;
    }
    if (org.tenantId.toLowerCase().trim() !== cleanLimitTenant) {
      continue;
    }

    const transportDbName = `ems_transport_${org.tenantId.toLowerCase().trim()}`;
    const transportDb = mongoose.connection.useDb(transportDbName);

    const VendorModel = transportDb.models['Vendor'] || transportDb.model('Vendor', Vendor.schema);
    let vendor = await VendorModel.findOne({ username: cleanUsername });
    if (!vendor) {
      vendor = await VendorModel.findOne({ email: cleanUsername });
    }
    if (vendor) {
      results.push({ type: 'vendor', record: vendor, role: 'vendor', id: vendor._id, tenantId: org.tenantId });
    }

    const DriverModel = transportDb.models['Driver'] || transportDb.model('Driver', Driver.schema);
    let driver = await DriverModel.findOne({ username: cleanUsername });
    if (!driver) {
      driver = await DriverModel.findOne({ email: cleanUsername });
    }
    if (driver) {
      results.push({ type: 'driver', record: driver, role: 'driver', id: driver._id, vendorId: driver.vendorId, tenantId: org.tenantId });
    }
  }

  for (const org of orgs) {
    if (cleanLimitTenant && org.tenantId && org.tenantId.toLowerCase().trim() !== cleanLimitTenant) {
      continue;
    }

    if (org.ownerEmail && org.ownerEmail.toLowerCase() === cleanUsername) {
      if (!cleanLimitTenant || (org.tenantId && org.tenantId.toLowerCase().trim() === cleanLimitTenant)) {
        results.push({
          type: 'owner',
          record: org,
          role: 'Organization Owner',
          id: org._id,
          tenantId: org.tenantId
        });
      }
    }

    if (!org.tenantId) continue;
    if (!cleanLimitTenant) {
      continue;
    }
    const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(tenantDbName);

    const candidates = await tenantDb.db.collection('candidates').find({}).toArray();
    const candidate = candidates.find(c => {
      const email = (c.email || c.emailId || '').toLowerCase().trim();
      const first = (c.firstName || '').toLowerCase().trim();
      const last = (c.lastName || '').toLowerCase().trim();
      const fullName = `${first} ${last}`.trim();
      return email === cleanUsername || 
             first === cleanUsername || 
             last === cleanUsername || 
             fullName === cleanUsername;
    });

    if (candidate) {
      let finalRole = candidate.role || 'passenger';
      if (finalRole.toLowerCase() === 'owner') {
        finalRole = 'Organization Owner';
      }
      results.push({
        type: 'candidate',
        record: candidate,
        role: finalRole,
        id: candidate._id,
        tenantId: org.tenantId
      });
    }
  }

  return results;
}

module.exports = { resolveAllUsersByUsernameOrEmail };
