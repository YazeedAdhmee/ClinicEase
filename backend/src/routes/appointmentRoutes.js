// Routes for /api/appointments
// Order of middleware: authenticate -> authorize(role) -> validate -> controller
const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateBooking } = require('../middleware/appointmentValidation');
const { validateIdParam } = require('../middleware/catalogValidation');

const router = express.Router();

router.post('/', authenticate, authorize('PATIENT'), validateBooking, appointmentController.book);
router.get('/me', authenticate, authorize('PATIENT'), appointmentController.listMine);
router.patch(
  '/:id/cancel',
  authenticate,
  authorize('PATIENT', 'ADMIN'),
  validateIdParam,
  appointmentController.cancel,
);

module.exports = router;
