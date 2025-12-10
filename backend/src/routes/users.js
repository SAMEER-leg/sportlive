const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, getAllUsers } = require('../controllers/userController');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { apiLimiter } = require('../middlewares/rateLimiter');

router.get('/:id', apiLimiter, getProfile);
router.put('/profile', apiLimiter, authenticate, updateProfile);
router.get('/', apiLimiter, authenticate, requireAdmin, getAllUsers);

module.exports = router;

