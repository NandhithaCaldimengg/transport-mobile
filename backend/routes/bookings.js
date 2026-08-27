const express = require('express');
const router = express.Router();
const {
  getBookings,
  getBookedSeats,
  createBooking,
  cancelBooking,
  respondExecutive,
  assignDriver,
  unassignDriver,
  updateStatus,
  respondAssignment
} = require('../controllers/bookingController');

router.get('/', getBookings);
router.post('/', createBooking);
router.get('/booked-seats', getBookedSeats);
router.put('/:id/cancel', cancelBooking);
router.put('/:id/executive-respond', respondExecutive);
router.put('/:id/vendor-assign-driver', assignDriver);
router.put('/:id/vendor-unassign-driver', unassignDriver);
router.put('/:id/driver-update-status', updateStatus);
router.post('/:id/respond-assignment', respondAssignment);

module.exports = router;
