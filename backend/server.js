const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./src/config/database');

// Load environment variables
dotenv.config();

// Connect to database
connectDB();

// Initialize cron jobs
require('./src/rss/cron');

const app = express();

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/user', require('./src/routes/userRoutes'));
app.use('/api/vip', require('./src/routes/vip'));
app.use('/api/predictions', require('./src/routes/predictions'));
app.use('/api/live-scores', require('./src/routes/liveScores'));
app.use('/api/bulletin', require('./src/routes/bulletin'));
app.use('/api/comments', require('./src/routes/comments'));
app.use('/api/news', require('./src/routes/news'));
app.use('/api/notifications', require('./src/routes/notifications'));
app.use('/api/ads', require('./src/routes/ads'));

// Sports API routes
app.use('/api/football', require('./src/routes/football'));
app.use('/api/basketball', require('./src/routes/basketball'));

// ⚠️  TEMPORARY SETUP ROUTES - DELETE AFTER USE!
// These routes are for development/testing only
// Remove this line after creating admin and fixing vipPlan:
app.use('/api/setup', require('./src/routes/setup'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'OptikGoal API is running' });
});

// Database connection test route
app.get('/test/db', (req, res) => {
  const mongoose = require('mongoose');
  const isConnected = mongoose.connection.readyState === 1;
  
  res.json({
    status: isConnected ? 'ok' : 'error',
    connected: isConnected,
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host || null,
    database: mongoose.connection.name || null,
    message: isConnected 
      ? 'MongoDB connection is active' 
      : 'MongoDB connection is not active'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
});

