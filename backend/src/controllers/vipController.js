const User = require('../models/User');
const { translate } = require('../utils/translations');
const { calculateVIPExpiry } = require('../utils/helpers');

// Get VIP plans
const getVIPPlans = async (req, res) => {
  try {
    const plans = [
      {
        id: 'monthly',
        name: 'Monthly Plan',
        duration: '1 month',
        price: 9.99,
        currency: 'USD',
      },
      {
        id: '3months',
        name: '3 Months Plan',
        duration: '3 months',
        price: 24.99,
        currency: 'USD',
        discount: 'Save 17%',
      },
      {
        id: 'yearly',
        name: 'Yearly Plan',
        duration: '1 year',
        price: 79.99,
        currency: 'USD',
        discount: 'Save 33%',
      },
    ];

    res.json({
      success: true,
      data: { plans },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Create payment intent (Stripe)
const createPaymentIntent = async (req, res) => {
  try {
    const { plan, paymentMethod } = req.body;
    const userId = req.user._id;

    // In production, integrate with Stripe/PayPal here
    // This is just the structure
    const paymentData = {
      userId,
      plan,
      paymentMethod,
      amount: getPlanPrice(plan),
      status: 'pending',
    };

    res.json({
      success: true,
      message: 'Payment intent created',
      data: paymentData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Activate VIP (called after successful payment)
const activateVIP = async (req, res) => {
  try {
    const { plan } = req.body;
    const userId = req.user._id;

    const expiryDate = calculateVIPExpiry(plan);
    if (!expiryDate) {
      return res.status(400).json({
        success: false,
        message: 'Invalid VIP plan',
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        isVIP: true,
        vipExpiryDate: expiryDate,
        vipPlan: plan,
      },
      { new: true }
    );

    res.json({
      success: true,
      message: translate('vip.payment.success', req.query.lang || 'en'),
      data: {
        user: {
          id: user._id,
          isVIP: user.isVIP,
          vipExpiryDate: user.vipExpiryDate,
          vipPlan: user.vipPlan,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Get VIP status
const getVIPStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      data: {
        isVIP: user.isVIP,
        vipExpiryDate: user.vipExpiryDate,
        vipPlan: user.vipPlan,
        isActive: user.isVIPActive(),
        daysRemaining: user.isVIPActive()
          ? Math.ceil((user.vipExpiryDate - new Date()) / (1000 * 60 * 60 * 24))
          : 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Helper function
const getPlanPrice = (plan) => {
  const prices = {
    monthly: 9.99,
    '3months': 24.99,
    yearly: 79.99,
  };
  return prices[plan] || 0;
};

module.exports = {
  getVIPPlans,
  createPaymentIntent,
  activateVIP,
  getVIPStatus,
};

