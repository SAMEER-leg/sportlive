const express = require('express');
const router = express.Router();
const { getNews, getSingleNews, refreshNews } = require('../controllers/newsController');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { apiLimiter } = require('../middlewares/rateLimiter');

router.get('/', apiLimiter, getNews);
router.get('/:id', apiLimiter, getSingleNews);
router.post('/refresh', apiLimiter, authenticate, requireAdmin, refreshNews);

module.exports = router;

