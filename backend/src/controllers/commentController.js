const Comment = require('../models/Comment');
const { translate } = require('../utils/translations');
const { paginate } = require('../utils/helpers');

// Create comment
const createComment = async (req, res) => {
  try {
    const comment = await Comment.create({
      ...req.body,
      user: req.user._id,
    });

    const populated = await Comment.findById(comment._id)
      .populate('user', 'username');

    res.status(201).json({
      success: true,
      message: translate('comment.created', req.query.lang || 'en'),
      data: { comment: populated },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Get comments
const getComments = async (req, res) => {
  try {
    const { page, limit, type, id } = req.query;
    const { skip, limit: limitNum } = paginate(page, limit);

    const filter = { isApproved: true };
    if (type && id) {
      filter['relatedTo.type'] = type;
      filter['relatedTo.id'] = id;
    }

    const comments = await Comment.find(filter)
      .populate('user', 'username')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Comment.countDocuments(filter);

    res.json({
      success: true,
      data: {
        comments,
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

// Like comment
const likeComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: translate('comment.not.found', req.query.lang || 'en'),
      });
    }

    const userId = req.user._id.toString();
    const isLiked = comment.likedBy.includes(userId);

    if (isLiked) {
      comment.likes -= 1;
      comment.likedBy = comment.likedBy.filter(id => id.toString() !== userId);
    } else {
      comment.likes += 1;
      comment.likedBy.push(userId);
    }

    await comment.save();

    res.json({
      success: true,
      data: { comment },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Delete comment
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: translate('comment.not.found', req.query.lang || 'en'),
      });
    }

    // Check ownership or admin
    if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this comment',
      });
    }

    await Comment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: translate('comment.deleted', req.query.lang || 'en'),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

module.exports = {
  createComment,
  getComments,
  likeComment,
  deleteComment,
};

