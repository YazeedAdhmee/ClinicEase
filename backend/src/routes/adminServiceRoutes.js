// Routes for /api/admin/services (admins only, BR-08).
const express = require('express');
const adminServiceController = require('../controllers/adminServiceController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateIdParam } = require('../middleware/catalogValidation');
const { validateService } = require('../middleware/adminValidation');

const router = express.Router();

// Every route in this file needs a logged-in ADMIN.
router.use(authenticate, authorize('ADMIN'));

router.get('/', adminServiceController.list);
router.post('/', validateService, adminServiceController.create);
router.put('/:id', validateIdParam, validateService, adminServiceController.update);
router.delete('/:id', validateIdParam, adminServiceController.remove);

module.exports = router;
