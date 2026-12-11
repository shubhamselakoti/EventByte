/**
 * Routes for /api/auth.
 */
const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const { registerSchema } = require('../validators/auth.validators');

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', authController.login);

module.exports = router;