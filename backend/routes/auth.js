const express = require('express');
const router = express.Router();
const { login, userRole } = require('../controllers/authController');

router.post('/login', login);
router.get('/user-role/:username', userRole);

module.exports = router;
