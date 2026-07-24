const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    default: null
  },
  category: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  seats: {
    type: Number,
    required: true,
    min: 1
  },
  luggage: {
    type: Number,
    default: 0
  },
  price: {
    type: Number,
    default: 0
  },
  image: {
    type: String,
    default: ''
  },
  plateNumber: {
    type: String,
    default: ''
  },
  seatingConfig: {
    frontRight: { type: Boolean, default: true },
    backLeft: { type: Boolean, default: true },
    backCenter: { type: Boolean, default: true },
    backRight: { type: Boolean, default: true }
  },
  customSeats: [
    {
      id: { type: String },
      label: { type: String },
      row: { type: String, default: 'Row 1' },
      position: { type: String, default: 'Left' }
    }
  ],
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

// Indexes for tenant-scoped fleet queries
vehicleSchema.index({ tenant: 1, emsTenantId: 1 });
vehicleSchema.index({ tenant: 1, category: 1 });
vehicleSchema.index({ tenant: 1, vendorId: 1 });
vehicleSchema.index({ tenant: 1, isActive: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
