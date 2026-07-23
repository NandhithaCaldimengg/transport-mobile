const mongoose = require('mongoose');

const ticketResponseSchema = new mongoose.Schema({
  sender: { type: String, required: true },
  role: { type: String, default: 'user' },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const supportTicketSchema = new mongoose.Schema({
  tenant: {
    type: String,
    required: true,
    default: 'ems_transport'
  },
  emsTenantId: {
    type: String,
    default: ''
  },
  ticketId: {
    type: String,
    required: true,
    unique: true
  },
  submittedBy: {
    type: String,
    required: true
  },
  userRole: {
    type: String,
    default: 'passenger'
  },
  category: {
    type: String,
    enum: ['Support Ticket', 'Feedback & Suggestion', 'Compliance & Safety', 'Incident Report'],
    default: 'Support Ticket'
  },
  subject: {
    type: String,
    required: true
  },
  bookingId: {
    type: String,
    default: ''
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium'
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
    default: 'Open'
  },
  responses: [ticketResponseSchema]
}, { timestamps: true });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
