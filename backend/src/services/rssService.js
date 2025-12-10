const axios = require('axios');
const xml2js = require('xml2js');
const News = require('../models/News');
const { extractImageFromContent, parseRSSDate } = require('../utils/helpers');

const parseXML = (xml) => {
  return new Promise((resolve, reject) => {
    xml2js.parseString(xml, (err, result) => {
      if (err) {
        reject(err);
      } else {
        resolve(result);
      }
    });
  });
};

const fetchRSSFeed = async (url) => {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    return response.data;
  } catch (error) {
    // Silent fail - let caller handle gracefully
    throw error;
  }
};

const processRSSItem = (item, source) => {
  try {
    const title = item.title?.[0] || item.title || '';
    const description = item.description?.[0] || item.description || item.content?.[0]?._ || '';
    const link = item.link?.[0] || item.link || item.guid?.[0]?._ || '';
    const pubDate = item.pubDate?.[0] || item.pubDate || item['dc:date']?.[0] || new Date().toISOString();
    const image = item['media:content']?.[0]?.$?.url || 
                  item.enclosure?.[0]?.$?.url ||
                  extractImageFromContent(description);

    return {
      title: title.trim(),
      description: description.trim(),
      content: description.trim(),
      image,
      link: link.trim(),
      source,
      publishedAt: parseRSSDate(pubDate),
      category: item.category?.[0] || 'general',
    };
  } catch (error) {
    console.error('Error processing RSS item:', error);
    return null;
  }
};

const fetchAndSaveNews = async (url, source) => {
  try {
    const xml = await fetchRSSFeed(url);
    const parsed = await parseXML(xml);
    
    const items = parsed.rss?.channel?.[0]?.item || 
                  parsed.feed?.entry || 
                  [];

    const newsItems = [];
    
    for (const item of items) {
      const processed = processRSSItem(item, source);
      if (processed && processed.link) {
        // Check if news already exists
        const existing = await News.findOne({ link: processed.link });
        if (!existing) {
          newsItems.push(processed);
        }
      }
    }

    // Save new news items
    if (newsItems.length > 0) {
      await News.insertMany(newsItems);
    }

    return {
      success: true,
      count: newsItems.length,
    };
  } catch (error) {
    // Silent fail - return empty array, no crashes
    return {
      success: false,
      message: error.message,
      count: 0,
    };
  }
};

const fetchESPNNews = async () => {
  const url = 'https://www.espn.com/espn/rss/news';
  return await fetchAndSaveNews(url, 'espn');
};

const fetchSkySportsNews = async () => {
  const url = 'https://www.skysports.com/rss/12040';
  return await fetchAndSaveNews(url, 'skysports');
};

const fetchAllNews = async () => {
  try {
    const [espnResult, skyResult] = await Promise.allSettled([
      fetchESPNNews(),
      fetchSkySportsNews(),
    ]);

    const espn = espnResult.status === 'fulfilled' ? espnResult.value : { success: false, count: 0 };
    const sky = skyResult.status === 'fulfilled' ? skyResult.value : { success: false, count: 0 };

    return {
      success: true,
      espn,
      skysports: sky,
      total: (espn.count || 0) + (sky.count || 0),
    };
  } catch (error) {
    return {
      success: false,
      message: error.message,
      total: 0,
    };
  }
};

module.exports = {
  fetchRSSFeed,
  parseXML,
  fetchESPNNews,
  fetchSkySportsNews,
  fetchAllNews,
};

