const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

// Auth validators
const registerValidator = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  handleValidationErrors,
];

const loginValidator = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors,
];

// Prediction validators
const predictionValidator = [
  body('category')
    .isIn(['banker', 'surprise', 'coupon', 'vip'])
    .withMessage('Invalid prediction category'),
  body('sport')
    .optional()
    .isIn(['football', 'basketball'])
    .withMessage('Invalid sport'),
  body('league')
    .trim()
    .notEmpty()
    .withMessage('League is required'),
  body('homeTeam')
    .trim()
    .notEmpty()
    .withMessage('Home team is required'),
  body('awayTeam')
    .trim()
    .notEmpty()
    .withMessage('Away team is required'),
  body('prediction')
    .trim()
    .notEmpty()
    .withMessage('Prediction is required'),
  body('matchDate')
    .isISO8601()
    .withMessage('Invalid match date format'),
  handleValidationErrors,
];

// Comment validators
const commentValidator = [
  body('content')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Comment must be between 1 and 500 characters'),
  body('relatedTo.type')
    .isIn(['prediction', 'news', 'bulletin'])
    .withMessage('Invalid related type'),
  body('relatedTo.id')
    .notEmpty()
    .withMessage('Related ID is required'),
  handleValidationErrors,
];

// VIP payment validators
const vipPaymentValidator = [
  body('plan')
    .isIn(['monthly', '3months', 'yearly'])
    .withMessage('Invalid VIP plan'),
  body('paymentMethod')
    .isIn(['stripe', 'paypal'])
    .withMessage('Invalid payment method'),
  handleValidationErrors,
];

module.exports = {
  registerValidator,
  loginValidator,
  predictionValidator,
  commentValidator,
  vipPaymentValidator,
  handleValidationErrors,
};

