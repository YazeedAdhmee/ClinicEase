// Public routes for /api/doctors
const express = require('express');
const catalogController = require('../controllers/catalogController');
const slotController = require('../controllers/slotController');
const { validateDoctorFilters, validateIdParam } = require('../middleware/catalogValidation');

const router = express.Router();

router.get('/', validateDoctorFilters, catalogController.listDoctors);
router.get('/:id/slots', validateIdParam, slotController.getSlots);

module.exports = router;
