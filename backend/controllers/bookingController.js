const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const BillingAddress = require('../models/BillingAddress');
const PaymentMethod = require('../models/PaymentMethod');
const AppConfig = require('../models/AppConfig');
const Notification = require('../models/Notification');
const { sendDriverAssignmentEmail } = require('../services/emailService');

const getBookedSeats = async (req, res) => {
  try {
    const { vehicleType, date } = req.query;
    const filter = {
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      vehicleType,
      status: { $ne: 'canceled' }
    };
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    const bookings = await Booking.find(filter);
    const bookedSeats = [];
    bookings.forEach(b => {
      if (b.selectedSeat) {
        b.selectedSeat.split(',').forEach(s => {
          const trimmed = s.trim();
          if (trimmed) bookedSeats.push(trimmed);
        });
      }
    });
    res.json(bookedSeats);
  } catch (error) {
    console.error('Error fetching booked seats:', error);
    res.status(500).json({ error: 'Failed to fetch booked seats' });
  }
};

const getBookings = async (req, res) => {
  try {
    const filter = { tenant: 'ems_transport', emsTenantId: req.emsTenantId };
    const limit = parseInt(req.query.limit) || 100;
    const skip = parseInt(req.query.skip) || 0;

    const bookings = await Booking.find(filter)
      .populate('assignedVendor')
      .populate('assignedDriver')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createBooking = async (req, res) => {
  try {
    const { pickup, destination, passengers, date, vehicleType, price, paymentMethod, passengerName, passengerEmail, passengerId } = req.body;
    
    let config = await AppConfig.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    
    // Check booking limit rules
    let limit = Infinity;
    if (config && config.rules) {
      const bookingRules = config.rules.filter(r => r.active !== false && (
        (r.title && r.title.toLowerCase().includes('number of bookings')) ||
        (r.category && r.category.toLowerCase() === 'booking') ||
        (r.description && r.description.toLowerCase().includes('booking can be done'))
      ));
      
      for (const rule of bookingRules) {
        const text = ((rule.title || '') + ' ' + (rule.description || '')).toLowerCase();
        if (text.includes('twice') || text.includes('2 times') || text.includes('two times') || text.includes('only twice')) {
          limit = 2;
        } else if (text.includes('once') || text.includes('1 time') || text.includes('one time') || text.includes('only once')) {
          limit = 1;
        }
      }
    }

    if (limit < Infinity) {
      const bookingDate = new Date(date || new Date());
      const startOfDay = new Date(bookingDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(bookingDate);
      endOfDay.setHours(23, 59, 59, 999);

      const nameToMatch = (passengerName || 'Employee').trim();
      const count = await Booking.countDocuments({
        tenant: 'ems_transport',
        emsTenantId: req.emsTenantId,
        passengerName: { $regex: new RegExp(`^${nameToMatch}$`, 'i') },
        status: { $ne: 'canceled' },
        date: { $gte: startOfDay, $lte: endOfDay }
      });

      if (count >= limit) {
        return res.status(400).json({
          error: `Booking limit exceeded. Based on active rules, you can only book up to ${limit} time(s) per day.`
        });
      }
    }

    const prefix = config?.bookingIdPrefix || 'BK-';
    const startNum = config?.bookingIdStart ?? 1000;

    const lastBooking = await Booking.findOne({ tenant: 'ems_transport', emsTenantId: req.emsTenantId })
      .sort({ createdAt: -1 });

    let nextNum = startNum;
    if (lastBooking && lastBooking.bookingId) {
      const match = lastBooking.bookingId.match(/\d+$/) || lastBooking.bookingId.match(/\d+/);
      if (match) {
        const lastNum = parseInt(match[0]);
        if (lastNum >= startNum) {
          nextNum = lastNum + 1;
        }
      }
    }
    const bookingId = `${prefix}${nextNum}`;

    let calculatedPrice = price || 25;
    if (config && config.fares && config.fares.length > 0) {
      const fareObj = config.fares.find(f => f.vehicleType.toLowerCase().trim() === (vehicleType || '').toLowerCase().trim());
      if (fareObj) {
        calculatedPrice = fareObj.baseFare + (fareObj.perMileRate * 10);
        const userRole = (req.user && req.user.role) ? req.user.role.toLowerCase() : 'employee';
        const discountPercent = (fareObj.roleDiscounts && fareObj.roleDiscounts[userRole]) ? fareObj.roleDiscounts[userRole] : 0;
        calculatedPrice = calculatedPrice * (1 - (discountPercent / 100));
      }
    }

    const newBooking = new Booking({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      bookingId,
      pickup,
      destination,
      passengers: passengers || 1,
      passengerName: passengerName || 'Employee',
      passengerEmail: passengerEmail || '',
      passengerId: passengerId || '',
      date: date || new Date(),
      status: 'upcoming',
      vehicleType,
      price: calculatedPrice,
      paymentMethod: paymentMethod || 'Salary Deduction'
    });
    const savedBooking = await newBooking.save();
    
    const execNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      userId: 'Transport Executive',
      role: 'passenger',
      message: `New booking request ${bookingId} submitted by ${passengerName || 'Employee'}.`,
      bookingId: savedBooking._id,
      type: 'general'
    });
    await execNotif.save();

    res.status(201).json(savedBooking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create booking' });
  }
};

const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status: 'canceled' },
      { new: true }
    );
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
};

