// Routes for /api/admin/doctors (admins only, BR-08).
const express = require('express');
const adminDoctorController = require('../controllers/adminDoctorController');
const workingHoursController = require('../controllers/workingHoursController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateIdParam } = require('../middleware/catalogValidation');
const {
  validateDoctorCreate,
  validateDoctorUpdate,
  validateWorkingHours,
} = require('../middleware/adminValidation');

const router = express.Router();

// Every route in this file needs a logged-in ADMIN.
router.use(authenticate, authorize('ADMIN'));

router.get('/', adminDoctorController.list);
router.post('/', validateDoctorCreate, adminDoctorController.create);
router.put('/:id', validateIdParam, validateDoctorUpdate, adminDoctorController.update);
router.delete('/:id', validateIdParam, adminDoctorController.remove);

// Working hours of one doctor (CLIN-17).
router.get('/:id/working-hours', validateIdParam, workingHoursController.get);
router.put('/:id/working-hours', validateIdParam, validateWorkingHours, workingHoursController.replace);

module.exports = router;
