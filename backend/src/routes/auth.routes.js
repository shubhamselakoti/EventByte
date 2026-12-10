/**
 * Routes for /api/auth.
 */
const { Router } = require('express');
const authController = require('../controllers/auth.controller');

const router = Router();

router.post('/register', authController.register);

module.exports = router;