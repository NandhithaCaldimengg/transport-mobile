const express = require('express');
const router = express.Router();
const {
  getTickets,
  createTicket,
  replyToTicket,
  updateTicketStatus
} = require('../controllers/supportController');

router.get('/', getTickets);
router.post('/', createTicket);
router.post('/:id/reply', replyToTicket);
router.put('/:id/status', updateTicketStatus);

module.exports = router;
