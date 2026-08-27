const express = require('express');
const router = express.Router();
const {
  getConfigurations,
  updateModulePrefs,
  updateBookingIdConfig,
  saveSupportEmailHandler,
  saveFares,
  createAnnouncement,
  deleteAnnouncement,
  createRule,
  deleteRule
} = require('../controllers/configController');

router.get('/', getConfigurations);
router.put('/module-prefs', updateModulePrefs);
router.put('/booking-id-config', updateBookingIdConfig);
router.post('/support-email', saveSupportEmailHandler);
router.put('/support-email', saveSupportEmailHandler);
router.put('/fares', saveFares);
router.post('/announcements', createAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);
router.post('/rules', createRule);
router.delete('/rules/:id', deleteRule);

module.exports = router;
