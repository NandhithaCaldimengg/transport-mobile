require('dotenv').config({ override: true }); // triggers nodemon 4
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');

// --- Multitenant database proxy routing ---
// Each organization gets its own transport database: ems_transport_{orgId}
// e.g. IBM org → ems_transport_ibm, Caldim org → ems_transport_caldim
const getTenantDb = (tenantId) => {
  if (!tenantId) {
    return mongoose.connection.useDb('ems_transport', { useCache: true });
  }
  const dbName = `ems_transport_${tenantId.toLowerCase().trim()}`;
  return mongoose.connection.useDb(dbName, { useCache: true });
};

// Global context to capture emsTenantId during request execution
const { AsyncLocalStorage } = require('async_hooks');
const tenantStorage = new AsyncLocalStorage();

const originalModel = mongoose.model.bind(mongoose);

function createModelProxy(modelName, defaultModel) {
  const handler = {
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
  };

  return new Proxy(defaultModel, handler);
}

mongoose.model = function(name, schema, collection) {
  if (arguments.length === 1 || (arguments.length === 2 && !schema)) {
    const defaultModel = originalModel(name);
    return createModelProxy(name, defaultModel);
  }
  const defaultModel = originalModel(name, schema, collection);
  return createModelProxy(name, defaultModel);
};
// ------------------------------------------

// Require models AFTER overriding mongoose.model to ensure they get proxied correctly
const Booking = require('./models/Booking');
const BillingAddress = require('./models/BillingAddress');
const PaymentMethod = require('./models/PaymentMethod');
const Driver = require('./models/Driver');
const Vendor = require('./models/Vendor');
const Vehicle = require('./models/Vehicle');
const AppConfig = require('./models/AppConfig');
const Notification = require('./models/Notification');
const SupportTicket = require('./models/SupportTicket');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

// Root & Health Check routes for Render monitoring
app.get('/', (req, res) => {
  res.send('EMS Transport API is running.');
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Middleware to extract EMS organization/tenant ID and run request inside AsyncLocalStorage context
app.use((req, res, next) => {
  req.emsTenantId = req.headers['x-tenant-id'] || req.query.tenant || '';
  tenantStorage.run({ emsTenantId: req.emsTenantId }, () => {
    next();
  });
});

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendSupportTicketEmail(toEmail, ticket) {
  try {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff;">
        <div style="background-color: #111827; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">New Support Ticket Raised</h2>
          <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.8;">Ticket ID: ${ticket.ticketId}</p>
        </div>
        <div style="padding: 20px;">
          <h3 style="margin-top: 0; color: #111827;">${ticket.subject}</h3>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Category:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.category}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Priority:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.priority}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Submitted By:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.submittedBy} (${ticket.userRole})</td>
            </tr>
            ${ticket.bookingId ? `
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Booking Ref:</td>
              <td style="padding: 6px 0; color: #2563eb; font-weight: bold;">${ticket.bookingId}</td>
            </tr>
            ` : ''}
          </table>

          <div style="background-color: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #f3f4f6; margin-bottom: 20px;">
            <h4 style="margin: 0 0 8px 0; color: #374151;">Description:</h4>
            <p style="margin: 0; color: #4b5563; line-height: 1.6; white-space: pre-wrap;">${ticket.description}</p>
          </div>

          <p style="font-size: 12px; color: #9ca3af; text-align: center; margin-top: 30px; border-top: 1px solid #f3f4f6; padding-top: 15px;">
            This is an automated notification from Onemile Transport Portal.
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"Onemile Transport" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `[${ticket.priority} Priority] New Ticket ${ticket.ticketId}: ${ticket.subject}`,
      html: htmlContent
    });
    console.log('Support Ticket notification email sent successfully:', info.messageId);
  } catch (error) {
    console.error('Error sending support ticket notification email:', error);
  }
}



// Database Connection
console.log("MONGO_URI:", process.env.MONGO_URI);
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB (ems_new)');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });

