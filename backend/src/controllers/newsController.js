const News = require('../models/News');
const { translate } = require('../utils/translations');
const { paginate } = require('../utils/helpers');

// Get all news
const getNews = async (req, res) => {
  try {
    const { page, limit, source, category } = req.query;
    const { skip, limit: limitNum } = paginate(page, limit);

    const filter = {};
    if (source) filter.source = source;
    if (category) filter.category = category;

    const news = await News.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await News.countDocuments(filter);

    res.json({
      success: true,
      data: {
        news,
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

// Get single news
const getSingleNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({
        success: false,
        message: translate('error.not.found', req.query.lang || 'en'),
      });
    }

    // Increment views
    news.views += 1;
    await news.save();

    res.json({
      success: true,
      data: { news },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

// Refresh news (Admin only)
const refreshNews = async (req, res) => {
  try {
    const { fetchAllNews } = require('../services/rssService');
    const result = await fetchAllNews();

    res.json({
      success: result.success,
      message: result.success ? `Fetched ${result.total} new articles` : result.message,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || translate('error.server', req.query.lang || 'en'),
    });
  }
};

module.exports = {
  getNews,
  getSingleNews,
  refreshNews,
};

