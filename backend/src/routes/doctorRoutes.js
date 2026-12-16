// Public routes for /api/doctors
const express = require('express');
const catalogController = require('../controllers/catalogController');
const { validateDoctorFilters } = require('../middleware/catalogValidation');

const router = express.Router();

router.get('/', validateDoctorFilters, catalogController.listDoctors);

module.exports = router;