const respondExecutive = async (req, res) => {
  try {
    const { action, vendorId } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    if (action === 'accepted') {
      booking.executiveResponse = 'accepted';
      if (vendorId) {
        booking.assignedVendor = vendorId;
      }
    } else {
      booking.executiveResponse = 'rejected';
      booking.executiveRejectionReason = req.body.reason || '';
      booking.status = 'canceled';
    }
    await booking.save();
    
    if (vendorId) {
      const newNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: vendorId,
        role: 'vendor',
        message: `New booking ${booking.bookingId} forwarded for driver assignment.`,
        bookingId: booking._id,
        type: 'general'
      });
      await newNotif.save();
    }

    const passengerNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: booking.passengerName,
      role: 'passenger',
      message: action === 'accepted'
        ? `Your ride booking request ${booking.bookingId} has been approved by the Transport Executive and forwarded to vendor partner.`
        : `Your ride booking request ${booking.bookingId} was declined by the Transport Executive${booking.executiveRejectionReason ? ': ' + booking.executiveRejectionReason : '.'}`,
      bookingId: booking._id,
      type: 'general'
    });
    await passengerNotif.save();
    
    res.json(booking);
  } catch (error) {
    console.error('Executive respond error:', error);
    res.status(500).json({ error: 'Failed to respond to booking' });
  }
};

const assignDriver = async (req, res) => {
  try {
    const { driverId } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.assignedDriver = driverId;
    booking.driverAcceptance = 'pending';
    await booking.save();
    
    const newNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: driverId,
      role: 'driver',
      message: `You have been assigned to trip ${booking.bookingId} from ${booking.pickup} to ${booking.destination}.`,
      bookingId: booking._id,
      type: 'driver_assignment_request',
      actionStatus: 'pending'
    });
    await newNotif.save();
    
    res.json(booking);
  } catch (error) {
    console.error('Vendor assign driver error:', error);
    res.status(500).json({ error: 'Failed to assign driver' });
  }
};

const unassignDriver = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.assignedDriver = undefined;
    booking.driverAcceptance = undefined;
    await booking.save();
    
    // Clean up assignment notifications
    await Notification.deleteMany({
      bookingId: booking._id,
      type: 'driver_assignment_request'
    });
    
    res.json(booking);
  } catch (error) {
    console.error('Vendor unassign driver error:', error);
    res.status(500).json({ error: 'Failed to unassign driver' });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.status = status;
    await booking.save();

    const msg = status === 'pickedup' 
      ? `Your trip ${booking.bookingId} has started. Driver has picked you up.`
      : `Your trip ${booking.bookingId} is completed. You have reached your destination.`;

    const passengerNotif = new Notification({
      tenant: 'ems_transport',
      emsTenantId: booking.emsTenantId,
      userId: booking.passengerName,
      role: 'passenger',
      message: msg,
      bookingId: booking._id,
      type: 'general'
    });
    await passengerNotif.save();

    if (booking.assignedVendor) {
      const vendorNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: booking.assignedVendor.toString(),
        role: 'vendor',
        message: `Driver updated trip status for booking ${booking.bookingId} to ${status}.`,
        bookingId: booking._id,
        type: 'general'
      });
      await vendorNotif.save();
    }
    
    res.json(booking);
  } catch (error) {
    console.error('Driver update status error:', error);
    res.status(500).json({ error: 'Failed to update ride progress status' });
  }
};

