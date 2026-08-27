const express = require('express');
const router = express.Router();
const { getDirections, getAutocomplete } = require('../controllers/gpsController');

router.get('/directions', getDirections);
router.get('/places/autocomplete', getAutocomplete);

module.exports = router;
