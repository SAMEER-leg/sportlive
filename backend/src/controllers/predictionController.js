const Prediction = require('../models/Prediction');
const PredictionCache = require('../models/PredictionCache');
const User = require('../models/User');
const { translate } = require('../utils/translations');
const { paginate } = require('../utils/helpers');
const { notifyVIPUsers } = require('../services/oneSignal');
const { generatePredictions, getVIPPredictions } = require('../services/predictionEngine');

const VIP_DAILY_LIMIT = parseInt(process.env.VIP_DAILY_PREDICTION_LIMIT) || 5;

// Create prediction (VIP only)
const createPrediction = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Check VIP status
    if (!user.isVIPActive()) {
      return res.status(403).json({
        success: false,
        message: translate('vip.required.create', req.query.lang || 'en'),
      });
    }

    // Reset daily count if needed
    user.resetDailyPredictions();

    // Check daily limit
    if (user.predictionsCreated >= VIP_DAILY_LIMIT) {
      return res.status(403).json({
        success: false,
        message: translate('prediction.limit.reached', req.query.lang || 'en'),
      });
    }

    const prediction = await Prediction.create({
      ...req.body,
      user: user._id,
    });

    // Increment user's prediction count
    user.predictionsCreated += 1;
    await user.save();

    // Notify VIP users about new VIP prediction
    if (prediction.category === 'vip') {
      await notifyVIPUsers(
        'New VIP Prediction',
        `${user.username} posted a new VIP prediction`,
        { type: 'prediction', id: prediction._id.toString() }
      );
    }

    res.status(201).json({
      success: true,
      message: translate('prediction.created', req.query.lang || 'en'),
      data: { prediction },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Get all predictions (from cache)
const getAllPredictions = async (req, res) => {
  try {
    const { sport = 'football' } = req.query;
    
    // Generate predictions if cache is empty or old
    const cacheAge = await PredictionCache.findOne({ sport });
    const shouldRegenerate = !cacheAge || (Date.now() - cacheAge.lastUpdated.getTime()) > 3600000; // 1 hour
    
    if (shouldRegenerate) {
      await generatePredictions(sport);
    }
    
    const predictions = await PredictionCache.find({ sport })
      .sort({ confidence: -1 })
      .limit(100);

    res.json({
      success: true,
      data: { predictions: predictions.map(p => p.toObject()) },
      count: predictions.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch predictions',
    });
  }
};

// Get Banker predictions
const getBanker = async (req, res) => {
  try {
    const { sport = 'football' } = req.query;
    
    // Generate predictions if cache is empty or old
    const cacheAge = await PredictionCache.findOne({ sport, category: 'banker' });
    const shouldRegenerate = !cacheAge || (Date.now() - cacheAge.lastUpdated.getTime()) > 3600000;
    
    if (shouldRegenerate) {
      await generatePredictions(sport);
    }
    
    const predictions = await PredictionCache.find({
      sport,
      category: 'banker',
    })
      .sort({ confidence: -1 })
      .limit(20);

    res.json({
      success: true,
      data: { predictions: predictions.map(p => p.toObject()) },
      count: predictions.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch banker predictions',
    });
  }
};

// Get Surprise predictions
const getSurprise = async (req, res) => {
  try {
    const { sport = 'football' } = req.query;
    
    // Generate predictions if cache is empty or old
    const cacheAge = await PredictionCache.findOne({ sport, category: 'surprise' });
    const shouldRegenerate = !cacheAge || (Date.now() - cacheAge.lastUpdated.getTime()) > 3600000;
    
    if (shouldRegenerate) {
      await generatePredictions(sport);
    }
    
    const predictions = await PredictionCache.find({
      sport,
      category: 'surprise',
    })
      .sort({ confidence: -1 })
      .limit(20);

    res.json({
      success: true,
      data: { predictions: predictions.map(p => p.toObject()) },
      count: predictions.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch surprise predictions',
    });
  }
};

// Get VIP predictions
const getVIP = async (req, res) => {
  try {
    const { sport = 'football' } = req.query;
    
    // Check if user is VIP
    if (!req.user || !req.user.isVIP) {
      return res.status(403).json({
        success: false,
        message: 'VIP membership required',
      });
    }
    
    const predictions = await getVIPPredictions(sport);

    res.json({
      success: true,
      data: { predictions },
      count: predictions.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch VIP predictions',
    });
  }
};

// Get all predictions (legacy - for user-created predictions)
const getPredictions = async (req, res) => {
  try {
    const { page, limit, category, status, sport } = req.query;
    const { skip, limit: limitNum } = paginate(page, limit);

    const filter = { isPublic: true };
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (sport) filter.sport = sport;

    const predictions = await Prediction.find(filter)
      .populate('user', 'username')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Prediction.countDocuments(filter);

    res.json({
      success: true,
      data: {
        predictions,
        pagination: {
          page: parseInt(page) || 1,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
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

// Get single prediction
const getPrediction = async (req, res) => {
  try {
    const prediction = await Prediction.findById(req.params.id)
      .populate('user', 'username');

    if (!prediction) {
      return res.status(404).json({
        success: false,
        message: translate('prediction.not.found', req.query.lang || 'en'),
      });
    }

    // Increment views
    prediction.views += 1;
    await prediction.save();

    res.json({
      success: true,
      data: { prediction },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Get user's predictions
const getMyPredictions = async (req, res) => {
  try {
    const { page, limit } = req.query;
    const { skip, limit: limitNum } = paginate(page, limit);

    const predictions = await Prediction.find({ user: req.user._id })
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Prediction.countDocuments({ user: req.user._id });

    res.json({
      success: true,
      data: {
        predictions,
        pagination: {
          page: parseInt(page) || 1,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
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

// Update prediction
const updatePrediction = async (req, res) => {
  try {
    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
      return res.status(404).json({
        success: false,
        message: translate('prediction.not.found', req.query.lang || 'en'),
      });
    }

    // Check ownership
    if (prediction.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this prediction',
      });
    }

    const updated = await Prediction.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: translate('prediction.updated', req.query.lang || 'en'),
      data: { prediction: updated },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Delete prediction
const deletePrediction = async (req, res) => {
  try {
    const prediction = await Prediction.findById(req.params.id);

    if (!prediction) {
      return res.status(404).json({
        success: false,
        message: translate('prediction.not.found', req.query.lang || 'en'),
      });
    }

    // Check ownership
    if (prediction.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this prediction',
      });
    }

    await Prediction.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: translate('prediction.deleted', req.query.lang || 'en'),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

module.exports = {
  createPrediction,
  getAllPredictions,
  getBanker,
  getSurprise,
  getVIP,
  getPredictions,
  getPrediction,
  getMyPredictions,
  updatePrediction,
  deletePrediction,
};

