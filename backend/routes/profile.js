const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profileController');

router.get('/:name', getProfile);
router.put('/:name', updateProfile);

module.exports = router;
