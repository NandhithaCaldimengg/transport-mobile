const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
require('dotenv').config();

const Booking = require('./models/Booking');
const AppConfig = require('./models/AppConfig');
const Driver = require('./models/Driver');
const Vehicle = require('./models/Vehicle');

// Replicate resolveAllUsersByUsernameOrEmail helper
async function resolveAllUsersByUsernameOrEmail(username, limitTenantId = null) {
  const cleanUsername = username.trim().toLowerCase();
  const results = [];
  const cleanLimitTenant = limitTenantId ? limitTenantId.trim().toLowerCase() : null;

  const emsDb = mongoose.connection.useDb('ems_new');
  let orgs = [];
  if (cleanLimitTenant) {
    const org = await emsDb.collection('organizations').findOne({ tenantId: { $regex: new RegExp(`^${cleanLimitTenant}$`, 'i') } });
    if (org) orgs.push(org);
  } else {
    orgs = await emsDb.collection('organizations').find({}).toArray();
  }

  for (const org of orgs) {
    if (!org.tenantId) continue;
    const tenantDbName = `ems_tenant_${org.tenantId.toLowerCase().trim()}`;
    const tenantDb = mongoose.connection.useDb(tenantDbName);

    const orConditions = [
      { emailId: cleanUsername },
      { email: cleanUsername },
      { firstName: { $regex: new RegExp(`^\\s*${cleanUsername}\\s*$`, 'i') } },
      { lastName: { $regex: new RegExp(`^\\s*${cleanUsername}\\s*$`, 'i') } }
    ];
    const nameParts = cleanUsername.split(/\s+/);
    if (nameParts.length > 1) {
      orConditions.push({
        $and: [
          { firstName: { $regex: new RegExp(`^\\s*${nameParts[0]}\\s*$`, 'i') } },
          { lastName: { $regex: new RegExp(`^\\s*${nameParts.slice(1).join(' ')}\\s*$`, 'i') } }
        ]
      });
    }
    const candidate = await tenantDb.collection('candidates').findOne({ $or: orConditions });
    if (candidate) {
      results.push({ type: 'candidate', record: candidate, id: candidate._id, tenantId: org.tenantId });
    }
  }
  return results;
}

