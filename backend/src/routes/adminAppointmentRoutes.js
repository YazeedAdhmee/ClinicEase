// Routes for /api/admin/appointments (admins only, BR-08).
const express = require('express');
const adminAppointmentController = require('../controllers/adminAppointmentController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateAppointmentFilters } = require('../middleware/adminValidation');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/', validateAppointmentFilters, adminAppointmentController.list);

module.exports = router;
