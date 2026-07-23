require('dotenv').config({ override: true }); // triggers nodemon 4
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');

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

// Middleware to extract EMS organization/tenant ID
app.use((req, res, next) => {
  req.emsTenantId = req.headers['x-tenant-id'] || req.query.tenant || '';
  next();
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

  // 1. Check if vendor in ems_transport
  let vendor = await Vendor.findOne({ tenant: 'ems_transport', username: cleanUsername });
  if (!vendor) {
    vendor = await Vendor.findOne({ tenant: 'ems_transport', email: cleanUsername });
  }
  if (vendor) {
    results.push({ type: 'vendor', record: vendor, role: 'vendor', id: vendor._id });
  }

  // 2. Check if driver in ems_transport
  let driver = await Driver.findOne({ tenant: 'ems_transport', username: cleanUsername });
  if (!driver) {
    driver = await Driver.findOne({ tenant: 'ems_transport', email: cleanUsername });
  }
  if (driver) {
    results.push({ type: 'driver', record: driver, role: 'driver', id: driver._id, vendorId: driver.vendorId });
  }

  // 3. Switch to ems_new database for EMS organization and candidate lookup
  const emsDb = mongoose.connection.useDb('ems_new');
  const orgs = await emsDb.collection('organizations').find({}).toArray();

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
        pwdToCompare = resolved.record.password;
        isPasswordCorrect = (pwdToCompare === password);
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
    const allBookings = await Booking.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId })
      .populate('assignedVendor')
      .populate('assignedDriver');

    const vendorsList = await Vendor.find({ tenant: 'ems_transport' });
    const driversList = await Driver.find({ tenant: 'ems_transport' }).populate('vehicleId');
    const vehiclesList = await Vehicle.find({ tenant: 'ems_transport' });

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
      { tenant: 'ems_transport', userId, role },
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

    const totalBooked = bookings.reduce((sum, b) => sum + (b.passengers || 1), 0);
    res.json({ totalBooked });
  } catch (error) {
    console.error('Error fetching booked seats:', error);
    res.status(500).json({ error: 'Failed to fetch booked seats' });
  }
});

app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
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
    const vendors = await Vendor.find({ tenant: 'ems_transport' });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

app.post('/api/vendors', async (req, res) => {
  try {
    const vendor = new Vendor({ ...req.body, tenant: 'ems_transport' });
    const saved = await vendor.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

app.put('/api/vendors/:id', async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vendor' });
  }
});

app.delete('/api/vendors/:id', async (req, res) => {
  try {
    await Vendor.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vendor' });
  }
});

// ─── Vehicles CRUD ────────────────────────────────────────────────────────────
app.get('/api/vehicles', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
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
    const vehicle = new Vehicle({ ...req.body, tenant: 'ems_transport' });
    const saved = await vehicle.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vehicle' });
  }
});

app.put('/api/vehicles/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
});

app.delete('/api/vehicles/:id', async (req, res) => {
  try {
    await Vehicle.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
});

// ─── Vehicle Categories ────────────────────────────────────────────────────────
app.get('/api/vehicle-categories', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
    if (req.query.vendorId) {
      filter.vendorId = req.query.vendorId;
    }
    const vehicles = await Vehicle.find(filter);
    const cats = [...new Set(vehicles.map(v => v.category).filter(Boolean))];
    res.json(cats.map(c => ({ name: c })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicle categories' });
  }
});

// ─── Drivers CRUD ─────────────────────────────────────────────────────────────
app.get('/api/drivers', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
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
    const plain = req.body.password ? req.body : req.body;
    if (plain.password) {
      plain.password = await bcrypt.hash(plain.password, 10);
    }
    const driver = new Driver({ ...plain, tenant: 'ems_transport' });
    const saved = await driver.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create driver' });
  }
});

app.put('/api/drivers/:id', async (req, res) => {
  try {
    if (req.body.password) {
      req.body.password = await bcrypt.hash(req.body.password, 10);
    }
    const driver = await Driver.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('vehicleId').populate('vendorId');
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    res.json(driver);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update driver' });
  }
});

app.delete('/api/drivers/:id', async (req, res) => {
  try {
    await Driver.findByIdAndDelete(req.params.id);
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
    const mapsKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!mapsKey) return res.json([]);
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&key=${mapsKey}`;
    const response = await fetch(url);
    const data = await response.json();
    const results = (data.predictions || []).map(p => ({
      description: p.description,
      place_id: p.place_id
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
app.put('/api/bookings/:id/respond-assignment', async (req, res) => {
  try {
    const { response } = req.body; // 'accepted' or 'declined'
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { assignmentStatus: response },
      { new: true }
    );
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.json(booking);
  } catch (error) {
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