async function testAccept() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected.");
    
    // Find all databases
    const admin = mongoose.connection.db.admin();
    const dbsInfo = await admin.listDatabases();
    let booking = null;
    let targetDbName = 'ems_transport';

    console.log("Scanning databases for bookings...");
    for (const dbInfo of dbsInfo.databases) {
      const dbName = dbInfo.name;
      if (dbName === 'ems_transport' || dbName.startsWith('ems_transport_')) {
        const tenantDb = mongoose.connection.useDb(dbName);
        const TenantBookingModel = tenantDb.model('Booking', Booking.schema);
        const b = await TenantBookingModel.findOne().sort({ createdAt: -1 });
        if (b) {
          if (!booking || new Date(b.createdAt) > new Date(booking.createdAt)) {
            booking = b;
            targetDbName = dbName;
          }
        }
      }
    }

    if (!booking) {
      console.log("No bookings found in any of the databases.");
      return;
    }
    
    console.log(`\nFound latest booking in database '${targetDbName}':`);
    console.log(`ID: ${booking.bookingId} (${booking._id})`);
    console.log(`Passenger Name: ${booking.passengerName}`);
    console.log(`Passenger Email in Booking: ${booking.passengerEmail}`);

    const tenantDb = mongoose.connection.useDb(targetDbName);
    const DriverModel = tenantDb.model('Driver', Driver.schema);
    const VehicleModel = tenantDb.model('Vehicle', Vehicle.schema);

    const driverRecord = booking.assignedDriver ? await DriverModel.findById(booking.assignedDriver) : null;
    const driverName = driverRecord ? driverRecord.name : 'Driver';
    
    // Retrieve Driver Info
    let driverPhone = 'N/A';
    let driverEmail = '';
    let vehiclePlate = 'N/A';
    let driverLicense = 'N/A';
    let driverUsername = 'N/A';
    let driverStatus = 'N/A';

    let vehicleName = 'N/A';
    let vehicleCategory = 'N/A';
    let vehicleSeats = 'N/A';
    let vehicleLuggage = 'N/A';

    if (driverRecord) {
      driverPhone = driverRecord.phone || 'N/A';
      driverEmail = driverRecord.email || '';
      driverLicense = driverRecord.licenseNumber || 'N/A';
      driverUsername = driverRecord.username || 'N/A';
      driverStatus = driverRecord.isActive ? 'Active' : 'Inactive';
      if (driverRecord.vehicleId) {
        const vehicleRecord = await VehicleModel.findById(driverRecord.vehicleId);
        if (vehicleRecord) {
          vehiclePlate = vehicleRecord.plateNumber || 'N/A';
          vehicleName = vehicleRecord.name || 'N/A';
          vehicleCategory = vehicleRecord.category || 'N/A';
          vehicleSeats = vehicleRecord.seats || 'N/A';
          vehicleLuggage = vehicleRecord.luggage || '0';
        }
      }
    }

    // Resolve Passenger Email
    let passengerEmail = '';

    const getEmailFromMatch = (match) => {
      if (!match || !match.record) return '';
      const r = match.record;
      return r.email || r.emailId || r.officialEmail || r.ownerEmail || '';
    };

    if (booking.passengerName) {
      console.log(`Resolving profile email for passenger: '${booking.passengerName}'`);
      const resolvedUsers = await resolveAllUsersByUsernameOrEmail(booking.passengerName, booking.emsTenantId);
      if (resolvedUsers && resolvedUsers.length > 0) {
        const match = resolvedUsers.find(r => r.type === 'candidate' || r.type === 'owner' || r.type === 'vendor' || r.type === 'driver');
        if (match) {
          passengerEmail = getEmailFromMatch(match);
        }
      }
    }

    if (!passengerEmail && booking.passengerEmail) {
      console.log(`Attempting secondary lookup with passenger email: '${booking.passengerEmail}'`);
      const resolvedUsers = await resolveAllUsersByUsernameOrEmail(booking.passengerEmail, booking.emsTenantId);
      if (resolvedUsers && resolvedUsers.length > 0) {
        const match = resolvedUsers.find(r => r.type === 'candidate' || r.type === 'owner' || r.type === 'vendor' || r.type === 'driver');
        if (match) {
          passengerEmail = getEmailFromMatch(match);
        }
      }
    }

    if (!passengerEmail) {
      passengerEmail = booking.passengerEmail || '';
    }

    console.log(`Final Passenger Email Resolved to: '${passengerEmail}'`);

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    console.log("Verifying SMTP connection credentials...");
    await transporter.verify();
    console.log("SMTP connection verified successfully.");

    if (passengerEmail) {
      console.log(`Sending detailed passenger email to: '${passengerEmail}'`);
      const mailOptions = {
        from: `"Onemile Transport" <${process.env.SMTP_USER}>`,
        to: passengerEmail,
        subject: `Driver Assigned! - Booking ${booking.bookingId}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #10b981; padding: 25px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 24px; font-weight: bold;">Driver Assigned!</h2>
              <p style="margin: 5px 0 0 0; font-size: 16px; opacity: 0.9;">Booking ID: ${booking.bookingId}</p>
            </div>
            <div style="padding: 25px;">
              <p style="font-size: 15px; color: #374151;">Hello <strong style="color: #2563eb;">${passengerEmail}</strong>,</p>
              <p style="font-size: 14px; color: #4b5563; line-height: 1.5; margin-bottom: 20px;">A driver has been successfully assigned to your upcoming ride. Please find the driver and vehicle details below:</p>
              
              <div style="border: 1px solid #f3f4f6; border-radius: 8px; padding: 15px; margin-bottom: 20px; background-color: #f9fafb;">
                <h3 style="margin-top: 0; margin-bottom: 12px; font-size: 15px; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Driver Information</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 120px;">Driver Name:</td>
                    <td style="padding: 6px 0; color: #111827;">${driverName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Phone Number:</td>
                    <td style="padding: 6px 0; color: #2563eb;"><a href="tel:${driverPhone}" style="color: #2563eb; text-decoration: none;">${driverPhone}</a></td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Email:</td>
                    <td style="padding: 6px 0; color: #2563eb;"><a href="mailto:${driverEmail}" style="color: #2563eb; text-decoration: none;">${driverEmail}</a></td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Vehicle Plate No:</td>
                    <td style="padding: 6px 0; color: #2563eb; font-weight: bold;">${vehiclePlate}</td>
                  </tr>
                </table>
              </div>

              <div style="border: 1px solid #f3f4f6; border-radius: 8px; padding: 15px; background-color: #f9fafb;">
                <h3 style="margin-top: 0; margin-bottom: 12px; font-size: 15px; color: #111827; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px;">Trip Details</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; font-weight: bold; color: #4b5563; width: 120px;">Pickup Location:</td>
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
            </div>
          </div>
        `
      };
      
      const info = await transporter.sendMail(mailOptions);
      console.log(`\nEmail successfully sent! Message ID: ${info.messageId}`);
    } else {
      console.log("No recipient email resolved. Skipping send.");
    }

  } catch (err) {
    console.error("\nTest execution failed:", err);
  } finally {
    await mongoose.disconnect();
  }
}

testAccept();