// Helper to resolve all possible user details from ems_transport or EMS databases (ems_new and ems_tenant_*)
async function resolveAllUsersByUsernameOrEmail(username, limitTenantId = null) {
  const cleanUsername = username.trim().toLowerCase();
  const results = [];
  const cleanLimitTenant = limitTenantId ? limitTenantId.trim().toLowerCase() : null;

  // Find in all tenant databases
  const emsDb = mongoose.connection.useDb('ems_new');
  const orgs = await emsDb.collection('organizations').find({}).toArray();

  for (const org of orgs) {
    if (!org.tenantId) continue;
    if (cleanLimitTenant && org.tenantId.toLowerCase().trim() !== cleanLimitTenant) {
      continue;
    }

    // Vendors and drivers are stored in the transport-specific database: ems_transport_{orgId}
    const transportDbName = `ems_transport_${org.tenantId.toLowerCase().trim()}`;
    const transportDb = mongoose.connection.useDb(transportDbName);

    // 1. Check if vendor in this org's transport DB
    const VendorModel = transportDb.models['Vendor'] || transportDb.model('Vendor', Vendor.schema);
    let vendor = await VendorModel.findOne({ username: cleanUsername });
    if (!vendor) {
      vendor = await VendorModel.findOne({ email: cleanUsername });
    }
    if (vendor) {
      results.push({ type: 'vendor', record: vendor, role: 'vendor', id: vendor._id, tenantId: org.tenantId });
    }

    // 2. Check if driver in this org's transport DB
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
    // Skip if filtering by a specific tenant and this org doesn't match
    if (cleanLimitTenant && org.tenantId && org.tenantId.toLowerCase().trim() !== cleanLimitTenant) {
      continue;
    }

    // 3a. Check if org owner matches directly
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
    const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(tenantDbName);

    // 3b. Check candidates collection in the tenant DB
    const candidate = await tenantDb.collection('candidates').findOne({
      $or: [
        { emailId: cleanUsername },
        { email: cleanUsername },
        { firstName: { $regex: new RegExp(`^\\s*${cleanUsername}\\s*$`, 'i') } },
        { lastName: { $regex: new RegExp(`^\\s*${cleanUsername}\\s*$`, 'i') } }
      ]
    });

    if (candidate) {
      let finalRole = candidate.role || 'passenger';
      // Normalize 'owner' role to 'Organization Owner' for display consistency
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

// Authentication Route
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const allResolved = await resolveAllUsersByUsernameOrEmail(username);
    if (allResolved.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Try to find a match where the password is correct
    let matchedResolved = null;
    for (const resolved of allResolved) {
      let isPasswordCorrect = false;
      let pwdToCompare = '';

      if (resolved.type === 'vendor' || resolved.type === 'driver') {
        pwdToCompare = resolved.record.password || '';
        // Support both bcrypt-hashed (new) and plain-text (legacy) passwords
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      } else if (resolved.type === 'owner') {
        pwdToCompare = resolved.record.ownerPassword || '';
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      } else if (resolved.type === 'candidate') {
        pwdToCompare = resolved.record.password || '';
        isPasswordCorrect = pwdToCompare.startsWith('$2')
          ? bcrypt.compareSync(password, pwdToCompare)
          : (pwdToCompare === password);
      }

      if (isPasswordCorrect) {
        matchedResolved = resolved;
        break;
      }
    }

    if (!matchedResolved) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const resolved = matchedResolved;
    // Determine return payload details
    let returnUser = {
      id: resolved.id,
      name: resolved.type === 'vendor' || resolved.type === 'driver'
        ? resolved.record.name
        : resolved.type === 'owner'
          ? `${resolved.record.ownerFirstName || ''} ${resolved.record.ownerLastName || ''}`.trim()
          : `${resolved.record.firstName || ''} ${resolved.record.lastName || ''}`.trim(),
      email: resolved.type === 'vendor' || resolved.type === 'driver'
        ? resolved.record.email
        : resolved.type === 'owner'
          ? resolved.record.ownerEmail
          : (resolved.record.emailId || resolved.record.email),
      role: resolved.role,
      tenantId: resolved.tenantId
    };

    if (resolved.type === 'driver' && resolved.record.vendorId) {
      returnUser.vendorId = resolved.record.vendorId;
    } else if (resolved.type === 'vendor') {
      returnUser.vendorId = resolved.record._id;
    }

    return res.json({
      success: true,
      user: returnUser
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Resolve User Role
app.get('/api/user-role/:username', async (req, res) => {
  try {
    const username = req.params.username.trim().toLowerCase();
    const tenant = req.query.tenant || null;
    const allResolved = await resolveAllUsersByUsernameOrEmail(username, tenant);
    if (allResolved.length > 0) {
      // Prioritize candidate role or non-passenger roles if there are multiple matches
      let bestResolved = allResolved.find(r => r.role.toLowerCase() !== 'passenger') || allResolved[0];
      return res.json({
        role: bestResolved.role,
        id: bestResolved.id,
        name: bestResolved.type === 'vendor' || bestResolved.type === 'driver'
          ? bestResolved.record.name
          : bestResolved.type === 'owner'
            ? `${bestResolved.record.ownerFirstName || ''} ${bestResolved.record.ownerLastName || ''}`.trim()
            : `${bestResolved.record.firstName || ''} ${bestResolved.record.lastName || ''}`.trim(),
        vendorId: bestResolved.vendorId || (bestResolved.type === 'driver' ? bestResolved.record.vendorId : undefined)
      });
    }
    return res.json({ role: 'passenger' });
  } catch (error) {
    console.error('Error in user-role endpoint:', error);
    res.status(500).json({ error: 'Failed to resolve user role' });
  }
});

// Dashboard Stats Endpoint
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const tenantFilter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    const allBookings = await Booking.find(tenantFilter)
      .populate('assignedVendor')
      .populate('assignedDriver');

    const vendorsList = await Vendor.find(tenantFilter);
    const driversList = await Driver.find(tenantFilter).populate('vehicleId');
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
});

// Configuration Endpoints
app.get('/api/configurations', async (req, res) => {
  try {
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) {
      config = new AppConfig({
        tenant: 'ems_transport',
        emsTenantId: req.emsTenantId,
        supportEmail: 'support@calems.com',
        emailNotifications: true,
        fares: [
          { vehicleType: 'Sedan', baseFare: 5, perMileRate: 2 },
          { vehicleType: 'SUV', baseFare: 8, perMileRate: 3 },
          { vehicleType: 'Hatchback', baseFare: 4, perMileRate: 1.5 }
        ],
        announcements: [],
        rules: [
          { title: 'Wear Seatbelts', description: 'Seatbelts must be worn at all times by all passengers.', category: 'Safety' },
          { title: 'No Smoking', description: 'Smoking is strictly prohibited inside the vehicle.', category: 'Safety' }
        ]
      });
      await config.save();
    }
    res.json(config);
  } catch (error) {
    console.error('Config fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch configurations' });
  }
});

app.post('/api/configurations/support-email', async (req, res) => {
  try {
    const { supportEmail, emailNotifications } = req.body;
    const config = await AppConfig.findOneAndUpdate(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { 
        supportEmail, 
        emailNotifications: typeof emailNotifications === 'boolean' ? emailNotifications : true, 
        tenant: 'ems_transport', 
        emsTenantId: req.emsTenantId 
      },
      { new: true, upsert: true }
    );
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update support email' });
  }
});

app.put('/api/configurations/fares', async (req, res) => {
  try {
    const { fares } = req.body;
    const config = await AppConfig.findOneAndUpdate(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { fares, tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      { new: true, upsert: true }
    );
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save fares' });
  }
});

app.post('/api/configurations/announcements', async (req, res) => {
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
});

app.delete('/api/configurations/announcements/:id', async (req, res) => {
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
});

app.post('/api/configurations/rules', async (req, res) => {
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
});

app.delete('/api/configurations/rules/:id', async (req, res) => {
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
});

// Platform Settings
app.get('/api/platform-settings', (req, res) => {
  res.json({
    contactUsEmail: 'support@calems.com',
    contactPhone: '+1 (800) 555-0199',
    contactAddress: '123 EMS Boulevard, Suite 500\nSan Francisco, CA 94105'
  });
});

// Notification Routes
app.get('/api/notifications', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) {
      return res.status(400).json({ error: 'userId and role are required' });
    }
    const notifications = await Notification.find({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      userId: userId,
      role: role
    }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

app.put('/api/notifications/read-all', async (req, res) => {
  try {
    const { userId, role } = req.body;
    await Notification.updateMany(
      { tenant: 'ems_transport', emsTenantId: req.emsTenantId, userId, role },
      { isRead: true }
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notifications read:', error);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

app.get('/api/bookings/booked-seats', async (req, res) => {
  try {
    const { vehicleType, date } = req.query;
    if (!vehicleType) {
      return res.status(400).json({ error: 'vehicleType is required' });
    }
    // Parse date or default to today
    let queryDateStart = new Date();
    if (date) {
      queryDateStart = new Date(date);
    }
    queryDateStart.setHours(0, 0, 0, 0);
    const queryDateEnd = new Date(queryDateStart);
    queryDateEnd.setHours(23, 59, 59, 999);

    const bookings = await Booking.find({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      vehicleType: vehicleType,
      date: { $gte: queryDateStart, $lte: queryDateEnd },
      status: { $ne: 'canceled' }
    });

    // Accumulate all booked seat designations
    let bookedSeats = [];
    bookings.forEach(b => {
      if (b.selectedSeat) {
        // Handle comma-separated multiple seat selections
        const seats = b.selectedSeat.split(',').map(s => s.trim());
        bookedSeats = bookedSeats.concat(seats);
      }
    });

    res.json(bookedSeats);
  } catch (error) {
    console.error('Error fetching booked seats:', error);
    res.status(500).json({ error: 'Failed to fetch booked seats' });
  }
});

app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId })
      .populate('assignedVendor')
      .populate('assignedDriver');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/billing-addresses', async (req, res) => {
  try {
    const addresses = await BillingAddress.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    res.json(addresses);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/billing-addresses', async (req, res) => {
  try {
    const { addressLine1, city, country, isDefault } = req.body;
    if (isDefault) {
      await BillingAddress.updateMany({ tenant: 'ems_transport', emsTenantId: req.emsTenantId }, { isDefault: false });
    }
    const newAddress = new BillingAddress({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      addressLine1,
      city,
      country,
      isDefault: isDefault || false
    });
    const savedAddress = await newAddress.save();
    res.status(201).json(savedAddress);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add billing address' });
  }
});

app.get('/api/payment-methods', async (req, res) => {
  try {
    const methods = await PaymentMethod.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    res.json(methods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payment methods' });
  }
});

app.post('/api/payment-methods', async (req, res) => {
  try {
    const { type, details, isDefault } = req.body;
    if (isDefault) {
      await PaymentMethod.updateMany({ tenant: 'ems_transport', emsTenantId: req.emsTenantId }, { isDefault: false });
    }
    const newMethod = new PaymentMethod({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      type,
      details,
      isDefault: isDefault || false
    });
    const savedMethod = await newMethod.save();
    res.status(201).json(savedMethod);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add payment method' });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const { pickup, destination, passengers, date, vehicleType, price, paymentMethod, passengerName } = req.body;
    const bookingId = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
    const newBooking = new Booking({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      bookingId,
      pickup,
      destination,
      passengers: passengers || 1,
      passengerName: passengerName || 'Employee',
      date: date || new Date(),
      status: 'upcoming',
      vehicleType,
      price,
      paymentMethod: paymentMethod || 'Salary Deduction'
    });
    const savedBooking = await newBooking.save();
    
    // Notify Transport Executives
    const Notification = require('./models/Notification');
    const execNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      userId: 'Transport Executive', // general name for executive queues
      role: 'passenger', // passengers page context fetches executive tasks
      message: `New booking request ${bookingId} submitted by ${passengerName || 'Employee'}.`,
      bookingId: savedBooking._id,
      type: 'general'
    });
    await execNotif.save();

    res.status(201).json(savedBooking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

app.put('/api/bookings/:id/cancel', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status: 'canceled' },
      { new: true }
    );
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Transport Executive Actions (Accept/Reject and Forward to Vendor)
app.put('/api/bookings/:id/executive-respond', async (req, res) => {
  try {
    const { action, vendorId } = req.body; // 'accepted' or 'rejected'
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    if (action === 'accepted') {
      booking.executiveResponse = 'accepted';
      if (vendorId) {
        booking.assignedVendor = vendorId;
      }
    } else {
      booking.executiveResponse = 'rejected';
      booking.executiveRejectionReason = req.body.reason || '';
      booking.status = 'canceled'; // reject cancels booking
    }
    await booking.save();
    
    // Create notifications for vendor if assigned
    const Notification = require('./models/Notification');
    if (vendorId) {
      const newNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: vendorId,
        role: 'vendor',
        message: `New booking ${booking.bookingId} forwarded for driver assignment.`,
        bookingId: booking._id,
        type: 'general'
      });
      await newNotif.save();
    }

    // Notify passenger about executive response
    const passengerNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: booking.passengerName,
      role: 'passenger',
      message: action === 'accepted'
        ? `Your ride booking request ${booking.bookingId} has been approved by the Transport Executive and forwarded to vendor partner.`
        : `Your ride booking request ${booking.bookingId} was declined by the Transport Executive${booking.executiveRejectionReason ? ': ' + booking.executiveRejectionReason : '.'}`,
      bookingId: booking._id,
      type: 'general'
    });
    await passengerNotif.save();
    
    res.json(booking);
  } catch (error) {
    console.error('Executive respond error:', error);
    res.status(500).json({ error: 'Failed to respond to booking' });
  }
});

// Vendor assigns driver
app.put('/api/bookings/:id/vendor-assign-driver', async (req, res) => {
  try {
    const { driverId } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.assignedDriver = driverId;
    booking.driverAcceptance = 'pending';
    await booking.save();
    
    // Create notification for driver
    const Notification = require('./models/Notification');
    const newNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: driverId,
      role: 'driver',
      message: `You have been assigned to trip ${booking.bookingId} from ${booking.pickup} to ${booking.destination}.`,
      bookingId: booking._id,
      type: 'driver_assignment_request',
      actionStatus: 'pending'
    });
    await newNotif.save();
    
    res.json(booking);
  } catch (error) {
    console.error('Vendor assign driver error:', error);
    res.status(500).json({ error: 'Failed to assign driver' });
  }
});

// Driver actions (Start Ride/Picked Up -> Completed/Dropped)
app.put('/api/bookings/:id/driver-update-status', async (req, res) => {
  try {
    const { status } = req.body; // 'pickedup' or 'completed'
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.status = status;
    await booking.save();

    // Create notifications for passenger and vendor
    const Notification = require('./models/Notification');
    const msg = status === 'pickedup' 
      ? `Your trip ${booking.bookingId} has started. Driver has picked you up.`
      : `Your trip ${booking.bookingId} is completed. You have reached your destination.`;

    const passengerNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: booking.passengerName,
      role: 'passenger',
      message: msg,
      bookingId: booking._id,
      type: 'general'
    });
    await passengerNotif.save();

    if (booking.assignedVendor) {
      const vendorNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: booking.assignedVendor.toString(),
        role: 'vendor',
        message: `Driver updated trip status for booking ${booking.bookingId} to ${status}.`,
        bookingId: booking._id,
        type: 'general'
      });
      await vendorNotif.save();
    }
    
    res.json(booking);
  } catch (error) {
    console.error('Driver update status error:', error);
    res.status(500).json({ error: 'Failed to update ride progress status' });
  }
});

