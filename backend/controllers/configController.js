const mongoose = require('mongoose');
const AppConfig = require('../models/AppConfig');
const Booking = require('../models/Booking');
const Vendor = require('../models/Vendor');
const Driver = require('../models/Driver');
const Vehicle = require('../models/Vehicle');
const BillingAddress = require('../models/BillingAddress');
const PaymentMethod = require('../models/PaymentMethod');
const SupportTicket = require('../models/SupportTicket');

const getDashboardStats = async (req, res) => {
  try {
    const tenantFilter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    
    const vendorDriverFilter = { tenant: 'ems_transport' };
    if (req.emsTenantId) {
      vendorDriverFilter.$or = [
        { emsTenantId: req.emsTenantId },
        { emsTenantId: { $exists: false } },
        { emsTenantId: '' }
      ];
    }

    const allBookings = await Booking.find(tenantFilter)
      .populate('assignedVendor')
      .populate('assignedDriver');

    const vendorsList = await Vendor.find(vendorDriverFilter);
    const driversList = await Driver.find(vendorDriverFilter).populate('vehicleId');
    const vehiclesList = await Vehicle.find(tenantFilter);

    res.json({
      allBookings,
      vendors: { list: vendorsList },
      drivers: { list: driversList },
      vehicles: vehiclesList,
      transportDeductions: {
        roles: [
          { name: 'employee', enabled: true, type: 'percent', value: 0 },
          { name: 'manager', enabled: true, type: 'percent', value: 10 },
          { name: 'superadmin', enabled: true, type: 'percent', value: 20 },
          { name: 'passenger', enabled: true, type: 'percent', value: 0 }
        ]
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};

const getConfigurations = async (req, res) => {
  try {
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) {
      config = new AppConfig({
        tenant: 'ems_transport',
        emsTenantId: req.emsTenantId,
        supportEmail: 'support@calems.com',
        emailNotifications: true,
        fares: [],
        announcements: [],
        rules: []
      });
      await config.save();
    } else {
      let changed = false;
      if (config.fares && config.fares.length === 3 && config.fares[0].vehicleType === 'Sedan') {
        config.fares = [];
        changed = true;
      }
      if (config.rules && config.rules.length === 2 && config.rules[0].title === 'Wear Seatbelts') {
        config.rules = [];
        changed = true;
      }
      if (changed) {
        await config.save();
      }
    }
    const tenantId = req.emsTenantId;
    let emsRoles = [];
    if (tenantId) {
      try {
        const tenantDbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(tenantDbName);
        const rolesList = await tenantDb.db.collection('roles').find({}).toArray();
        emsRoles = rolesList.map(r => r.name);
      } catch (err) {
        console.error('Failed to fetch EMS roles:', err);
      }
    }

    const configData = config.toJSON();
    configData.emsRoles = emsRoles;

    res.json(configData);
  } catch (error) {
    console.error('Config fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch configurations' });
  }
};

const updateModulePrefs = async (req, res) => {
  try {
    const { type, prefs } = req.body;
    console.log("--- updateModulePrefs Hit ---", { type, prefs, emsTenantId: req.emsTenantId });
    if (!type || !prefs) {
      return res.status(400).json({ error: 'type and prefs are required' });
    }
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) {
      config = new AppConfig({
        tenant: 'ems_transport',
        emsTenantId: req.emsTenantId,
        modulePrefs: {}
      });
    }
    if (!config.modulePrefs) {
      config.modulePrefs = new Map();
    }
    config.modulePrefs.set(type, prefs);
    config.markModified('modulePrefs');
    await config.save();
    res.json(config);
  } catch (error) {
    console.error('Failed to update module prefs:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
};

const updateBookingIdConfig = async (req, res) => {
  try {
    const { bookingIdPrefix, bookingIdStart } = req.body;
    const config = await AppConfig.findOneAndUpdate(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { $set: { 
        bookingIdPrefix: bookingIdPrefix || 'BK-', 
        bookingIdStart: typeof bookingIdStart === 'number' ? bookingIdStart : 1000 
      }},
      { returnDocument: 'after', upsert: true }
    );
    res.json(config);
  } catch (error) {
    console.error('Failed to update booking ID config:', error);
    res.status(500).json({ error: 'Failed to update configurations' });
  }
};

const saveSupportEmailHandler = async (req, res) => {
  try {
    const { supportEmail, supportTicketCategories } = req.body;
    
    if (!supportEmail) {
      return res.status(400).json({ error: 'Support email is required' });
    }

    const cleanEmail = supportEmail.trim().toLowerCase();
    const activeTenant = req.emsTenantId || '';

    // Verify if the email exists in ems_new under this company/tenant
    const emsDb = mongoose.connection.useDb('ems_new');
    const org = await emsDb.db.collection('organizations').findOne({
      tenantId: new RegExp(`^${activeTenant.trim()}$`, 'i')
    });

    if (!org) {
      return res.status(400).json({ error: 'Company tenant database not found' });
    }

    let emailExists = false;

    // Check 1: Owner Email
    if (org.ownerEmail && org.ownerEmail.toLowerCase().trim() === cleanEmail) {
      emailExists = true;
    }

    // Check 2: Candidates/Employees/Passengers in ems_tenant_xxxxx database
    if (!emailExists) {
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);
      const candidates = await tenantDb.db.collection('candidates').find({}).toArray();
      const hasMatch = candidates.some(c => {
        const cEmail = (c.email || c.emailId || '').toLowerCase().trim();
        return cEmail === cleanEmail;
      });
      if (hasMatch) {
        emailExists = true;
      }
    }

    if (!emailExists) {
      return res.status(400).json({ error: `The email '${supportEmail}' does not exist in this company's registry.` });
    }

    const setObj = {
      supportEmail,
      emailNotifications: true // Defaulted to true, option removed from UI
    };
    if (Array.isArray(supportTicketCategories)) {
      setObj.supportTicketCategories = supportTicketCategories;
    }

    const config = await AppConfig.findOneAndUpdate(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { $set: setObj },
      { returnDocument: 'after', upsert: true }
    );
    res.json(config);
  } catch (error) {
    console.error('Failed to update support email:', error);
    res.status(500).json({ error: 'Failed to update support email' });
  }
};

const saveFares = async (req, res) => {
  try {
    const { fares } = req.body;
    const config = await AppConfig.findOneAndUpdate(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { $set: { fares } },
      { returnDocument: 'after', upsert: true }
    );
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save fares' });
  }
};

const createAnnouncement = async (req, res) => {
  try {
    const ann = req.body;
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config) {
      config.announcements.push(ann);
      await config.save();
      res.status(201).json(config);
    } else {
      res.status(404).json({ error: 'Config not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to add announcement' });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config) {
      config.announcements = config.announcements.filter(a => a._id.toString() !== req.params.id);
      await config.save();
      res.json(config);
    } else {
      res.status(404).json({ error: 'Config not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
};

const createRule = async (req, res) => {
  try {
    const rule = req.body;
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config) {
      config.rules.push(rule);
      await config.save();
      res.status(201).json(config);
    } else {
      res.status(404).json({ error: 'Config not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to add rule' });
  }
};

const deleteRule = async (req, res) => {
  try {
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config) {
      config.rules = config.rules.filter(r => r._id.toString() !== req.params.id);
      await config.save();
      res.json(config);
    } else {
      res.status(404).json({ error: 'Config not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete rule' });
  }
};

const getPlatformSettings = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await new Promise(resolve => mongoose.connection.once('connected', resolve));
    }
    const emsDb = mongoose.connection.useDb('ems_new');
    const settings = await emsDb.db.collection('platformsettings').findOne({ identifier: 'global' });
    if (settings) {
      return res.json({
        contactUsEmail: settings.contactUsEmail || 'support@calems.com',
        contactPhone: settings.contactPhone || '+1 (800) 555-0199',
        contactAddress: settings.contactAddress || '123 EMS Boulevard, Suite 500\nSan Francisco, CA 94105'
      });
    }
  } catch (err) {
    console.error('Failed to fetch platform settings from ems_new:', err);
  }
  // Fallback
  res.json({
    contactUsEmail: 'support@calems.com',
    contactPhone: '+1 (800) 555-0199',
    contactAddress: '123 EMS Boulevard, Suite 500\nSan Francisco, CA 94105'
  });
};

const getTransportSettings = async (req, res) => {
  try {
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) return res.json({});
    res.json(config.transportDeductions || {});
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transport settings' });
  }
};

const clearOrganizationData = async (req, res) => {
  try {
    const tenantId = req.emsTenantId;
    if (!tenantId) {
      return res.status(400).json({ error: 'Tenant ID is required' });
    }
    await Booking.deleteMany({ tenant: 'ems_transport', emsTenantId: tenantId });
    await BillingAddress.deleteMany({ tenant: 'ems_transport', emsTenantId: tenantId });
    await PaymentMethod.deleteMany({ tenant: 'ems_transport', emsTenantId: tenantId });
    await SupportTicket.deleteMany({ tenant: 'ems_transport', emsTenantId: tenantId });
    res.json({ success: true, message: 'Organization data cleared successfully' });
  } catch (error) {
    console.error('Clear data error:', error);
    res.status(500).json({ error: 'Failed to clear data' });
  }
};

module.exports = {
  getDashboardStats,
  getConfigurations,
  updateModulePrefs,
  updateBookingIdConfig,
  saveSupportEmailHandler,
  saveFares,
  createAnnouncement,
  deleteAnnouncement,
  createRule,
  deleteRule,
  getPlatformSettings,
  getTransportSettings,
  clearOrganizationData
};
