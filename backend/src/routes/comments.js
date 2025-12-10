const express = require('express');
const router = express.Router();
const { createComment, getComments, likeComment, deleteComment } = require('../controllers/commentController');
const { authenticate } = require('../middlewares/auth');
const { commentValidator } = require('../middlewares/validator');
const { apiLimiter, commentLimiter } = require('../middlewares/rateLimiter');

router.post('/', apiLimiter, authenticate, commentLimiter, commentValidator, createComment);
router.get('/', apiLimiter, getComments);
router.post('/:id/like', apiLimiter, authenticate, likeComment);
router.delete('/:id', apiLimiter, authenticate, deleteComment);

module.exports = router;

