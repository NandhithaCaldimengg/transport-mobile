const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  pickup: {
    type: String,
    required: true
  },
  destination: {
    type: String,
    required: true
  },
  passengers: {
    type: Number,
    required: true,
    default: 1
  },
  status: {
    type: String,
    enum: ['upcoming', 'completed', 'canceled'],
    default: 'upcoming'
  },
  vehicleType: {
    type: String,
    default: 'Cab'
  },
  price: {
    type: Number,
    default: 0
  },
  paymentMethod: {
    type: String,
    default: 'Cash to Driver'
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
