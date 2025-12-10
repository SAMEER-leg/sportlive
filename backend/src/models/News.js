const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  content: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    default: null,
  },
  link: {
    type: String,
    required: [true, 'Link is required'],
    unique: true,
  },
  source: {
    type: String,
    enum: ['goal.com', 'trt'],
    required: [true, 'Source is required'],
  },
  publishedAt: {
    type: Date,
    required: [true, 'Published date is required'],
  },
  category: {
    type: String,
    default: 'general',
  },
  views: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Indexes
newsSchema.index({ createdAt: -1 });
newsSchema.index({ source: 1 });
newsSchema.index({ link: 1 }, { unique: true });

module.exports = mongoose.model('News', newsSchema);

