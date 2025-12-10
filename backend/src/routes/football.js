const express = require('express');
const router = express.Router();
const {
  getLive,
  getUpcoming,
  getLeagues,
  getTeams,
  getStandings,
  getMatch,
} = require('../controllers/footballController');
const { apiLimiter } = require('../middlewares/rateLimiter');

// Football routes
router.get('/live', apiLimiter, getLive);
router.get('/upcoming', apiLimiter, getUpcoming);
router.get('/leagues', apiLimiter, getLeagues);
router.get('/teams', apiLimiter, getTeams);
router.get('/standings', apiLimiter, getStandings);
router.get('/match/:id', apiLimiter, getMatch);

module.exports = router;


