const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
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
  licenseNumber: {
    type: String,
    required: true
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    default: null
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    default: null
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
    default: 'driver'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

driverSchema.index({ tenant: 1, username: 1 }, { unique: true });
driverSchema.index({ tenant: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Driver', driverSchema);