app.get('/api/profile/:name', async (req, res) => {
  try {
    const userName = req.params.name.toLowerCase().trim();
    const emsNewDb = mongoose.connection.useDb('ems_new');
    
    // We prioritize the active tenant ID if passed via header
    const activeTenant = req.emsTenantId || req.headers['x-tenant-id'] || req.query.tenant || '';
    
    let orgs = [];
    if (activeTenant) {
      // Find the specific organization first
      const org = await emsNewDb.collection('organizations').findOne({ tenantId: new RegExp(`^${activeTenant.trim()}$`, 'i') });
      if (org) {
        orgs.push(org);
      }
    }
    
    // If not found or no activeTenant, fallback to all organizations
    if (orgs.length === 0) {
      orgs = await emsNewDb.collection('organizations').find({}).toArray();
    }
    
    for (const org of orgs) {
      // Check if it is the owner
      if (org.ownerEmail && (org.ownerEmail.toLowerCase() === userName || (org.ownerFirstName && org.ownerFirstName.toLowerCase() === userName))) {
        return res.json({
          name: `${org.ownerFirstName || ''} ${org.ownerLastName || ''}`.trim(),
          email: org.ownerEmail,
          phone: org.ownerPhone || '',
          location: 'HQ'
        });
      }

      if (!org.tenantId) continue;
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);

      // Search in users collection first
      const UserCol = tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
      const users = await UserCol.find({});
      const userMatch = users.find(u => {
        const fullName = (u.name || '').toLowerCase();
        const email = (u.email || '').toLowerCase();
        return fullName === userName || email === userName || fullName.includes(userName) || email.includes(userName);
      });

      if (userMatch) {
        return res.json({
          name: userMatch.name,
          email: userMatch.email,
          phone: userMatch.phone || '',
          location: 'HQ'
        });
      }

      const Candidate = tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      const candidates = await Candidate.find({});
      const match = candidates.find(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
        const email = (c.emailId || c.officialEmail || '').toLowerCase();
        return fullName === userName || email === userName || fullName.includes(userName) || (c.firstName && c.firstName.toLowerCase().includes(userName));
      });
      
      if (match) {
        const addr = match.presentAddress || {};
        const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.country].filter(Boolean);
        
        return res.json({
          name: `${match.firstName || ''} ${match.lastName || ''}`.trim(),
          email: match.emailId || match.officialEmail || '',
          phone: match.phone || match.workPhone || '',
          location: parts.length > 0 ? parts.join(', ') : ''
        });
      }
    }
    
    res.status(404).json({ error: 'User not found in EMS' });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Server error fetching profile' });
  }
});

