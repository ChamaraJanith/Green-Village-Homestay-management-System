const express = require('express');
const cors = require('cors');
require('dotenv').config();

const bookingRoutes = require('./routes/bookingRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

// ✅ CORS configuration - VERY PERMISSIVE FOR DEBUGGING
app.use(cors({
  origin: '*', // Allow all origins for now (for debugging)
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ✅ Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ DEBUG LOGGING
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  next();
});

// ✅ Routes
console.log('📡 Registering routes...');
app.use('/api/bookings', bookingRoutes);
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Green Village API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth/*',
      bookings: '/api/bookings/*',
      health: '/api/health'
    }
  });
});

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Green Village API',
    documentation: {
      signup: 'POST /api/auth/signup',
      checkEmail: 'GET /api/auth/check-email?email=user@example.com',
      health: 'GET /api/health'
    }
  });
});

// ✅ Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(500).json({
    success: false,
    error: err.message,
    details: process.env.NODE_ENV === 'development' ? err : undefined
  });
});

// ✅ 404 handler
app.use((req, res) => {
  console.warn('⚠️ 404 Not Found:', req.method, req.path);
  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.path,
    method: req.method,
    availableRoutes: [
      'GET /api/health',
      'POST /api/bookings/create',
      'GET /api/bookings',
      'GET /api/bookings/:id'
    ]
  });
});

const PORT = process.env.PORT || 4500;
app.listen(PORT, () => {
  console.log(`🚀 Green Village backend running on port ${PORT}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`🔗 Supabase: ${process.env.SUPABASE_URL ? 'Connected' : 'Not configured'}`);
  console.log('✅ Routes registered successfully');
  console.log('📡 Ready to receive requests...\n');
});
