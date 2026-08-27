const mongoose = require('mongoose');

const fareSchema = new mongoose.Schema({
  vehicleType: { type: String, required: true },
  baseFare: { type: Number, default: 5 },
  perMileRate: { type: Number, default: 2 },
  roleDiscounts: {
    employee: { type: Number, default: 0 },
    manager: { type: Number, default: 10 },
    superadmin: { type: Number, default: 20 },
    driver: { type: Number, default: 0 },
    vendor: { type: Number, default: 0 }
  }
});

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  priority: { type: String, enum: ['info', 'alert', 'urgent'], default: 'info' },
  targetRole: { type: String, default: 'All' },
  duration: { type: String, default: '24h' },
  expiresAt: { type: Date, default: null },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const ruleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, default: 'General' },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const appConfigSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  supportEmail: {
    type: String,
    default: 'support@calems.com'
  },
  emailNotifications: {
    type: Boolean,
    default: true
  },
  supportTicketCategories: {
    type: [String],
    default: []
  },
  fares: [fareSchema],
  announcements: [announcementSchema],
  rules: [ruleSchema],
  modulePrefs: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  bookingIdPrefix: {
    type: String,
    default: 'BK-'
  },
  bookingIdStart: {
    type: Number,
    default: 1000
  }
}, { timestamps: true });

appConfigSchema.index({ tenant: 1, emsTenantId: 1 }, { unique: true });

module.exports = mongoose.model('AppConfig', appConfigSchema);
