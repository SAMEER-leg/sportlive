const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/predictionController');
const { authenticate, requireVIP } = require('../middlewares/auth');
const { predictionValidator } = require('../middlewares/validator');
const { apiLimiter, predictionLimiter } = require('../middlewares/rateLimiter');

// Rules-based prediction endpoints
router.get('/all', apiLimiter, getAllPredictions);
router.get('/banker', apiLimiter, getBanker);
router.get('/surprise', apiLimiter, getSurprise);
router.get('/vip', apiLimiter, authenticate, getVIP);

// User-created predictions
router.post('/', apiLimiter, authenticate, requireVIP, predictionLimiter, predictionValidator, createPrediction);
router.get('/', apiLimiter, getPredictions);
router.get('/my', apiLimiter, authenticate, getMyPredictions);
router.get('/:id', apiLimiter, getPrediction);
router.put('/:id', apiLimiter, authenticate, updatePrediction);
router.delete('/:id', apiLimiter, authenticate, deletePrediction);

module.exports = router;