const respondAssignment = async (req, res) => {
  try {
    // Frontend sends { response: 'accepted'|'rejected', boardingPoint, droppingPoint, notificationId, reason }
    const { response, accept, notificationId, boardingPoint, droppingPoint, reason } = req.body;
    // Support both 'response' string (new) and 'accept' boolean (legacy)
    const isAccepted = response === 'accepted' || accept === true;

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    
    booking.driverAcceptance = isAccepted ? 'accepted' : 'rejected';
    if (isAccepted) {
      booking.status = 'upcoming';
      if (boardingPoint) booking.boardingPoint = boardingPoint;
      if (droppingPoint) booking.droppingPoint = droppingPoint;
      booking.declinedDriver = null;
      booking.driverRejectionReason = '';
    } else {
      if (booking.assignedDriver) {
        booking.declinedDriver = booking.assignedDriver;
      }
      booking.assignedDriver = undefined;
      booking.driverAcceptance = 'rejected';
      if (reason) {
        booking.driverRejectionReason = reason;
      }
    }
    await booking.save();
    
    if (notificationId) {
      await Notification.findByIdAndUpdate(notificationId, { actionStatus: isAccepted ? 'accepted' : 'rejected' });
    }
    
    if (booking.assignedVendor) {
      const msg = isAccepted
        ? `Driver accepted trip assignment for booking ${booking.bookingId}.`
        : `Driver declined trip assignment for booking ${booking.bookingId}${reason ? `: ${reason}` : '.'}`;

      const vendorNotif = new Notification({
        tenant: 'ems_transport',
        emsTenantId: booking.emsTenantId,
        userId: booking.assignedVendor.toString(),
        role: 'vendor',
        message: msg,
        bookingId: booking._id,
        type: 'general'
      });
      await vendorNotif.save();
    }

    if (isAccepted) {
      try {
        const Driver = mongoose.model('Driver');
        const Vehicle = mongoose.model('Vehicle');
        const driverRecord = await Driver.findById(booking.assignedDriver);
        if (driverRecord) {
          const vehicleRecord = driverRecord.vehicleId ? await Vehicle.findById(driverRecord.vehicleId) : null;
          await sendDriverAssignmentEmail(booking, driverRecord, vehicleRecord);
        }
      } catch (emailErr) {
        console.error('Error sending driver acceptance email:', emailErr);
        return res.status(500).json({ error: `Failed to send driver assignment email: ${emailErr.message || emailErr}` });
      }
    }

    res.json(booking);
  } catch (error) {
    console.error('respondAssignment error:', error);
    res.status(500).json({ error: 'Failed to respond to assignment' });
  }
};

const getBillingAddresses = async (req, res) => {
  try {
    const addresses = await BillingAddress.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    res.json(addresses);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createBillingAddress = async (req, res) => {
  try {
    const { addressLine1, city, country, isDefault } = req.body;
    if (isDefault) {
      await BillingAddress.updateMany({ tenant: 'ems_transport', emsTenantId: req.emsTenantId }, { isDefault: false });
    }
    const newAddress = new BillingAddress({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      addressLine1,
      city,
      country,
      isDefault: isDefault || false
    });
    const savedAddress = await newAddress.save();
    res.status(201).json(savedAddress);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add billing address' });
  }
};

const getPaymentMethods = async (req, res) => {
  try {
    const methods = await PaymentMethod.find({ tenant: 'ems_transport', emsTenantId: req.emsTenantId });
    res.json(methods);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch payment methods' });
  }
};

const createPaymentMethod = async (req, res) => {
  try {
    const { type, details, isDefault } = req.body;
    if (isDefault) {
      await PaymentMethod.updateMany({ tenant: 'ems_transport', emsTenantId: req.emsTenantId }, { isDefault: false });
    }
    const newMethod = new PaymentMethod({
      tenant: 'ems_transport',
      emsTenantId: req.emsTenantId,
      type,
      details,
      isDefault: isDefault || false
    });
    const savedMethod = await newMethod.save();
    res.status(201).json(savedMethod);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add payment method' });
  }
};

module.exports = {
  getBookings,
  getBookedSeats,
  createBooking,
  cancelBooking,
  respondExecutive,
  assignDriver,
  unassignDriver,
  updateStatus,
  respondAssignment,
  getBillingAddresses,
  createBillingAddress,
  getPaymentMethods,
  createPaymentMethod
};
