const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true
  },
  address: {
    type: String
  },
  serviceType: {
    type: String,
    default: 'Cab'
  },
  username: {
    type: String,
    required: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    default: 'vendor'
  }
}, { timestamps: true });

// Indexes — username and email unique per tenant
vendorSchema.index({ tenant: 1, username: 1 }, { unique: true });
vendorSchema.index({ tenant: 1, email: 1 },    { unique: true });

module.exports = mongoose.model('Vendor', vendorSchema);
