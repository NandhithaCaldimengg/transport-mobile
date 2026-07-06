require('dotenv').config({ override: true });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const Booking = require('./models/Booking');
const BillingAddress = require('./models/BillingAddress');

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

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
