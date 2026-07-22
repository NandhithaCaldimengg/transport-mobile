require('dotenv').config({ override: true }); // triggers nodemon 4
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Booking = require('./models/Booking');
const BillingAddress = require('./models/BillingAddress');
const PaymentMethod = require('./models/PaymentMethod');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

// Database Connection
console.log("MONGO_URI:", process.env.MONGO_URI);
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB (ems_new)');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });

// Basic Routes for EMS Transport Tenant
app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find({ tenant: 'ems_transport' });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/billing-addresses', async (req, res) => {
  try {
    const addresses = await BillingAddress.find({ tenant: 'ems_transport' });
    res.json(addresses);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/billing-addresses', async (req, res) => {
  try {
    const { addressLine1, city, country, isDefault } = req.body;
    const newAddress = new BillingAddress({
      tenant: 'ems_transport',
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
    const methods = await PaymentMethod.find({ tenant: 'ems_transport' });
    res.json(methods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payment methods' });
  }
});

app.post('/api/payment-methods', async (req, res) => {
  try {
    const { type, details, isDefault } = req.body;
    if (isDefault) {
      await PaymentMethod.updateMany({ tenant: 'ems_transport' }, { isDefault: false });
    }
    const newMethod = new PaymentMethod({
      tenant: 'ems_transport',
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
    const { pickup, destination, passengers, date, vehicleType, price, paymentMethod } = req.body;
    const newBooking = new Booking({
      tenant: 'ems_transport',
      pickup,
      destination,
      passengers: passengers || 1,
      date: date || new Date(),
      status: 'upcoming',
      vehicleType,
      price,
      paymentMethod: paymentMethod || 'Cash to Driver'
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
    const userName = req.params.name.toLowerCase();
    
    // Search across tenants (this is a simplified approach assuming a small number of tenants)
    // We will look in the organizations collection first
    const orgs = await mongoose.connection.db.collection('organizations').find({}).toArray();
    
    for (const org of orgs) {
      if (!org.tenantId) continue;
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);
      const Candidate = tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      
      const candidates = await Candidate.find({});
      const match = candidates.find(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
        return fullName.includes(userName) || (c.firstName && c.firstName.toLowerCase().includes(userName));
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

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});





