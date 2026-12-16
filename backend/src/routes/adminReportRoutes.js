// Routes for /api/admin/reports (admins only).
const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/attendance', reportController.attendance);

module.exports = router;
