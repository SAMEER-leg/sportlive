const User = require('../models/User');
const { generateToken } = require('../config/jwt');
const { translate } = require('../utils/translations');

// Register
const register = async (req, res) => {
  try {
    const { username, email, password, vipPlan } = req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email, and password are required',
      });
    }

    // Validate email format
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    // Validate vipPlan enum
    const validVipPlans = ['none', 'monthly', '3months', 'yearly'];
    const userVipPlan = vipPlan || 'none';
    if (!validVipPlans.includes(userVipPlan)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vipPlan',
      });
    }

    // Force safe default for vipPlan
    if (!req.body.vipPlan) {
      req.body.vipPlan = 'none';
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // Create user with vipPlan default
    const user = await User.create({
      username,
      email,
      password,
      vipPlan: userVipPlan,
    });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: translate('auth.register.success', req.query.lang || 'en'),
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          isVIP: user.isVIP,
          vipPlan: user.vipPlan,
        },
      },
    });
  } catch (error) {
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages[0] || 'Invalid input',
      });
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({
        success: false,
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
      });
    }

    // Handle other errors
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user and include password
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: translate('auth.login.invalid', req.query.lang || 'en'),
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: translate('auth.login.invalid', req.query.lang || 'en'),
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      message: translate('auth.login.success', req.query.lang || 'en'),
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        vipPlan: user.vipPlan,
        isVIP: user.isVIP,
        vipExpiryDate: user.vipExpiryDate,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Get current user
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          isVIP: user.isVIP,
          vipExpiryDate: user.vipExpiryDate,
          vipPlan: user.vipPlan,
          profile: user.profile,
          notificationsEnabled: user.notificationsEnabled,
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

module.exports = {
  register,
  login,
  getMe,
};

