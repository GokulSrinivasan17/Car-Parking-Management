const express = require('express');
const router = express.Router();
const { authUser, registerUser } = require('../controllers/authController');
const { authRateLimiter } = require('../middleware/rateLimiter');
const validateRequest = require('../middleware/validateRequest');
const { registerSchema, loginSchema } = require('../validators/authValidators');

router.post('/register', authRateLimiter, validateRequest({ body: registerSchema }), registerUser);
router.post('/login', authRateLimiter, validateRequest({ body: loginSchema }), authUser);

module.exports = router;
