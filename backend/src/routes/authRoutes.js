// URL -> middleware -> controller, for /api/auth/...
const express = require('express');
const authController = require('../controllers/authController');
const { validateRegister } = require('../middleware/authValidation');

const router = express.Router();

router.post('/register', validateRegister, authController.register);

module.exports = router;
