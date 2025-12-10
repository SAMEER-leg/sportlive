const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  category: {
    type: String,
    enum: ['banker', 'surprise', 'coupon', 'vip'],
    required: [true, 'Category is required'],
  },
  sport: {
    type: String,
    enum: ['football', 'basketball'],
    default: 'football',
  },
  league: {
    type: String,
    required: [true, 'League is required'],
  },
  homeTeam: {
    type: String,
    required: [true, 'Home team is required'],
  },
  awayTeam: {
    type: String,
    required: [true, 'Away team is required'],
  },
  prediction: {
    type: String,
    required: [true, 'Prediction is required'],
  },
  matchDate: {
    type: Date,
    required: [true, 'Match date is required'],
  },
  status: {
    type: String,
    enum: ['pending', 'won', 'lost', 'void'],
    default: 'pending',
  },
  result: {
    homeScore: {
      type: Number,
      default: null,
    },
    awayScore: {
      type: Number,
      default: null,
    },
  },
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    default: '',
  },
  isPublic: {
    type: Boolean,
    default: true,
  },
  views: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
});

// Indexes
predictionSchema.index({ user: 1, createdAt: -1 });
predictionSchema.index({ category: 1, createdAt: -1 });
predictionSchema.index({ status: 1 });
predictionSchema.index({ matchDate: 1 });

module.exports = mongoose.model('Prediction', predictionSchema);

