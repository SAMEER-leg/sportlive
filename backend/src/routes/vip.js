const express = require('express');
const router = express.Router();
const { getVIPPlans, createPaymentIntent, activateVIP, getVIPStatus } = require('../controllers/vipController');
const { authenticate, requireVIP } = require('../middlewares/auth');
const { vipPaymentValidator } = require('../middlewares/validator');
const { apiLimiter } = require('../middlewares/rateLimiter');

router.get('/plans', apiLimiter, getVIPPlans);
router.post('/payment', apiLimiter, authenticate, vipPaymentValidator, createPaymentIntent);
router.post('/activate', apiLimiter, authenticate, vipPaymentValidator, activateVIP);
router.get('/status', apiLimiter, authenticate, getVIPStatus);

// Webhook routes (for Stripe/PayPal)
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  // Stripe webhook handler
  // In production, verify webhook signature and process payment
  res.json({ received: true });
});

router.post('/webhook/paypal', apiLimiter, async (req, res) => {
  // PayPal webhook handler
  // In production, verify webhook signature and process payment
  res.json({ received: true });
});

module.exports = router;

