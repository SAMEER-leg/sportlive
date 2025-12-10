const cron = require('node-cron');
const { fetchAllNews } = require('../services/rssService');

// Fetch news every 5 minutes
cron.schedule('*/5 * * * *', async () => {
  try {
    const result = await fetchAllNews();
    if (result.success && result.total > 0) {
      // Only log if articles were fetched
    }
  } catch (error) {
    // Silent fail - RSS errors should not crash the system
  }
});

// Check VIP expiry daily at midnight
cron.schedule('0 0 * * *', async () => {
  try {
    const User = require('../models/User');
    const now = new Date();
    
    const expiredUsers = await User.updateMany(
      {
        isVIP: true,
        vipExpiryDate: { $lte: now },
      },
      {
        $set: { isVIP: false },
      }
    );
  } catch (error) {
    // Silent fail
  }
});

// Initialize sports data cron jobs
require('../services/sportsCron');

module.exports = {};

