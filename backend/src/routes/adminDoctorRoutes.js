// Routes for /api/admin/doctors (admins only, BR-08).
const express = require('express');
const adminDoctorController = require('../controllers/adminDoctorController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateIdParam } = require('../middleware/catalogValidation');
const { validateDoctorCreate, validateDoctorUpdate } = require('../middleware/adminValidation');

const router = express.Router();

// Every route in this file needs a logged-in ADMIN.
router.use(authenticate, authorize('ADMIN'));

router.get('/', adminDoctorController.list);
router.post('/', validateDoctorCreate, adminDoctorController.create);
router.put('/:id', validateIdParam, validateDoctorUpdate, adminDoctorController.update);
router.delete('/:id', validateIdParam, adminDoctorController.remove);

module.exports = router;
