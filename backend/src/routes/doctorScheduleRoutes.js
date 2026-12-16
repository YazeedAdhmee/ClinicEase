// Routes for /api/doctor (the logged-in doctor's own data).
const express = require('express');
const doctorScheduleController = require('../controllers/doctorScheduleController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/schedule', authenticate, authorize('DOCTOR'), doctorScheduleController.getSchedule);

module.exports = router;
