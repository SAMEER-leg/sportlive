const express = require('express');
const router = express.Router();
const { getAds, getAdBySlot, createAd, updateAd, deleteAd, trackClick } = require('../controllers/adController');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { apiLimiter } = require('../middlewares/rateLimiter');

router.get('/', apiLimiter, getAds);
router.get('/slot/:slot', apiLimiter, getAdBySlot);
router.post('/', apiLimiter, authenticate, requireAdmin, createAd);
router.put('/:id', apiLimiter, authenticate, requireAdmin, updateAd);
router.delete('/:id', apiLimiter, authenticate, requireAdmin, deleteAd);
router.post('/:id/click', apiLimiter, trackClick);

module.exports = router;

