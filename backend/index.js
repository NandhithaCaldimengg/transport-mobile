require('dotenv').config({ override: true }); // triggers nodemon 4
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { Client } = require('@googlemaps/google-maps-services-js');
const bcrypt = require('bcryptjs');

const Booking = require('./models/Booking');
const PaymentMethod = require('./models/PaymentMethod');
const Vendor = require('./models/Vendor');
const Vehicle = require('./models/Vehicle');
const Driver = require('./models/Driver');
const Notification = require('./models/Notification');
const AppConfig = require('./models/AppConfig');
const SupportTicket = require('./models/SupportTicket');
const GpsService = require('./services/GpsService');
const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `"oneMile Transport" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
};

async function getPassengerEmail(passengerName) {
  try {
    const emsNewDb = mongoose.connection.useDb('ems_new');
    const orgs = await emsNewDb.collection('organizations').find({}).toArray();
    for (const org of orgs) {
      const tenantId = org.tenantId;
      if (!tenantId) continue;
      const dbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
      const tenantDb = mongoose.connection.useDb(dbName);
      const candidates = await tenantDb.collection('candidates').find({}).toArray();
      const pName = passengerName.trim().toLowerCase();
      const candidate = candidates.find(c => {
        const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
        const email = (c.emailId || '').toLowerCase();
        const fName = (c.firstName || '').toLowerCase();
        const lName = (c.lastName || '').toLowerCase();
        return fullName === pName || fName === pName || lName === pName || email === pName;
      });
      if (candidate) {
        return candidate.officialEmail || candidate.emailId;
      }
    }
  } catch (err) {
    console.error('Error looking up passenger email:', err);
  }
  return null;
}

const app = express();
const PORT = process.env.PORT || 5002;

// Initialize Google Maps client
const googleMapsClient = new Client({});

app.use(cors());
app.use(express.json());

// Database Connection
console.log("MONGO_URI:", process.env.MONGO_URI);
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB → database: ems_transport');
    try {
      const count = await Booking.countDocuments({ tenant: 'ems_transport' });
      if (count === 0) {
        await Booking.insertMany([
          {
            tenant: 'ems_transport',
            bookingId: 'BK-783921',
            pickup: 'Home',
            destination: 'Office',
            passengers: 1,
            status: 'upcoming',
            vehicleType: 'Cab',
            price: 15,
            paymentMethod: 'Salary Deduction',
            date: new Date(Date.now() + 24 * 60 * 60 * 1000) // Tomorrow
          },
          {
            tenant: 'ems_transport',
            bookingId: 'BK-124921',
            pickup: 'Office',
            destination: 'Home',
            passengers: 1,
            status: 'completed',
            vehicleType: 'Cab',
            price: 15,
            paymentMethod: 'Salary Deduction',
            date: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
          }
        ]);
        console.log('Seeded default bookings successfully.');
      }

      // Seed default vehicles if none exist
      const vehicleCount = await Vehicle.countDocuments({ tenant: 'ems_transport' });
      if (vehicleCount === 0) {
        await Vehicle.insertMany([
          {
            tenant: 'ems_transport',
            category: 'Cabs',
            name: 'Standard Cab',
            plateNumber: 'TN-01-AB-1234',
            seats: 4,
            luggage: 2,
            isActive: true
          },
          {
            tenant: 'ems_transport',
            category: 'Cabs',
            name: 'Luxury SUV',
            plateNumber: 'TN-01-XY-5678',
            seats: 7,
            luggage: 4,
            isActive: true
          },
          {
            tenant: 'ems_transport',
            category: 'Cabs',
            name: 'Premium Sedan',
            plateNumber: 'TN-02-CD-9012',
            seats: 4,
            luggage: 3,
            isActive: true
          },
          {
            tenant: 'ems_transport',
            category: 'Cabs',
            name: 'Eco Friendly Cab',
            plateNumber: 'TN-02-EF-3456',
            seats: 4,
            luggage: 2,
            isActive: true
          },
          {
            tenant: 'ems_transport',
            category: 'Shuttles',
            name: 'Group Shuttle',
            plateNumber: 'TN-03-GH-7890',
            seats: 12,
            luggage: 8,
            isActive: true
          }
        ]);
        console.log('Seeded default vehicles successfully.');
      }
    } catch (err) {
      console.error('Error seeding default data:', err);
    }
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
  });

app.get('/api/bookings', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport' };
    if (req.query.vendorId) {
      filter.assignedVendor = req.query.vendorId;
    }
    if (req.query.driverId) {
      filter.assignedDriver = req.query.driverId;
    }
    const bookings = await Booking.find(filter)
      .populate('assignedVendor')
      .populate('assignedDriver')
      .sort({ date: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});



app.get('/api/payment-methods', async (req, res) => {
  try {
    const methods = await PaymentMethod.find({ tenant: 'ems_transport' });
    res.json(methods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payment methods' });
  }
});

app.post('/api/payment-methods', async (req, res) => {
  try {
    const { type, details, isDefault } = req.body;
    if (isDefault) {
      await PaymentMethod.updateMany({ tenant: 'ems_transport' }, { isDefault: false });
    }
    const newMethod = new PaymentMethod({
      tenant: 'ems_transport',
      type,
      details,
      isDefault: isDefault || false
    });
    const savedMethod = await newMethod.save();
    res.status(201).json(savedMethod);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add payment method' });
  }
});

// GET booked seats for a vehicle type
app.get('/api/bookings/booked-seats', async (req, res) => {
  try {
    const { vehicleType, date } = req.query;
    const filter = {
      tenant: 'ems_transport',
      vehicleType,
      status: { $in: ['upcoming', 'pickedup'] }
    };
    if (date) {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        const startOfDay = new Date(d);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(d);
        endOfDay.setHours(23, 59, 59, 999);
        filter.date = { $gte: startOfDay, $lte: endOfDay };
      }
    }
    const activeBookings = await Booking.find(filter);
    const bookedSeats = activeBookings.map(b => b.selectedSeat).filter(Boolean);
    res.json(bookedSeats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booked seats' });
  }
});

// GET place autocomplete suggestions using Nominatim
app.get('/api/places/autocomplete', async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.length < 2) {
      return res.json([]);
    }

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'calRide_EMS_Transport/1.0 (contact@calride.local)'
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Nominatim API responded with status ${response.status}`);
    }

    const data = await response.json();
    const formatted = data.map(item => ({
      place_id: item.place_id,
      display_name: item.display_name,
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon)
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Nominatim autocomplete error:', err);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// GET Live tracking coordinates for a booking's assigned vehicle
app.get('/api/bookings/:id/track', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('assignedDriver');

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    let vehicle = null;
    if (booking.assignedDriver && booking.assignedDriver.vehicleId) {
      vehicle = await Vehicle.findById(booking.assignedDriver.vehicleId);
    } else {
      vehicle = await Vehicle.findOne({
        tenant: 'ems_transport',
        name: booking.vehicleType,
        isActive: true
      });
    }

    if (!vehicle) {
      const mockLocation = GpsService.getMockLocation(booking.bookingId || 'BK-100000');
      return res.json({
        ...mockLocation,
        vehicleName: booking.vehicleType || 'Cab',
        plateNumber: '—',
        status: booking.status
      });
    }

    const gpsData = await GpsService.getVehicleLocation(vehicle);

    res.json({
      ...gpsData,
      vehicleName: vehicle.name,
      plateNumber: vehicle.plateNumber || '—',
      status: booking.status
    });

  } catch (err) {
    console.error('Failed to track booking:', err);
    res.status(500).json({ error: 'Internal server error while tracking vehicle' });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const { pickup, destination, passengers, date, vehicleType, price, paymentMethod, passengerName, selectedSeat } = req.body;

    // Check if the seat is already booked for this vehicle on this day
    if (selectedSeat) {
      const d = new Date(date || new Date());
      const startOfDay = new Date(d);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(d);
      endOfDay.setHours(23, 59, 59, 999);

      const seatTaken = await Booking.findOne({
        tenant: 'ems_transport',
        vehicleType,
        selectedSeat,
        date: { $gte: startOfDay, $lte: endOfDay },
        status: { $in: ['upcoming', 'pickedup'] }
      });
      if (seatTaken) {
        return res.status(400).json({ error: `Seat ${selectedSeat} is already booked for this vehicle on this day.` });
      }
    }

    // Find the vehicle by its name to identify the owner vendor
    const vehicle = await Vehicle.findOne({ tenant: 'ems_transport', name: vehicleType });
    const resolvedVendorId = vehicle ? vehicle.vendorId : null;

    // Generate unique 6-digit booking ID
    const generatedBookingId = 'BK-' + Math.floor(100000 + Math.random() * 900000);

    const newBooking = new Booking({
      tenant: 'ems_transport',
      bookingId: generatedBookingId,
      pickup,
      destination,
      passengers: passengers || 1,
      passengerName: passengerName || 'Employee',
      date: date || new Date(),
      status: 'upcoming',
      vehicleType,
      price,
      paymentMethod: paymentMethod || 'Salary Deduction',
      assignedVendor: resolvedVendorId,
      assignedDriver: null, // Driver must be assigned by the vendor later
      selectedSeat: selectedSeat || ''
    });
    const savedBooking = await newBooking.save();

    // Trigger Notification: notify the assigned vendor
    if (resolvedVendorId) {
      const notification = new Notification({
        tenant: 'ems_transport',
        userId: String(resolvedVendorId),
        role: 'vendor',
        message: `New booking received from ${passengerName || 'Employee'}: ${pickup} → ${destination}`
      });
      notification.save().catch(err => console.error('Notification save error:', err));
    }

    // Send passenger confirmation email containing booked seat number
    sendPassengerDriverEmail(savedBooking).catch(err => console.error('Booking email error:', err));

    res.status(201).json(savedBooking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

app.put('/api/bookings/:id', async (req, res) => {
  try {
    const { status, assignedVendor, assignedDriver, pickup, destination, passengers, date, vehicleType, price, paymentMethod } = req.body;

    // Fetch previous state to compare changes
    const previousBooking = await Booking.findById(req.params.id);
    if (!previousBooking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (assignedVendor !== undefined) updateData.assignedVendor = assignedVendor || null;
    if (assignedDriver !== undefined) {
      updateData.assignedDriver = assignedDriver || null;
      updateData.driverAcceptance = assignedDriver ? 'pending' : 'pending';
      updateData.driverRejectionReason = '';
    }
    if (boardingPoint !== undefined) updateData.boardingPoint = boardingPoint;
    if (droppingPoint !== undefined) updateData.droppingPoint = droppingPoint;

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('assignedVendor').populate({ path: 'assignedDriver', populate: { path: 'vehicleId' } });

    // Re-send passenger email if boarding/dropping points updated
    if (boardingPoint !== undefined || droppingPoint !== undefined) {
      sendPassengerDriverEmail(booking).catch(err => console.error(err));
    }

    // 1. Notify vendor if booking is assigned to them
    if (assignedVendor && String(previousBooking.assignedVendor) !== String(assignedVendor)) {
      const vendorNotif = new Notification({
        tenant: 'ems_transport',
        userId: assignedVendor,
        role: 'vendor',
        message: `New ride booking assigned: ${booking.pickup} → ${booking.destination}`
      });
      vendorNotif.save().catch(err => console.error(err));
    }

    // 2. Notify driver + passenger if driver is assigned
    if (assignedDriver && String(previousBooking.assignedDriver) !== String(assignedDriver)) {
      const driverName = booking.assignedDriver?.name || 'Your partner';
      const driverPhone = booking.assignedDriver?.phone || '';
      const vehicleName = booking.assignedDriver?.vehicleId?.name || '';
      const plateNumber = booking.assignedDriver?.vehicleId?.plateNumber || '';
      const vendorName = booking.assignedVendor?.name || 'Vendor';

      // Notify Passenger
      const passNotif = new Notification({
        tenant: 'ems_transport',
        userId: booking.passengerName,
        role: 'passenger',
        message: `Driver "${driverName}" (Phone: ${driverPhone}) assigned by ${vendorName}! Vehicle: ${vehicleName} [${plateNumber}]`
      });
      passNotif.save().catch(err => console.error(err));

      // Notify Driver (with interactive assignment request)
      const drivNotif = new Notification({
        tenant: 'ems_transport',
        userId: assignedDriver,
        role: 'driver',
        message: `New Ride Assignment from ${vendorName}: ${booking.pickup} → ${booking.destination}`,
        bookingId: booking._id,
        type: 'driver_assignment_request',
        actionStatus: 'pending'
      });
      drivNotif.save().catch(err => console.error(err));

      // Send Email to Passenger with Driver Details
      sendPassengerDriverEmail(booking).catch(err => console.error(err));
    }

    // 3. Notify vendor + passenger on status changes
    if (status && previousBooking.status !== status) {
      const driverName = booking.assignedDriver?.name || 'Driver';
      const vendorId = booking.assignedVendor?._id || booking.assignedVendor;

      if (status === 'pickedup') {
        // Notify Vendor
        if (vendorId) {
          new Notification({
            tenant: 'ems_transport',
            userId: String(vendorId),
            role: 'vendor',
            message: `Driver ${driverName} picked up Passenger "${booking.passengerName}".`
          }).save().catch(err => console.error(err));
        }
        // Notify Passenger
        new Notification({
          tenant: 'ems_transport',
          userId: booking.passengerName,
          role: 'passenger',
          message: `Your driver ${driverName} has started the ride!`
        }).save().catch(err => console.error(err));
      } else if (status === 'completed') {
        // Notify Vendor
        if (vendorId) {
          new Notification({
            tenant: 'ems_transport',
            userId: String(vendorId),
            role: 'vendor',
            message: `Driver ${driverName} completed the ride for Passenger "${booking.passengerName}".`
          }).save().catch(err => console.error(err));
        }
        // Notify Passenger
        new Notification({
          tenant: 'ems_transport',
          userId: booking.passengerName,
          role: 'passenger',
          message: `Your ride has been completed. Thank you!`
        }).save().catch(err => console.error(err));
      }
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update booking' });
  }
});

async function sendPassengerDriverEmail(bookingDoc) {
  try {
    const booking = await Booking.findById(bookingDoc._id || bookingDoc)
      .populate('assignedVendor')
      .populate({ path: 'assignedDriver', populate: { path: 'vehicleId' } });
    if (!booking) return;

    const passengerEmail = await getPassengerEmail(booking.passengerName);
    if (!passengerEmail) return;

    const driverName = booking.assignedDriver?.name || 'Driver';
    const driverPhone = booking.assignedDriver?.phone || 'N/A';
    const driverEmail = booking.assignedDriver?.email || 'N/A';
    const vehicleName = booking.assignedDriver?.vehicleId?.name || booking.vehicleType || 'Cab';
    const plateNumber = booking.assignedDriver?.vehicleId?.plateNumber || 'N/A';
    const vendorName = booking.assignedVendor?.name || 'Vendor';

    const boardingHtml = booking.boardingPoint ? `
      <tr>
        <td style="padding: 6px 0; font-weight: bold; color: #059669; width: 170px;">Boarding Point:</td>
        <td style="padding: 6px 0; color: #059669; font-weight: bold; background: #ecfdf5; border-radius: 4px; padding-left: 6px;">${booking.boardingPoint}</td>
      </tr>` : '';

    const droppingHtml = booking.droppingPoint ? `
      <tr>
        <td style="padding: 6px 0; font-weight: bold; color: #2563eb; width: 170px;">Dropping Point:</td>
        <td style="padding: 6px 0; color: #2563eb; font-weight: bold; background: #eff6ff; border-radius: 4px; padding-left: 6px;">${booking.droppingPoint}</td>
      </tr>` : '';

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #fbbf24; margin-top: 0; font-size: 1.5rem;">Your Ride Partner & Trip Details</h2>
        <p>Hi <strong>${booking.passengerName}</strong>,</p>
        <p>Your transport request from <strong>${booking.pickup}</strong> to <strong>${booking.destination}</strong> has been updated with assigned driver & trip details.</p>
        
        <h3 style="border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-top: 24px; font-size: 1.1rem; color: #111827;">Trip & Driver Details</h3>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 0.95rem;">
          <tr>
            <td style="padding: 6px 0; font-weight: bold; width: 170px; color: #4b5563;">Departure (Pickup):</td>
            <td style="padding: 6px 0; color: #111827; font-weight: bold;">${booking.pickup}</td>
          </tr>
          ${boardingHtml}
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Destination Address:</td>
            <td style="padding: 6px 0; color: #111827; font-weight: bold;">${booking.destination}</td>
          </tr>
          ${droppingHtml}
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Booked Seat Number:</td>
            <td style="padding: 6px 0; color: #111827; font-weight: bold; background: #f3f4f6; padding-left: 6px; border-radius: 4px;">${booking.selectedSeat || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Scheduled Date & Time:</td>
            <td style="padding: 6px 0; color: #111827;">${new Date(booking.date).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Driver Name:</td>
            <td style="padding: 6px 0; color: #111827;">${driverName}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Phone Number:</td>
            <td style="padding: 6px 0; color: #111827;">${driverPhone}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Email Address:</td>
            <td style="padding: 6px 0; color: #111827;">${driverEmail}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">Vehicle Model:</td>
            <td style="padding: 6px 0; color: #111827;">${vehicleName}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #4b5563;">License Plate:</td>
            <td style="padding: 6px 0; font-family: monospace; font-weight: bold; color: #111827;">${plateNumber}</td>
          </tr>
        </table>
        
        <p style="font-size: 0.8rem; color: #9ca3af; margin-top: 30px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 15px;">
          Thank you for riding with oneMile Transport.
        </p>
      </div>
    `;

    await sendEmail({
      to: passengerEmail,
      subject: `Ride Details Updated: Driver ${driverName} [${plateNumber}]`,
      html: emailHtml
    });
  } catch (err) {
    console.error('Error sending passenger driver email:', err);
  }
}

// Driver respond to assignment request (Accept / Reject with Reason)
app.post('/api/bookings/:id/respond-assignment', async (req, res) => {
  try {
    const { response, reason, boardingPoint, droppingPoint, notificationId } = req.body; // response: 'accepted' | 'rejected'
    const booking = await Booking.findById(req.params.id).populate('assignedVendor').populate('assignedDriver');
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (notificationId) {
      await Notification.findByIdAndUpdate(notificationId, { actionStatus: response, isRead: true });
    }

    if (response === 'accepted') {
      booking.driverAcceptance = 'accepted';
      booking.driverRejectionReason = '';
      if (boardingPoint !== undefined) booking.boardingPoint = boardingPoint;
      if (droppingPoint !== undefined) booking.droppingPoint = droppingPoint;
      await booking.save();

      // Send passenger confirmation email with boarding & dropping points if added
      sendPassengerDriverEmail(booking).catch(err => console.error(err));

      // Notify vendor that driver accepted
      if (booking.assignedVendor) {
        const vendorId = booking.assignedVendor._id || booking.assignedVendor;
        await new Notification({
          tenant: 'ems_transport',
          userId: String(vendorId),
          role: 'vendor',
          message: `Driver "${booking.assignedDriver?.name || 'Driver'}" ACCEPTED assignment for booking #${booking.bookingId || booking._id}`,
          bookingId: booking._id,
          type: 'driver_response'
        }).save();
      }
      return res.json({ success: true, booking });
    } else if (response === 'rejected') {
      const driverName = booking.assignedDriver?.name || 'Driver';
      booking.driverAcceptance = 'rejected';
      booking.driverRejectionReason = reason || 'No reason provided';
      booking.assignedDriver = null; // Unassign driver so vendor can re-assign
      await booking.save();

      // Notify vendor with the rejection reason
      if (booking.assignedVendor) {
        const vendorId = booking.assignedVendor._id || booking.assignedVendor;
        await new Notification({
          tenant: 'ems_transport',
          userId: String(vendorId),
          role: 'vendor',
          message: `Driver "${driverName}" REJECTED ride assignment for booking #${booking.bookingId || booking._id}. Reason: ${reason || 'Not specified'}. Please assign another driver.`,
          bookingId: booking._id,
          type: 'driver_response'
        }).save();
      }
      return res.json({ success: true, booking });
    }

    res.status(400).json({ error: 'Invalid response type. Must be accepted or rejected.' });
  } catch (err) {
    console.error('Error handling driver response:', err);
    res.status(500).json({ error: 'Server error processing driver response' });
  }
});

app.put('/api/bookings/:id/cancel', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status: 'canceled' },
      { new: true }
    );
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Notify vendor if cancelled
    if (booking.assignedVendor) {
      await new Notification({
        tenant: 'ems_transport',
        userId: String(booking.assignedVendor),
        role: 'vendor',
        message: `Ride booked by ${booking.passengerName} (${booking.pickup} → ${booking.destination}) was canceled.`
      }).save();
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// ──────────────────────────────────────────────────────────────────
// NOTIFICATION ROUTES
// ──────────────────────────────────────────────────────────────────

// GET all notifications for a user (by userId and role)
app.get('/api/notifications', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) {
      return res.status(400).json({ error: 'userId and role are required' });
    }
    const filter = {
      tenant: 'ems_transport',
      userId,
      role
    };
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(30);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// PUT mark all notifications as read for a user
app.put('/api/notifications/read-all', async (req, res) => {
  try {
    const { userId, role } = req.body;
    if (!userId || !role) {
      return res.status(400).json({ error: 'userId and role are required' });
    }
    await Notification.updateMany(
      { tenant: 'ems_transport', userId, role, isRead: false },
      { isRead: true }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

// Google Maps Directions API endpoint
app.get('/api/directions', async (req, res) => {
  try {
    const { origin, destination } = req.query;

    if (!origin || !destination) {
      return res.status(400).json({ error: 'Origin and destination are required' });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      // Fallback to mock calculation if no API key
      const distance = (origin.length + destination.length) % 15 + 5;
      const duration = distance * 3;
      return res.json({
        distance: { text: `~${distance} km`, value: distance * 1000 },
        duration: { text: `~${duration} mins`, value: duration * 60 }
      });
    }

    const response = await googleMapsClient.directions({
      params: {
        origin,
        destination,
        key: apiKey
      },
      timeout: 5000
    });

    if (response.data.status === 'OK' && response.data.routes.length > 0) {
      const leg = response.data.routes[0].legs[0];
      res.json({
        distance: leg.distance,
        duration: leg.duration
      });
    } else {
      // Fallback to mock calculation if directions fail
      const distance = (origin.length + destination.length) % 15 + 5;
      const duration = distance * 3;
      res.json({
        distance: { text: `~${distance} km`, value: distance * 1000 },
        duration: { text: `~${duration} mins`, value: duration * 60 }
      });
    }
  } catch (error) {
    console.error('Directions error:', error);
    // Fallback to mock calculation
    const { origin = '', destination = '' } = req.query;
    const distance = (origin.length + destination.length) % 15 + 5;
    const duration = distance * 3;
    res.json({
      distance: { text: `~${distance} km`, value: distance * 1000 },
      duration: { text: `~${duration} mins`, value: duration * 60 }
    });
  }
});

app.get('/api/profile/:name', async (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    const logFile = path.join(__dirname, 'api_debug.log');
    const log = (msg) => fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);

    const name = decodeURIComponent(req.params.name).toLowerCase().trim();
    log(`[ProfileAPI] Fetching profile for name: "${name}"`);
    
    // Get list of all databases in the connection cluster
    const adminDb = mongoose.connection.client.db().admin();
    const dbsInfo = await adminDb.listDatabases();
    const tenantDbs = dbsInfo.databases
      .map(d => d.name)
      .filter(dbName => dbName.startsWith('ems_tenant_') || dbName === 'ems_new');

    log(`[ProfileAPI] Tenant databases found: ${JSON.stringify(tenantDbs)}`);
    let candidate = null;
    let matchedDb = null;
    
    for (const dbName of tenantDbs) {
      const emsDb = mongoose.connection.useDb(dbName);
      const candidatesCollection = emsDb.collection('candidates');
      
      const query = {
        $or: [
          { officialEmail: { $regex: new RegExp(name, 'i') } },
          { emailId: { $regex: new RegExp(name, 'i') } },
          { firstName: { $regex: new RegExp(name, 'i') } },
          { lastName: { $regex: new RegExp(name, 'i') } },
          { $expr: { $regexMatch: { input: { $concat: ["$firstName", " ", "$lastName"] }, regex: name, options: "i" } } }
        ]
      };
      
      const found = await candidatesCollection.findOne(query);
      log(`[ProfileAPI] Checked DB "${dbName}": ${found ? `${found.firstName} ${found.lastName}` : 'NULL'}`);
      if (found) {
        candidate = found;
        matchedDb = dbName;
        break; // Stop at first match
      }
    }

    if (candidate) {
      const addr = candidate.presentAddress || {};
      const parts = [addr.addressLine1, addr.addressLine2, addr.city, addr.state, addr.country].filter(Boolean);
      const locationVal = parts.length > 0 ? parts.join(', ') : (candidate.location || '');

      log(`[ProfileAPI] Match found in DB: ${matchedDb}, Email: ${candidate.emailId}`);
      return res.json({
        name: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
        email: candidate.emailId || candidate.officialEmail || '',
        phone: candidate.phone || candidate.workPhone || '',
        location: locationVal,
        photo: candidate.photo || ''
      });
    }

    log('[ProfileAPI] No candidate matched.');
    res.status(404).json({ error: 'User not found in EMS' });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'Server error fetching profile' });
  }
});

// Vendors CRUD APIs
app.get('/api/vendors', async (req, res) => {
  try {
    const vendors = await Vendor.find({ tenant: 'ems_transport' });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

app.post('/api/vendors', async (req, res) => {
  try {
    const { name, phone, email, address, serviceType, username, password } = req.body;

    // Check if vendor already exists
    const existing = await Vendor.findOne({ $or: [{ email }, { username }], tenant: 'ems_transport' });
    if (existing) {
      return res.status(400).json({ error: 'Vendor with this email or username already exists' });
    }

    const newVendor = new Vendor({
      tenant: 'ems_transport',
      name,
      phone,
      email,
      address,
      serviceType: serviceType || 'Cab',
      username,
      password
    });

    const saved = await newVendor.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create vendor' });
  }
});

app.put('/api/vendors/:id', async (req, res) => {
  try {
    const { name, phone, email, address, serviceType, username, password } = req.body;
    const updateData = { name, phone, email, address, serviceType, username };
    if (password) {
      updateData.password = password;
    }
    const updated = await Vendor.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update vendor' });
  }
});

app.delete('/api/vendors/:id', async (req, res) => {
  try {
    const deleted = await Vendor.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete vendor' });
  }
});

// Login API
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Find vendor by username or email
    const vendor = await Vendor.findOne({
      tenant: 'ems_transport',
      $or: [{ username: username }, { email: username }],
      password: password
    });

    if (vendor) {
      return res.json({
        success: true,
        user: {
          name: vendor.name,
          email: vendor.email,
          phone: vendor.phone,
          role: 'vendor',
          id: vendor._id
        }
      });
    }

    // Try finding in Driver
    const driver = await Driver.findOne({
      tenant: 'ems_transport',
      $or: [{ username: username }, { email: username }],
      password: password,
      isActive: true
    });

    if (driver) {
      let resolvedVendorId = driver.vendorId;
      if (!resolvedVendorId && driver.vehicleId) {
        const vehicle = await Vehicle.findById(driver.vehicleId);
        if (vehicle) {
          resolvedVendorId = vehicle.vendorId;
        }
      }
      return res.json({
        success: true,
        user: {
          name: driver.name,
          email: driver.email,
          phone: driver.phone,
          role: 'driver',
          id: driver._id,
          vendorId: resolvedVendorId
        }
      });
    }

    // Try finding in EMS candidate database (multitenant)
    try {
      const u = username.toLowerCase().trim();
      const emsNewDb = mongoose.connection.useDb('ems_new');
      const orgs = await emsNewDb.collection('organizations').find({}).toArray();

      for (const org of orgs) {
        const tenantId = org.tenantId;
        if (!tenantId) continue;
        const dbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(dbName);

        const candidates = await tenantDb.collection('candidates').find({}).toArray();
        const candidate = candidates.find(c => {
          const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
          const email = (c.emailId || '').toLowerCase();
          const offEmail = (c.officialEmail || '').toLowerCase();
          const fName = (c.firstName || '').toLowerCase();
          const lName = (c.lastName || '').toLowerCase();
          return fullName === u || fName === u || lName === u || email === u || offEmail === u;
        });

        if (candidate) {
          // Verify password
          let isMatch = false;
          const storedPassword = candidate.password;
          if (storedPassword) {
            if (storedPassword.startsWith('$2a$') || storedPassword.startsWith('$2b$') || storedPassword.startsWith('$2y$')) {
              isMatch = await bcrypt.compare(password, storedPassword);
            } else {
              isMatch = (password === storedPassword);
            }
          }

          if (isMatch) {
            let emsRole = (candidate.role || 'EMPLOYEE').toLowerCase();
            if (emsRole === 'owner' || emsRole === 'admin') {
              emsRole = 'superadmin';
            }
            return res.json({
              success: true,
              user: {
                name: `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || candidate.emailId,
                email: candidate.emailId || candidate.officialEmail,
                phone: candidate.phone || '',
                role: emsRole,
                id: null
              }
            });
          }
        }
      }
    } catch (dbErr) {
      console.error('Error authenticating against EMS database:', dbErr);
    }

    res.status(401).json({ error: 'Invalid username or password' });
  } catch (error) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ──────────────────────────────────────────────────────────────────
// VEHICLE CATEGORIES ROUTES
// ──────────────────────────────────────────────────────────────────

const DEFAULT_VEHICLE_CATEGORIES = ['Cabs', 'Shuttles', 'Buses', 'Other'];

// GET vehicle categories
app.get('/api/vehicle-categories', async (req, res) => {
  try {
    const db = mongoose.connection.useDb('ems_transport');
    const doc = await db.collection('app_settings').findOne({ key: 'vehicle_categories' });
    const categories = doc ? doc.values : DEFAULT_VEHICLE_CATEGORIES;
    res.json({ categories });
  } catch (err) {
    res.json({ categories: DEFAULT_VEHICLE_CATEGORIES });
  }
});

// POST save vehicle categories (full replace)
app.post('/api/vehicle-categories', async (req, res) => {
  try {
    const { categories } = req.body;
    if (!Array.isArray(categories)) return res.status(400).json({ error: 'categories must be an array' });
    const db = mongoose.connection.useDb('ems_transport');
    await db.collection('app_settings').updateOne(
      { key: 'vehicle_categories' },
      { $set: { key: 'vehicle_categories', values: categories, updatedAt: new Date() } },
      { upsert: true }
    );
    res.json({ success: true, categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save categories' });
  }
});

// ──────────────────────────────────────────────────────────────────
// VEHICLE ROUTES
// ──────────────────────────────────────────────────────────────────

// GET all vehicles (optionally filter by vendorId)
app.get('/api/vehicles', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', isActive: true };
    if (req.query.vendorId) filter.vendorId = req.query.vendorId;
    const vehicles = await Vehicle.find(filter).sort({ category: 1, createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

// POST create vehicle
app.post('/api/vehicles', async (req, res) => {
  try {
    const vehicle = new Vehicle({ ...req.body, tenant: 'ems_transport' });
    await vehicle.save();
    res.status(201).json(vehicle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update vehicle
app.put('/api/vehicles/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { ...req.body },
      { new: true, runValidators: true }
    );
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(vehicle);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE vehicle (soft delete)
app.delete('/api/vehicles/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
});

// ──────────────────────────────────────────────────────────────────
// DRIVER (TRANSPORT PERSONNEL) ROUTES
// ──────────────────────────────────────────────────────────────────

// GET all active drivers
app.get('/api/drivers', async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', isActive: true };
    if (req.query.vendorId) {
      const vehicles = await Vehicle.find({ tenant: 'ems_transport', vendorId: req.query.vendorId, isActive: true });
      const vehicleIds = vehicles.map(v => v._id);

      filter.$or = [
        { vendorId: req.query.vendorId },
        { vehicleId: { $in: vehicleIds } }
      ];
    }
    const drivers = await Driver.find(filter).populate('vehicleId').sort({ createdAt: -1 });
    res.json(drivers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch drivers' });
  }
});

// POST create driver
app.post('/api/drivers', async (req, res) => {
  try {
    const { username, email } = req.body;
    // Check duplication
    const dup = await Driver.findOne({
      tenant: 'ems_transport',
      $or: [{ username }, { email }]
    });
    if (dup) {
      return res.status(400).json({ error: 'Username or Email already registered' });
    }
    const driver = new Driver({ ...req.body, tenant: 'ems_transport' });
    await driver.save();
    res.status(201).json(driver);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT update driver
app.put('/api/drivers/:id', async (req, res) => {
  try {
    const driver = await Driver.findByIdAndUpdate(
      req.params.id,
      { ...req.body },
      { new: true, runValidators: true }
    );
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    res.json(driver);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE driver (soft delete)
app.delete('/api/drivers/:id', async (req, res) => {
  try {
    const driver = await Driver.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!driver) return res.status(404).json({ error: 'Driver not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete driver' });
  }
});

// GET user role and ID by username
app.get('/api/user-role/:username', async (req, res) => {
  try {
    const username = req.params.username.toLowerCase();

    // Check Vendor
    const vendor = await Vendor.findOne({
      tenant: 'ems_transport',
      $or: [
        { username: new RegExp(`^${username}$`, 'i') },
        { email: new RegExp(`^${username}$`, 'i') },
        { name: new RegExp(`^${username}$`, 'i') }
      ]
    });
    if (vendor) {
      return res.json({ role: 'vendor', id: String(vendor._id) });
    }

    // Check Driver
    const driver = await Driver.findOne({
      tenant: 'ems_transport',
      $or: [
        { username: new RegExp(`^${username}$`, 'i') },
        { email: new RegExp(`^${username}$`, 'i') },
        { name: new RegExp(`^${username}$`, 'i') }
      ]
    });
    if (driver) {
      let resolvedVendorId = driver.vendorId;
      if (!resolvedVendorId && driver.vehicleId) {
        const vehicle = await Vehicle.findById(driver.vehicleId);
        if (vehicle) {
          resolvedVendorId = vehicle.vendorId;
        }
      }
      return res.json({ role: 'driver', id: String(driver._id), vendorId: resolvedVendorId ? String(resolvedVendorId) : null });
    }

    // Check EMS database for candidate details and role
    try {
      const emsNewDb = mongoose.connection.useDb('ems_new');
      const orgs = await emsNewDb.collection('organizations').find({}).toArray();

      for (const org of orgs) {
        const tenantId = org.tenantId;
        if (!tenantId) continue;
        const dbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(dbName);

        const candidates = await tenantDb.collection('candidates').find({}).toArray();
        const candidate = candidates.find(c => {
          const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
          const email = (c.emailId || '').toLowerCase();
          const offEmail = (c.officialEmail || '').toLowerCase();
          const fName = (c.firstName || '').toLowerCase();
          const lName = (c.lastName || '').toLowerCase();
          return fullName === username || fName === username || lName === username || email === username || offEmail === username;
        });

        if (candidate) {
          let emsRole = (candidate.role || 'EMPLOYEE').toLowerCase();
          if (emsRole === 'owner' || emsRole === 'admin') {
            emsRole = 'superadmin';
          }
          return res.json({ role: emsRole, id: null });
        }
      }
    } catch (dbErr) {
      console.error('Error fetching EMS candidate role:', dbErr);
    }

    // Default to passenger
    res.json({ role: 'passenger', id: null });
  } catch (err) {
    res.status(500).json({ error: 'Failed to look up user role' });
  }
});

// GET dashboard summary stats
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    // 1. Bookings stats
    const totalBookings = await Booking.countDocuments({ tenant: 'ems_transport' });
    const upcomingBookings = await Booking.countDocuments({ tenant: 'ems_transport', status: 'upcoming' });
    const completedBookings = await Booking.countDocuments({ tenant: 'ems_transport', status: 'completed' });
    const cancelledBookings = await Booking.countDocuments({ tenant: 'ems_transport', status: 'cancelled' });

    // Sum of completed ride prices for revenue
    const completedRides = await Booking.find({ tenant: 'ems_transport', status: 'completed' });
    const totalRevenue = completedRides.reduce((sum, b) => sum + (Number(b.price) || 0), 0);

    // 2. Vehicles stats
    const totalVehicles = await Vehicle.countDocuments({ tenant: 'ems_transport', isActive: true });
    const vehiclesList = await Vehicle.find({ tenant: 'ems_transport', isActive: true });
    const vehicleCategories = {};
    vehiclesList.forEach(v => {
      const cat = v.category || 'Standard';
      vehicleCategories[cat] = (vehicleCategories[cat] || 0) + 1;
    });

    // 3. Vendors stats
    const totalVendors = await Vendor.countDocuments({ tenant: 'ems_transport', isActive: true });
    const vendorsList = await Vendor.find({ tenant: 'ems_transport', isActive: true }).sort({ createdAt: -1 });

    // 4. Drivers stats
    const totalDrivers = await Driver.countDocuments({ tenant: 'ems_transport', isActive: true });
    const driversList = await Driver.find({ tenant: 'ems_transport', isActive: true }).populate('vehicleId').sort({ createdAt: -1 });

    // 5. All Bookings
    const allBookingsRaw = await Booking.find({ tenant: 'ems_transport' }).sort({ date: -1 });

    const roleMap = {};
    try {
      const emsNewDb = mongoose.connection.useDb('ems_new');
      const orgs = await emsNewDb.collection('organizations').find({}).toArray();

      for (const org of orgs) {
        const tenantId = org.tenantId;
        if (!tenantId) continue;
        const dbName = `ems_tenant_${tenantId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(dbName);
        const candidates = await tenantDb.collection('candidates').find({}).toArray();
        candidates.forEach(c => {
          const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
          let emsRole = (c.role || 'EMPLOYEE').toLowerCase();
          if (emsRole === 'owner' || emsRole === 'admin') {
            emsRole = 'superadmin';
          }
          roleMap[fullName] = emsRole;

          const fName = (c.firstName || '').toLowerCase();
          roleMap[fName] = emsRole;
        });
      }
    } catch (e) {
      console.error('Error mapping passenger roles:', e);
    }

    const allBookings = allBookingsRaw.map(b => {
      const bookingObj = b.toObject();
      const pName = (bookingObj.passengerName || '').trim().toLowerCase();
      bookingObj.passengerRole = roleMap[pName] || 'employee';
      return bookingObj;
    });

    // Fetch transport settings
    const defaultTransportDeductions = {
      roles: [
        { name: 'EMPLOYEE', enabled: true, type: 'percent', value: 50 },
        { name: 'ADMIN', enabled: true, type: 'percent', value: 20 },
        { name: 'OWNER', enabled: true, type: 'percent', value: 10 }
      ]
    };

    let transportDeductions = null;
    try {
      const emsNewDb = mongoose.connection.useDb('ems_new');
      const org = await emsNewDb.collection('organizations').findOne({});
      if (org && org.generalSettings && org.generalSettings.transportDeductions) {
        transportDeductions = org.generalSettings.transportDeductions;
      } else {
        transportDeductions = defaultTransportDeductions;
      }
    } catch (e) {
      console.error('Error loading transport deductions:', e);
      transportDeductions = defaultTransportDeductions;
    }

    res.json({
      bookings: {
        total: totalBookings,
        upcoming: upcomingBookings,
        completed: completedBookings,
        cancelled: cancelledBookings,
        revenue: totalRevenue
      },
      vehicles: {
        total: totalVehicles,
        categories: vehicleCategories
      },
      vendors: {
        total: totalVendors,
        list: vendorsList
      },
      drivers: {
        total: totalDrivers,
        list: driversList
      },
      allBookings,
      transportDeductions
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch dashboard statistics: ' + err.message });
  }
});

app.get('/api/transport-settings', async (req, res) => {
  try {
    const emsNewDb = mongoose.connection.useDb('ems_new');
    let tenantId = null;

    const username = (req.query.username || '').trim().toLowerCase();
    if (username) {
      const orgs = await emsNewDb.collection('organizations').find({}).toArray();
      for (const org of orgs) {
        const tId = org.tenantId;
        if (!tId) continue;
        const dbName = `ems_tenant_${tId.toLowerCase().trim()}`;
        const tenantDb = mongoose.connection.useDb(dbName);
        const candidates = await tenantDb.collection('candidates').find({}).toArray();
        const candidate = candidates.find(c => {
          const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
          const email = (c.emailId || '').toLowerCase();
          const offEmail = (c.officialEmail || '').toLowerCase();
          const fName = (c.firstName || '').toLowerCase();
          const lName = (c.lastName || '').toLowerCase();
          return fullName === username || fName === username || lName === username || email === username || offEmail === username;
        });
        if (candidate) {
          tenantId = tId;
          break;
        }
      }
    }

    let org = null;
    if (tenantId) {
      org = await emsNewDb.collection('organizations').findOne({ tenantId: new RegExp(`^${tenantId}$`, 'i') });
    }

    if (!org || !org.generalSettings || !org.generalSettings.transportDeductions) {
      const allOrgs = await emsNewDb.collection('organizations').find({}).toArray();
      org = allOrgs.find(o => o.generalSettings && o.generalSettings.transportDeductions && o.generalSettings.transportDeductions.guidelines && o.generalSettings.transportDeductions.guidelines.length > 0) || allOrgs[0];
    }

    const defaultTransportDeductions = {
      roles: [
        { name: 'EMPLOYEE', enabled: true, type: 'percent', value: 50 },
        { name: 'ADMIN', enabled: true, type: 'percent', value: 20 },
        { name: 'OWNER', enabled: true, type: 'percent', value: 10 }
      ],
      guidelines: []
    };
    res.json(org?.generalSettings?.transportDeductions || defaultTransportDeductions);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch transport settings' });
  }
});

app.post('/api/clear-data', async (req, res) => {
  try {
    await Booking.deleteMany({ tenant: 'ems_transport' });
    await PaymentMethod.deleteMany({ tenant: 'ems_transport' });
    await Vendor.deleteMany({ tenant: 'ems_transport' });
    await Vehicle.deleteMany({ tenant: 'ems_transport' });
    await Driver.deleteMany({ tenant: 'ems_transport' });
    await Notification.deleteMany({ tenant: 'ems_transport' });

    res.json({ success: true, message: 'All data for this organization has been cleared successfully.' });
  } catch (error) {
    console.error('Failed to clear data:', error);
    res.status(500).json({ error: 'Failed to clear organization data' });
  }
});

app.get('/api/platform-settings', async (req, res) => {
  try {
    const emsNewDb = mongoose.connection.useDb('ems_new');
    const settings = await emsNewDb.collection('platformsettings').findOne({ identifier: 'global' });
    const defaultSettings = {
      demoRequestEmail: 'superadmin@calems.com',
      contactUsEmail: 'support@calems.com',
      contactPhone: '+1 (800) 555-0199',
      contactAddress: '123 EMS Boulevard, Suite 500\nSan Francisco, CA 94105'
    };
    res.json(settings || defaultSettings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch platform settings' });
  }
});

app.get('/api/transport-plan', async (req, res) => {
  try {
    const emsNewDb = mongoose.connection.useDb('ems_new');
    const plan = await emsNewDb.collection('subscriptionplans').findOne({ name: /transport/i });
    const defaultPlan = {
      name: 'Transport',
      price: 99.00,
      features: ['---']
    };
    res.json(plan || defaultPlan);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch transport subscription plan' });
  }
});

// ── CONFIGURATIONS ENDPOINTS ──────────────────────────────────────────────
// Helper: get or initialize default config
async function getOrCreateAppConfig() {
  let config = await AppConfig.findOne({ tenant: 'ems_transport' });
  if (!config) {
    config = new AppConfig({
      tenant: 'ems_transport',
      fares: [
        { vehicleType: 'Cab', baseFare: 5, perMileRate: 1.5, roleDiscounts: { employee: 0, manager: 10, superadmin: 20, driver: 0, vendor: 0 } },
        { vehicleType: 'Executive SUV', baseFare: 12, perMileRate: 3.0, roleDiscounts: { employee: 0, manager: 5, superadmin: 15, driver: 0, vendor: 0 } },
        { vehicleType: 'Electric Cab', baseFare: 7, perMileRate: 2.0, roleDiscounts: { employee: 5, manager: 15, superadmin: 25, driver: 0, vendor: 0 } },
        { vehicleType: 'Shuttle Van', baseFare: 15, perMileRate: 2.5, roleDiscounts: { employee: 10, manager: 20, superadmin: 30, driver: 0, vendor: 0 } }
      ],
      announcements: [
        { title: 'Welcome to calRide Transport Portal', message: 'Book, manage, and track all corporate transportation seamlessly.', priority: 'info', targetRole: 'All' },
        { title: 'Regular Fleet Inspection Notice', message: 'All active drivers must submit quarterly vehicle safety logs.', priority: 'alert', targetRole: 'Drivers' }
      ],
      rules: [
        { title: 'Advance Booking Requirement', description: 'Rides should be requested at least 30 minutes prior to departure.', category: 'Booking' },
        { title: 'Cancellation Policy', description: 'Cancellations within 15 minutes of pickup will log a notice for the vendor.', category: 'Policies' },
        { title: 'Driver Code of Conduct', description: 'Drivers must wear uniform/ID badge and verify passenger before pickup.', category: 'Drivers' }
      ]
    });
    await config.save();
  }
  return config;
}

function calculateExpiration(durationValue, durationUnit, customExpiresAt) {
  if (customExpiresAt) {
    const d = new Date(customExpiresAt);
    return isNaN(d.getTime()) ? null : d;
  }
  if (!durationValue || durationUnit === 'permanent' || durationUnit === 'forever') return null;
  const num = parseFloat(durationValue);
  if (isNaN(num) || num <= 0) return null;
  const now = new Date();
  if (durationUnit === 'hours' || durationUnit === 'h') return new Date(now.getTime() + num * 60 * 60 * 1000);
  if (durationUnit === 'days' || durationUnit === 'd') return new Date(now.getTime() + num * 24 * 60 * 60 * 1000);
  if (durationUnit === 'weeks' || durationUnit === 'w') return new Date(now.getTime() + num * 7 * 24 * 60 * 60 * 1000);
  return null;
}

// GET all configuration data
app.get('/api/configurations', async (req, res) => {
  try {
    const config = await getOrCreateAppConfig();
    // Filter out expired announcements automatically
    const now = new Date();
    const activeAnnouncements = (config.announcements || []).filter(a => {
      if (!a.expiresAt) return true;
      return new Date(a.expiresAt) > now;
    });
    res.json({
      ...config.toObject(),
      announcements: activeAnnouncements
    });
  } catch (err) {
    console.error('Error fetching configurations:', err);
    res.status(500).json({ error: 'Server error loading configurations' });
  }
});

// PUT update fares matrix
app.put('/api/configurations/fares', async (req, res) => {
  try {
    const { fares } = req.body;
    const config = await getOrCreateAppConfig();
    config.fares = fares;
    await config.save();
    res.json({ success: true, fares: config.fares });
  } catch (err) {
    console.error('Error updating fares:', err);
    res.status(500).json({ error: 'Failed to update fare configurations' });
  }
});

// POST add announcement
app.post('/api/configurations/announcements', async (req, res) => {
  try {
    const { title, message, priority, targetRole, durationValue, durationUnit, customExpiresAt } = req.body;
    const config = await getOrCreateAppConfig();
    const expiresAt = calculateExpiration(durationValue, durationUnit, customExpiresAt);

    config.announcements.unshift({
      title,
      message,
      priority: priority || 'info',
      targetRole: targetRole || 'All',
      duration: durationValue && durationUnit ? `${durationValue} ${durationUnit}` : 'permanent',
      expiresAt,
      active: true,
      createdAt: new Date()
    });
    await config.save();
    const now = new Date();
    const active = config.announcements.filter(a => !a.expiresAt || new Date(a.expiresAt) > now);
    res.status(201).json({ success: true, announcements: active });
  } catch (err) {
    console.error('Error adding announcement:', err);
    res.status(500).json({ error: 'Failed to add announcement' });
  }
});

// DELETE announcement
app.delete('/api/configurations/announcements/:id', async (req, res) => {
  try {
    const config = await getOrCreateAppConfig();
    config.announcements = config.announcements.filter(a => String(a._id) !== String(req.params.id));
    await config.save();
    const now = new Date();
    const active = config.announcements.filter(a => !a.expiresAt || new Date(a.expiresAt) > now);
    res.json({ success: true, announcements: active });
  } catch (err) {
    console.error('Error deleting announcement:', err);
    res.status(500).json({ error: 'Failed to delete announcement' });
  }
});

// POST add rule
app.post('/api/configurations/rules', async (req, res) => {
  try {
    const { title, description, category } = req.body;
    const config = await getOrCreateAppConfig();
    config.rules.unshift({
      title,
      description,
      category: category || 'General',
      active: true,
      createdAt: new Date()
    });
    await config.save();
    res.status(201).json({ success: true, rules: config.rules });
  } catch (err) {
    console.error('Error adding rule:', err);
    res.status(500).json({ error: 'Failed to add rule' });
  }
});

// DELETE rule
app.delete('/api/configurations/rules/:id', async (req, res) => {
  try {
    const config = await getOrCreateAppConfig();
    config.rules = config.rules.filter(r => String(r._id) !== String(req.params.id));
    await config.save();
    res.json({ success: true, rules: config.rules });
  } catch (err) {
    console.error('Error deleting rule:', err);
    res.status(500).json({ error: 'Failed to delete rule' });
  }
});

// ── SUPPORT & COMPLIANCE TICKETS ENDPOINTS ────────────────────────────────
// GET tickets (all for admin/vendor, or user-specific)
app.get('/api/support-tickets', async (req, res) => {
  try {
    const { submittedBy, userRole } = req.query;
    let filter = { tenant: 'ems_transport' };
    if (submittedBy && userRole !== 'superadmin') {
      filter.submittedBy = submittedBy;
    }
    const tickets = await SupportTicket.find(filter).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    console.error('Error fetching support tickets:', err);
    res.status(500).json({ error: 'Failed to fetch support tickets' });
  }
});

// PUT update support email config
app.put('/api/configurations/support-email', async (req, res) => {
  try {
    const { supportEmail, emailNotifications } = req.body;
    const config = await getOrCreateAppConfig();
    if (supportEmail) config.supportEmail = supportEmail;
    if (typeof emailNotifications === 'boolean') config.emailNotifications = emailNotifications;
    await config.save();
    res.json({ success: true, supportEmail: config.supportEmail, emailNotifications: config.emailNotifications });
  } catch (err) {
    console.error('Error updating support email config:', err);
    res.status(500).json({ error: 'Failed to update support email settings' });
  }
});

// POST create ticket
app.post('/api/support-tickets', async (req, res) => {
  try {
    const { submittedBy, userRole, category, subject, bookingId, priority, description } = req.body;
    const count = await SupportTicket.countDocuments({ tenant: 'ems_transport' });
    const ticketId = `TCK-${1001 + count}`;

    const newTicket = new SupportTicket({
      tenant: 'ems_transport',
      ticketId,
      submittedBy: submittedBy || 'Anonymous User',
      userRole: userRole || 'passenger',
      category: category || 'Support Ticket',
      subject,
      bookingId: bookingId || '',
      priority: priority || 'Medium',
      description,
      status: 'Open',
      responses: []
    });

    await newTicket.save();

    // Trigger email notification to configured Support & Compliance email
    try {
      const config = await getOrCreateAppConfig();
      if (config.emailNotifications && config.supportEmail) {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; padding: 20px; color: #111827; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #fbbf24; margin-top: 0;">🎫 New ${category} Raised</h2>
            <p>A new ticket/report has been submitted in <strong>calRide Transport Portal</strong>.</p>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Ticket ID:</td><td style="padding: 8px; font-weight: bold;">${ticketId}</td></tr>
              <tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Category:</td><td style="padding: 8px;">${category}</td></tr>
              <tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Priority:</td><td style="padding: 8px; font-weight: bold; color: ${priority === 'Urgent' ? '#dc2626' : '#d97706'};">${priority}</td></tr>
              <tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Submitted By:</td><td style="padding: 8px;">${submittedBy} (${userRole})</td></tr>
              ${bookingId ? `<tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Booking Ref:</td><td style="padding: 8px;">${bookingId}</td></tr>` : ''}
              <tr><td style="padding: 8px; font-weight: bold; color: #4b5563;">Subject:</td><td style="padding: 8px; font-weight: bold;">${subject}</td></tr>
            </table>

            <div style="background: #f9fafb; padding: 15px; border-radius: 8px; border-left: 4px solid #fbbf24; margin-bottom: 20px;">
              <strong style="display: block; margin-bottom: 5px; color: #374151;">Description / Report Content:</strong>
              <p style="margin: 0; color: #1f2937; line-height: 1.5;">${description}</p>
            </div>

            <p style="font-size: 12px; color: #9ca3af; margin-bottom: 0;">This email was sent automatically to the configured support inbox for calRide.</p>
          </div>
        `;

        await sendEmail({
          to: config.supportEmail,
          subject: `[${ticketId}] New ${category}: ${subject}`,
          html: emailHtml
        });
      }
    } catch (mailErr) {
      console.error('Error dispatching support ticket email:', mailErr);
    }

    res.status(201).json({ success: true, ticket: newTicket });
  } catch (err) {
    console.error('Error creating support ticket:', err);
    res.status(500).json({ error: 'Failed to create support ticket' });
  }
});

// PUT update ticket status
app.put('/api/support-tickets/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json({ success: true, ticket });
  } catch (err) {
    console.error('Error updating ticket status:', err);
    res.status(500).json({ error: 'Failed to update ticket status' });
  }
});

// POST reply to ticket
app.post('/api/support-tickets/:id/reply', async (req, res) => {
  try {
    const { sender, role, message } = req.body;
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

    ticket.responses.push({
      sender,
      role: role || 'user',
      message,
      createdAt: new Date()
    });

    // Automatically update status to 'In Progress' if open
    if (ticket.status === 'Open') {
      ticket.status = 'In Progress';
    }

    await ticket.save();
    res.json({ success: true, ticket });
  } catch (err) {
    console.error('Error adding ticket reply:', err);
    res.status(500).json({ error: 'Failed to add reply' });
  }
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});





