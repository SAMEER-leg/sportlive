const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { registerValidator, loginValidator } = require('../middlewares/validator');
const { authLimiter, apiLimiter } = require('../middlewares/rateLimiter');

router.post('/register', apiLimiter, authLimiter, registerValidator, register);
router.post('/login', apiLimiter, authLimiter, loginValidator, login);
router.get('/me', apiLimiter, authenticate, getMe);

module.exports = router;

