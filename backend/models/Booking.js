const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  bookingId: {
    type: String,
    unique: true
  },
  selectedSeat: {
    type: String,
    default: ''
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
  passengerName: {
    type: String,
    default: 'Employee'
  },
  passengerEmail: {
    type: String,
    default: ''
  },
  passengerId: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['upcoming', 'pickedup', 'completed', 'canceled'],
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
  assignedVendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    default: null
  },
  executiveResponse: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  assignmentStatus: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  assignedDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null
  },
  driverAcceptance: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  driverRejectionReason: {
    type: String,
    default: ''
  },
  declinedDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null
  },
  executiveRejectionReason: {
    type: String,
    default: ''
  },
  boardingPoint: {
    type: String,
    default: ''
  },
  droppingPoint: {
    type: String,
    default: ''
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  }
}, { timestamps: true });

// Indexes for tenant-scoped queries
bookingSchema.index({ tenant: 1, date: -1 });
bookingSchema.index({ tenant: 1, status: 1 });
bookingSchema.index({ tenant: 1, assignedVendor: 1 });
bookingSchema.index({ tenant: 1, assignedDriver: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
