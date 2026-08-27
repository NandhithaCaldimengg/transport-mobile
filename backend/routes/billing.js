const express = require('express');
const router = express.Router();
const {
  getBillingAddresses,
  createBillingAddress,
  getPaymentMethods,
  createPaymentMethod
} = require('../controllers/bookingController');

// Billing Addresses routes
router.get('/billing-addresses', getBillingAddresses);
router.post('/billing-addresses', createBillingAddress);

// Payment Methods routes
router.get('/payment-methods', getPaymentMethods);
router.post('/payment-methods', createPaymentMethod);

module.exports = router;
