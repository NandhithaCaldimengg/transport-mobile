const nodemailer = require('nodemailer');
const mongoose = require('mongoose');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function getEmailByPassengerName(passengerName, emsTenantId) {
  try {
    if (!passengerName || passengerName === 'undefined' || passengerName === 'null') {
      return null;
    }
    const userName = passengerName.toLowerCase().trim();
    const emsNewDb = mongoose.connection.useDb('ems_new');
    
    let orgs = [];
    if (emsTenantId) {
      const org = await emsNewDb.db.collection('organizations').findOne({ tenantId: new RegExp(`^${emsTenantId.trim()}$`, 'i') });
      if (org) orgs.push(org);
    }
    if (orgs.length === 0) {
      orgs = await emsNewDb.db.collection('organizations').find({}).toArray();
    }
    
    for (const org of orgs) {
      if (org.ownerEmail && (org.ownerEmail.toLowerCase() === userName || (org.ownerFirstName && org.ownerFirstName.toLowerCase() === userName))) {
        return org.ownerEmail;
      }

      if (!org.tenantId) continue;
      const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(tenantDbName);

      const UserCol = tenantDb.models['User'] || tenantDb.model('User', new mongoose.Schema({}, { strict: false }));
      const users = await UserCol.find({});
      const userMatch = users.find(u => (u.name || '').toLowerCase() === userName || (u.email || '').toLowerCase() === userName);
      if (userMatch) return userMatch.email;

      const Candidate = tenantDb.models['Candidate'] || tenantDb.model('Candidate', new mongoose.Schema({}, { strict: false }));
      const candidates = await Candidate.find({});
      const candidateMatch = candidates.find(c => 
        (c.firstName || '').toLowerCase() === userName || 
        (c.lastName || '').toLowerCase() === userName || 
        (c.emailId || '').toLowerCase() === userName || 
        (c.emailID || '').toLowerCase() === userName ||
        (c.officialEmail || '').toLowerCase() === userName ||
        (c.email || '').toLowerCase() === userName
      );
      if (candidateMatch) return candidateMatch.emailId || candidateMatch.emailID || candidateMatch.officialEmail || candidateMatch.email;
    }
    return null;
  } catch (error) {
    console.error('Error finding email by passenger name:', error);
    return null;
  }
}

async function sendSupportTicketEmail(toEmail, ticket) {
  try {
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff;">
        <div style="background-color: #111827; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">New Support Ticket Raised</h2>
          <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.8;">Ticket ID: ${ticket.ticketId}</p>
        </div>
        <div style="padding: 20px;">
          <h3 style="margin-top: 0; color: #111827;">${ticket.subject}</h3>
          
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Category:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.category}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Priority:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.priority}</td>
            </tr>
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Submitted By:</td>
              <td style="padding: 6px 0; color: #111827;">${ticket.submittedBy} (${ticket.userRole})</td>
            </tr>
            ${ticket.bookingId ? `
            <tr>
              <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Booking Ref:</td>
              <td style="padding: 6px 0; color: #2563eb; font-weight: bold;">${ticket.bookingId}</td>
            </tr>
            ` : ''}
          </table>

          <div style="background-color: #f9fafb; padding: 15px; border-radius: 8px; border: 1px solid #f3f4f6; margin-bottom: 20px;">
            <h4 style="margin: 0 0 8px 0; color: #374151;">Description:</h4>
            <p style="margin: 0; color: #4b5563; line-height: 1.6; white-space: pre-wrap;">${ticket.description}</p>
          </div>

          <p style="font-size: 12px; color: #9ca3af; text-align: center; margin-top: 30px; border-top: 1px solid #f3f4f6; padding-top: 15px;">
            This is an automated notification from Onemile Transport Portal.
          </p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"Onemile Transport" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `[${ticket.priority} Priority] New Ticket ${ticket.ticketId}: ${ticket.subject}`,
      html: htmlContent
    });
    console.log('Support Ticket notification email sent successfully:', info.messageId);
  } catch (error) {
    console.error('Error sending support ticket notification email:', error);
    throw error;
  }
}