// ─── Vendors CRUD ─────────────────────────────────────────────────────────────
app.get('/api/vendors', async (req, res) => {
  try {
    const vendors = await Vendor.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

app.post('/api/vendors', async (req, res) => {
  try {
    const body = { ...req.body, tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    if (body.password) {
      body.password = await bcrypt.hash(body.password, 10);
    }
    const vendor = new Vendor(body);
    const saved = await vendor.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

app.put('/api/vendors/:id', async (req, res) => {
  try {
    const updateData = { ...req.body };
    // Only update password if explicitly provided (non-empty)
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password; // Don't overwrite existing password
    }
    const vendor = await Vendor.findOneAndUpdate(
      { _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      updateData,
      { new: true }
    );
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vendor' });
  }
});

app.delete('/api/vendors/:id', async (req, res) => {
  try {
    const deleted = await Vendor.findOneAndDelete({ _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!deleted) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vendor' });
  }
});

// ─── Vehicles CRUD ────────────────────────────────────────────────────────────
app.get('/api/vehicles', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    if (req.query.vendorId) {
      filter.vendorId = req.query.vendorId;
    }
    const vehicles = await Vehicle.find(filter).populate('vendorId');
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

app.post('/api/vehicles', async (req, res) => {
  try {
    const vehicle = new Vehicle({ ...req.body, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    const saved = await vehicle.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vehicle' });
  }
});

app.put('/api/vehicles/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findOneAndUpdate(
      { _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      req.body,
      { new: true }
    );
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
});

app.delete('/api/vehicles/:id', async (req, res) => {
  try {
    const deleted = await Vehicle.findOneAndDelete({ _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!deleted) return res.status(404).json({ error: 'Vehicle not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
});

// ─── Vehicle Categories ────────────────────────────────────────────────────────
app.get('/api/vehicle-categories', async (req, res) => {
  try {
    if (req.query.vendorId) {
      const vendor = await Vendor.findOne({ _id: req.query.vendorId, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
      if (vendor && vendor.serviceType) {
        const vendorCats = vendor.serviceType
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        return res.json(vendorCats.map(c => ({ name: c })));
      }
    }
    
    // Fallback: fetch active categories from configuration fares
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (config && config.fares && config.fares.length > 0) {
      const cats = config.fares.map(f => f.vehicleType);
      return res.json(cats.map(c => ({ name: c })));
    }
    
    res.json([]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicle categories' });
  }
});

// ─── Drivers CRUD ─────────────────────────────────────────────────────────────
app.get('/api/drivers', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    if (req.query.vendorId) {
      filter.vendorId = req.query.vendorId;
    }
    const drivers = await Driver.find(filter).populate('vehicleId').populate('vendorId');
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
});

app.post('/api/drivers', async (req, res) => {
  try {
    const plain = { ...req.body };
    if (plain.password) {
      plain.password = await bcrypt.hash(plain.password, 10);
    }
    const driver = new Driver({ ...plain, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    const saved = await driver.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create driver' });
  }
});

app.put('/api/drivers/:id', async (req, res) => {
  try {
    const updateData = { ...req.body };
    // Only update password if explicitly provided (non-empty)
    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    } else {
      delete updateData.password; // Don't overwrite existing password
    }
    const driver = await Driver.findOneAndUpdate(
      { _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId },
      updateData,
      { new: true }
    ).populate('vehicleId').populate('vendorId');
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    res.json(driver);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update driver' });
  }
});

app.delete('/api/drivers/:id', async (req, res) => {
  try {
    const deleted = await Driver.findOneAndDelete({ _id: req.params.id, tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!deleted) return res.status(404).json({ error: 'Driver not found' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete driver' });
  }
});

// ─── Transport Settings ───────────────────────────────────────────────────────
app.get('/api/transport-settings', async (req, res) => {
  try {
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) return res.json({});
    res.json(config.transportDeductions || {});
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transport settings' });
  }
});

// ─── Directions (Maps) ─────────────────────────────────────────────────────────
app.get('/api/directions', async (req, res) => {
  try {
    const { origin, destination } = req.query;
    if (!origin || !destination) {
      return res.status(400).json({ error: 'origin and destination are required' });
    }
    const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!mapsKey) {
      return res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
    }
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${mapsKey}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.status === 'OK' && data.routes && data.routes[0]) {
      const leg = data.routes[0].legs[0];
      return res.json({
        distance: leg.distance,
        duration: leg.duration
      });
    }
    return res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
  } catch (error) {
    console.error('Directions error:', error);
    res.json({ distance: { text: 'N/A', value: 0 }, duration: { text: 'N/A', value: 0 } });
  }
});

// ─── Places Autocomplete ───────────────────────────────────────────────────────
app.get('/api/places/autocomplete', async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);
    
    // OpenStreetMap Nominatim API endpoint
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=jsonv2&limit=5`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'EMS-Transport-Portal/1.0 (contact@calems.com)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Nominatim API returned status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Format to match expected properties
    const results = (data || []).map(p => ({
      place_id: p.place_id,
      display_name: p.display_name,
      lat: p.lat,
      lon: p.lon
    }));
    
    res.json(results);
  } catch (error) {
    console.error('Autocomplete error:', error);
    res.json([]);
  }
});

// ─── Clear Organization Data ─────────────────────────────────────────────────
app.post('/api/clear-data', async (req, res) => {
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
});

// ─── Booking Assignment Response ──────────────────────────────────────────────
app.post('/api/bookings/:id/respond-assignment', async (req, res) => {
  try {
    const { response, reason, boardingPoint, droppingPoint, notificationId } = req.body; // 'accepted' or 'rejected'
    
    // Update the booking details with driver response
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    const driverName = booking.assignedDriver ? (await mongoose.model('Driver').findById(booking.assignedDriver))?.name : 'Driver';
    booking.driverAcceptance = response === 'accepted' ? 'accepted' : 'rejected';
    if (response === 'rejected') {
      booking.driverRejectionReason = reason || '';
      // If rejected, clear the assigned driver so vendor can assign another
      booking.assignedDriver = null;
    } else {
      booking.boardingPoint = boardingPoint || '';
      booking.droppingPoint = droppingPoint || '';
    }
    
    await booking.save();
    
    // Update the corresponding notification status
    const Notification = require('./models/Notification');
    if (notificationId) {
      await Notification.findByIdAndUpdate(notificationId, { actionStatus: response === 'accepted' ? 'accepted' : 'rejected' });
    }

    // Retrieve Driver Info
    let driverPhone = 'N/A';
    let driverEmail = '';
    let vehiclePlate = 'N/A';
    if (booking.assignedDriver) {
      const driverRecord = await mongoose.model('Driver').findById(booking.assignedDriver);
      if (driverRecord) {
        driverPhone = driverRecord.phone || 'N/A';
        driverEmail = driverRecord.email || '';
        if (driverRecord.vehicleId) {
          const vehicleRecord = await mongoose.model('Vehicle').findById(driverRecord.vehicleId);
          if (vehicleRecord) {
            vehiclePlate = vehicleRecord.plateNumber || 'N/A';
          }
        }
      }
    }

    // Resolve Passenger Email
    let passengerEmail = '';
    if (booking.passengerName) {
      try {
        const emsNewDb = mongoose.connection.useDb('ems_new');
        const orgs = await emsNewDb.collection('organizations').find({}).toArray();
        const userNameLower = booking.passengerName.toLowerCase().trim();
        
        for (const org of orgs) {
          if (org.ownerEmail && (org.ownerEmail.toLowerCase() === userNameLower || (org.ownerFirstName && org.ownerFirstName.toLowerCase() === userNameLower))) {
            passengerEmail = org.ownerEmail;
            break;
          }
          if (org.tenantId) {
            const tenantDb = mongoose.connection.useDb(`ems_tenant_${org.tenantId.toLowerCase().trim()}`);
            const UserCol = tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
            const users = await UserCol.find({});
            const match = users.find(u => (u.name || '').toLowerCase() === userNameLower || (u.email || '').toLowerCase() === userNameLower);
            if (match) {
              passengerEmail = match.email;
              break;
            }
          }
        }
      } catch (err) {
        console.error('Failed to locate passenger email:', err);
      }
    }

    // 1. Notify Passenger of driver status
    const passengerNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: booking.passengerName,
      role: 'passenger',
      message: response === 'accepted' 
        ? `Your ride ${booking.bookingId} is accepted by driver ${driverName || 'driver'}. Boarding: ${boardingPoint || 'N/A'}.`
        : `Your ride assignment ${booking.bookingId} was declined by the driver. Re-routing.`,
      bookingId: booking._id,
      type: 'general'
    });
    await passengerNotif.save();

    // 2. Notify Vendor of driver status
    if (booking.assignedVendor) {
      const vendorNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: booking.assignedVendor.toString(),
        role: 'vendor',
        message: response === 'accepted'
          ? `Driver ${driverName || 'driver'} accepted the assignment for booking ${booking.bookingId}.`
          : `Driver ${driverName || 'driver'} declined assignment for booking ${booking.bookingId} due to: ${reason || 'no reason specified'}.`,
        bookingId: booking._id,
        type: 'general'
      });
      await vendorNotif.save();
    }

    // 3. Send Email Alert with Driver details to Passenger Email if accepted
    if (response === 'accepted' && passengerEmail) {
      try {
        const mailOptions = {
          from: `"Onemile Transport" <${process.env.SMTP_USER || 'support@calems.com'}>`,
          to: passengerEmail,
          subject: `[Assigned] Driver Details for Booking ${booking.bookingId}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
              <h2 style="color: #111827;">Your Ride is Confirmed!</h2>
              <p>Hello ${booking.passengerName}, your ride request <strong>${booking.bookingId}</strong> has been confirmed. Below are the driver and transport vehicle details:</p>
              <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Driver Name:</td>
                  <td style="padding: 8px 0; color: #111827;">${driverName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Driver Contact:</td>
                  <td style="padding: 8px 0; color: #111827;">${driverPhone}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Vehicle Plate No:</td>
                  <td style="padding: 8px 0; color: #2563eb; font-weight: bold;">${vehiclePlate}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #4b5563;">Boarding Location:</td>
                  <td style="padding: 8px 0; color: #111827;">${boardingPoint || booking.pickup}</td>
                </tr>
              </table>
              <p style="font-size: 12px; color: #9ca3af; margin-top: 25px; text-align: center; border-top: 1px solid #f3f4f6; padding-top: 10px;">
                Thank you for riding with Onemile. Have a safe journey!
              </p>
            </div>
          `
        };
        await transporter.sendMail(mailOptions);
        console.log(`Driver assignment confirmation email sent to ${passengerEmail}`);
      } catch (mailErr) {
        console.error('Failed to send assignment mail:', mailErr);
      }
    }
    
    res.json(booking);
  } catch (error) {
    console.error('Failed to update booking assignment:', error);
    res.status(500).json({ error: 'Failed to update booking assignment' });
  }
});

// Support / Complaint Tickets Routes

app.get('/api/support-tickets', async (req, res) => {
  try {
    const { submittedBy, userRole } = req.query;
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    
    const isAdminOrExec = ['admin', 'owner', 'transport_executive', 'superadmin', 'organisation owner', 'organization owner'].includes(String(userRole).toLowerCase());
    if (!isAdminOrExec && submittedBy) {
      filter.submittedBy = submittedBy;
    }
    
    const tickets = await SupportTicket.find(filter).sort({ updatedAt: -1 });
    res.json(tickets);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Failed to fetch support tickets' });
  }
});

app.post('/api/support-tickets', async (req, res) => {
  try {
    const { submittedBy, userRole, category, subject, bookingId, priority, description } = req.body;
    const ticketId = `TKT-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTicket = new SupportTicket({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      ticketId,
      submittedBy,
      userRole: userRole || 'passenger',
      category: category || 'Support Ticket',
      subject,
      bookingId: bookingId || '',
      priority: priority || 'Medium',
      description,
      status: 'Open',
      responses: []
    });
    const saved = await newTicket.save();
    
    // Fetch the support email specified in the active configuration
    const config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    const supportEmail = config ? config.supportEmail : 'support@calems.com';
    const emailNotifications = config ? config.emailNotifications !== false : true;
    
    // Trigger asynchronous email notification to the support team if enabled
    if (emailNotifications) {
      sendSupportTicketEmail(supportEmail, saved);
    }

    res.status(201).json(saved);
  } catch (error) {
    console.error('Error creating ticket:', error);
    res.status(500).json({ error: 'Failed to create support ticket' });
  }
});

app.post('/api/support-tickets/:id/reply', async (req, res) => {
  try {
    const { sender, role, message } = req.body;
    const ticket = await SupportTicket.findOne({ _id: req.params.id, emsTenantId: req.emsTenantId });
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    ticket.responses.push({ sender, role, message });
    const isAdminOrExec = ['admin', 'owner', 'transport_executive', 'superadmin', 'organisation owner', 'organization owner'].includes(String(role).toLowerCase());
    if (isAdminOrExec && ticket.status === 'Open') {
      ticket.status = 'In Progress';
    }
    await ticket.save();
    res.json(ticket);
  } catch (error) {
    console.error('Error replying to ticket:', error);
    res.status(500).json({ error: 'Failed to add reply' });
  }
});

app.put('/api/support-tickets/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const ticket = await SupportTicket.findOneAndUpdate(
      { _id: req.params.id, emsTenantId: req.emsTenantId },
      { status },
      { new: true }
    );
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    res.json(ticket);
  } catch (error) {
    console.error('Error updating ticket status:', error);
    res.status(500).json({ error: 'Failed to update ticket status' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});





