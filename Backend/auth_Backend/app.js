import express from 'express';
import mongoose from 'mongoose';
import passport from 'passport';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import authRoutes from './Routes/authRoutes.js';
import userRouter from './Routes/userRoutes.js';
import serviceRoutes from './Routes/serviceRoutes.js';
import paymentRoutes from "./Routes/paymentRoutes.js";//✅
import mechanicRoutes from './Routes/mechanicRoutes.js';// ✅
import serviceRequestRoutes from './Routes/serviceRequestRoutes.js';
import bookingRoutes from './Routes/bookingRoutes.js';
import reportRoutes from './Routes/reportRoutes.js';
import adminAuth from './middlewares/adminAuth.js';
import auth from './middlewares/auth.js';

import { networkInterfaces } from 'os';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Initialize environment variables FIRST
dotenv.config({ path: '.env' });

// Debug environment variables
console.log('Environment check:', {
  NODE_ENV: process.env.NODE_ENV,
  DB_URI_SET: !!process.env.MONGODB_URI,
  SESSION_SECRET_SET: !!process.env.SESSION_SECRET,
  EMAIL_USER_SET: !!process.env.EMAIL_USER,
  EMAIL_PASSWORD_SET: !!process.env.EMAIL_PASSWORD,
  GOOGLE_CLIENT_ID_SET: !!process.env.GOOGLE_CLIENT_ID
});

// FIXED: Proper MongoDB URI format (removed extra '=')
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://mahnoorrajpout347:mn347%40M6@quickfix.ndeutpr.mongodb.net/?retryWrites=true&w=majority&appName=QuickFix';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB Connected successfully');
  } catch (err) {
    console.error('Database connection error:', err.message);
    process.exit(1);
  }
};

// Database event listeners
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('MongoDB reconnected');
});

const app = express();

// Security middleware
app.use(helmet());

// ENHANCED CORS configuration - FIXED: Removed the misplaced server.listen line
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:5000',
      'http://localhost:5000',
      'http://172.25.240.1:8081',
      'http://172.25.240.1:5000',
      'exp://172.25.240.1:8081',
      'http://192.168.0.108:8081',
      'http://192.168.0.108:5000',
      'http://172.25.240.1:8081',
      'http://172.25.240.15000',
      'http://10.0.2.2:8081',
      'exp://localhost:8081',
    ];
    
    // Allow local network IPs and subnets
    const isLocalNetwork = /^(http:\/\/192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin);
    const isAllowed = allowedOrigins.includes(origin) || isLocalNetwork;
    
    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'recaptcha-token', 'device-id', 'Accept'],
  exposedHeaders: ['Content-Range', 'X-Content-Range']
}));


app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));


// Request logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again later'
  }
});
app.use('/api/auth', authLimiter);

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Google login rate limiting
const googleLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    status: 'error',
    message: 'Too many Google login attempts, please try again later'
  }
});
app.use('/api/auth/google', googleLoginLimiter);

// Session configuration
const sessionStore = MongoStore.create({
  mongoUrl: MONGODB_URI,
  collectionName: 'sessions',
  ttl: 24 * 60 * 60
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'dev_secret_change_in_production',
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'lax' : 'none'
  }
}));

// FIXED: Environment variable validation
const requiredEnvVars = ['JWT_SECRET', 'GOOGLE_CLIENT_ID'];
if (process.env.NODE_ENV === 'production') {
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  if (missingVars.length > 0) {
    console.error(`Missing required environment variables in production: ${missingVars.join(', ')}`);
    process.exit(1);
  }
}

// Authentication middleware
app.use(passport.initialize());
app.use(passport.session());

// Root route
app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'QuickFix API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    memory: process.memoryUsage()
  });
});

// Test route
app.get('/api/test', (req, res) => {
  res.json({ 
    status: 'success',
    message: 'Backend is connected!',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRouter);
app.use('/api', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/mechanics', mechanicRoutes);
app.use('/api/service-requests', serviceRequestRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/reports/admin/reports', auth, adminAuth, reportRoutes);
// app.use('/api/requests', serviceRequestRoutes);

// ✅ Stripe Payment routes
app.use("/api/payments", paymentRoutes);


app.get('/api', (req, res) => {
  res.json({
    status: 'success',
    message: 'QuickFix API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      health: '/api/health',
      test: '/api/test'
    },
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// app.use('/api/reports', reportRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Enhanced Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      status: 'error',
      message: `${field} already exists`
    });
  }
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors
    });
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token'
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      status: 'error',
      message: 'Token expired'
    });
  }
  
  // CORS error
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      status: 'error',
      message: 'Cross-origin request blocked'
    });
  }
  
  // Custom AppError
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message
    });
  }
  
  // Default server error
  res.status(500).json({ 
    status: 'error',
    message: 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { 
      error: err.message,
      stack: err.stack 
    })
  });
});

// Start server - FIXED: This should be at the bottom, not inside CORS config
connectDB().then(() => {
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Database: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });

  server.on('listening', () => {
    const address = server.address();
    console.log(' Server bound to:', address);
    console.log(' Local access: http://localhost:' + address.port);
    console.log(' Network access: http://' + getLocalIP() + ':' + address.port);
  });

  // Helper function to get local IP
  function getLocalIP() {
    const interfaces = networkInterfaces();
    for (const interfaceName in interfaces) {
      for (const iface of interfaces[interfaceName]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    return '0.0.0.0';
  }

  // Graceful shutdown
  const gracefulShutdown = (signal) => {
    console.log(`\n📴 Received ${signal}, shutting down gracefully`);
    server.close(() => {
      console.log('HTTP server closed');
      mongoose.connection.close(false, () => {
        console.log('MongoDB connection closed');
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
    gracefulShutdown('unhandledRejection');
  });
});