async function sendDriverAssignmentEmail(booking, driver, vehicle) {
  try {
    let recipientEmail = (booking.passengerEmail || '').trim();
    if (recipientEmail === 'undefined' || recipientEmail === 'null' || !recipientEmail.includes('@')) {
      recipientEmail = await getEmailByPassengerName(booking.passengerName, booking.emsTenantId) || '';
    }
    if (!recipientEmail) {
      const errMsg = `Could not find email address for passenger: ${booking.passengerName}. Email not sent.`;
      console.log(errMsg);
      throw new Error(errMsg);
    }

    const mailOptions = {
      from: `"Onemile Transport" <${process.env.SMTP_USER || 'support@calems.com'}>`,
      to: recipientEmail,
      subject: `Driver Assigned for Your Ride: ${booking.bookingId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff;">
          <div style="background-color: #10b981; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; color: #ffffff;">
            <h2 style="margin: 0; font-size: 20px;">Driver Assigned!</h2>
            <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">Booking ID: ${booking.bookingId}</p>
          </div>
          <div style="padding: 20px;">
            <p style="font-size: 16px; color: #111827;">Hello <strong>${booking.passengerName}</strong>,</p>
            <p style="font-size: 14px; color: #4b5563; line-height: 1.5;">
              A driver has been successfully assigned to your upcoming ride. Please find the driver and vehicle details below:
            </p>
            
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Driver Information</h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Driver Name:</td>
                  <td style="padding: 6px 0; color: #111827;">${driver.name}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Phone Number:</td>
                  <td style="padding: 6px 0; color: #111827;">${driver.phone}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Email:</td>
                  <td style="padding: 6px 0; color: #111827;">${driver.email}</td>
                </tr>
              </table>
            </div>

            ${vehicle ? `
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Vehicle Information</h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Vehicle Model:</td>
                  <td style="padding: 6px 0; color: #111827;">${vehicle.name}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Plate Number:</td>
                  <td style="padding: 6px 0; color: #111827;"><strong>${vehicle.plateNumber || 'N/A'}</strong></td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Category:</td>
                  <td style="padding: 6px 0; color: #111827;">${vehicle.category}</td>
                </tr>
              </table>
            </div>
            ` : ''}

            ${booking.boardingPoint || booking.droppingPoint ? `
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Driver Designated Points</h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                ${booking.boardingPoint ? `
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Boarding / Pickup:</td>
                  <td style="padding: 6px 0; color: #111827;">${booking.boardingPoint}</td>
                </tr>
                ` : ''}
                ${booking.droppingPoint ? `
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Dropping Point:</td>
                  <td style="padding: 6px 0; color: #111827;">${booking.droppingPoint}</td>
                </tr>
                ` : ''}
              </table>
            </div>
            ` : ''}

            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Trip Details</h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 140px;">Pickup Location:</td>
                  <td style="padding: 6px 0; color: #111827;">${booking.pickup}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Destination:</td>
                  <td style="padding: 6px 0; color: #111827;">${booking.destination}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Date & Time:</td>
                  <td style="padding: 6px 0; color: #111827;">${new Date(booking.date).toLocaleString()}</td>
                </tr>
              </table>
            </div>

            <p style="font-size: 12px; color: #9ca3af; text-align: center; margin-top: 30px; border-top: 1px solid #f3f4f6; padding-top: 15px;">
              This is an automated notification from calRide Transport Services.
            </p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Driver assignment email sent to ${recipientEmail} for booking ${booking.bookingId}`);
  } catch (err) {
    console.error('Failed to send driver assignment email:', err);
    throw err;
  }
}

module.exports = { getEmailByPassengerName, sendSupportTicketEmail, sendDriverAssignmentEmail };
