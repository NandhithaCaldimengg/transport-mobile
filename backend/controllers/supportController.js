const SupportTicket = require('../models/SupportTicket');
const AppConfig = require('../models/AppConfig');
const { sendSupportTicketEmail, getEmailByPassengerName } = require('../services/emailService');

const getTickets = async (req, res) => {
  try {
    const { submittedBy, userRole } = req.query;
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    
    const isAdminOrExec = ['admin', 'owner', 'transport_executive', 'superadmin', 'organisation owner', 'organization owner', 'transport_coordinator', 'transport coordinator', 'organization superadmin', 'organization_superadmin', 'organisation superadmin', 'organisation_superadmin'].includes(String(userRole).toLowerCase()) ||
      String(userRole).toLowerCase().startsWith('transport') ||
      String(userRole).toLowerCase().includes('super') ||
      String(userRole).toLowerCase().includes('admin') ||
      String(userRole).toLowerCase().includes('coordinator') ||
      String(userRole).toLowerCase().includes('executive');
    if (!isAdminOrExec && submittedBy) {
      filter.submittedBy = submittedBy;
    }
    
    const tickets = await SupportTicket.find(filter).sort({ updatedAt: -1 });
    res.json(tickets);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Failed to fetch support tickets' });
  }
};

const createTicket = async (req, res) => {
  try {
    const { submittedBy, userRole, category, subject, bookingId, priority, description } = req.body;
    
    // Generate ticket ID prefixed with first 3 letters of company name (tenantId) in uppercase
    const tenantPrefix = req.emsTenantId 
      ? req.emsTenantId.trim().slice(0, 3).toUpperCase() 
      : 'TKT';
      
    // Count existing tickets to make it a running sequence (e.g., CAL-01, CAL-02, etc.)
    const count = await SupportTicket.countDocuments({ 
      tenant: 'ems_transport', 
      emsTenantId: req.emsTenantId 
    });
    
    const sequenceNumber = String(count + 1).padStart(2, '0');
    const ticketId = `${tenantPrefix}-${sequenceNumber}`;

    const newTicket = new SupportTicket({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      ticketId,
      submittedBy,
      userRole: userRole || 'passenger',
      category: category || 'Support Ticket',
      subject,
      bookingId: bookingId || '',
      priority: priority || 'Medium',
      description,
      status: 'Open',
      responses: []
    });
    const saved = await newTicket.save();
    
    // Fetch config — try tenant-scoped first, then fall back to any config to ensure saved supportEmail is found
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    if (!config) {
      config = await AppConfig.findOne({ tenant: 'ems_transport' });
    }
    const supportEmail = (config && config.supportEmail) ? config.supportEmail : 'support@calems.com';
    const emailNotifications = config ? config.emailNotifications !== false : true;
    
    if (emailNotifications) {
      try {
        const passengerEmail = await getEmailByPassengerName(submittedBy, req.emsTenantId);
        // Send to the configured support email (from Settings → Raise Ticket Mail)
        // and also CC the passenger/submitter
        const recipients = [supportEmail, passengerEmail].filter(Boolean).join(',');
        console.log(`[Ticket Email] Sending ticket ${ticketId} notification to: ${recipients}`);
        await sendSupportTicketEmail(recipients, saved);
      } catch (mailErr) {
        console.error('Error sending support emails:', mailErr);
        return res.status(500).json({ error: `Failed to send support email notification: ${mailErr.message || mailErr}` });
      }
    }

    res.status(201).json(saved);
  } catch (error) {
    console.error('Error creating ticket:', error);
    res.status(500).json({ error: 'Failed to create support ticket' });
  }
};

const replyToTicket = async (req, res) => {
  try {
    const { sender, role, message } = req.body;
    const ticket = await SupportTicket.findOne({ _id: req.params.id, emsTenantId: req.emsTenantId });
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    ticket.responses.push({ sender, role, message });
    const isAdminOrExec = ['admin', 'owner', 'transport_executive', 'superadmin', 'organisation owner', 'organization owner', 'transport_coordinator', 'transport coordinator', 'organization superadmin', 'organization_superadmin', 'organisation superadmin', 'organisation_superadmin'].includes(String(role).toLowerCase()) ||
      String(role).toLowerCase().startsWith('transport') ||
      String(role).toLowerCase().includes('super') ||
      String(role).toLowerCase().includes('admin') ||
      String(role).toLowerCase().includes('coordinator') ||
      String(role).toLowerCase().includes('executive');
    if (isAdminOrExec && ticket.status === 'Open') {
      ticket.status = 'In Progress';
    }
    await ticket.save();
    res.json(ticket);
  } catch (error) {
    console.error('Error replying to ticket:', error);
    res.status(500).json({ error: 'Failed to add reply' });
  }
};

const updateTicketStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ticket = await SupportTicket.findOneAndUpdate(
      { _id: req.params.id, emsTenantId: req.emsTenantId },
      { status },
      { new: true }
    );
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    res.json(ticket);
  } catch (error) {
    console.error('Error updating ticket status:', error);
    res.status(500).json({ error: 'Failed to update ticket status' });
  }
};

module.exports = {
  getTickets,
  createTicket,
  replyToTicket,
  updateTicketStatus
};
