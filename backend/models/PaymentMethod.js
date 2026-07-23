const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    enum: ['GPay', 'PhonePe', 'Credit Card', 'Debit Card'],
    required: true
  },
  details: {
    type: String, // e.g., 'user@upi' or '**** **** **** 1234'
    required: true
  },
  isDefault: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);
