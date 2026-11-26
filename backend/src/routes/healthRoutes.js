const express = require('express');
const { health, healthDb } = require('../controllers/healthController');

const router = express.Router();

router.get('/health', health);
router.get('/health/db', healthDb);

module.exports = router;
