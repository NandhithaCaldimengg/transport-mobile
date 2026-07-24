const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  userId: {
    type: String, // Can store user name (e.g. 'Keerthu'), vendorId, or driverId
    required: true
  },
  role: {
    type: String, // 'passenger', 'vendor', or 'driver' (recipient role)
    required: true
  },
  message: {
    type: String,
    required: true
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null
  },
  type: {
    type: String,
    default: 'general' // 'driver_assignment_request', 'driver_response', 'general'
  },
  actionStatus: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

notificationSchema.index({ tenant: 1, emsTenantId: 1, userId: 1, role: 1 });
notificationSchema.index({ tenant: 1, userId: 1, role: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
