// Public routes for /api/services
const express = require('express');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/', catalogController.listServices);

module.exports = router;
