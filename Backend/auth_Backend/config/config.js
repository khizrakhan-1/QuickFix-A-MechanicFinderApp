const config = {
  // Application Environment
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  
  // Client/Frontend Configuration
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5000',
  
  // Email Configuration
  email: {
    user: process.env.EMAIL_USER || '',
    password: process.env.EMAIL_PASSWORD || '',
    from: process.env.EMAIL_FROM || 'noreply@quickfix.com',
    service: process.env.EMAIL_SERVICE || 'gmail',
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 465,
    secure: process.env.EMAIL_SECURE !== 'false'
  },
  
  // Authentication & Security
  jwtSecret: process.env.JWT_SECRET || 'your-fallback-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  sessionSecret: process.env.SESSION_SECRET || 'your-session-secret-change-in-production',
  
  // Database
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/quickfix',
  
  // OAuth Configuration (for future use)
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callbackUrl: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback'
    }
  },
  
  // Application Settings
  app: {
    name: 'QuickFix',
    version: '1.0.0',
    description: 'Automotive Services Platform'
  },
  
  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX) || 100 // limit each IP to 100 requests per windowMs
  }
};
// config.js
export const getBaseUrl = () => {
  if (__DEV__) {
    // For development - use your local IP
    return 'http://192.168.0.100:5000';
  }
  // For production
  return 'https://your-production-domain.com';
};
// Validation for production environment
if (config.env === 'development') {
  const requiredVars = ['JWT_SECRET', 'SESSION_SECRET', 'MONGODB_URI'];
  const missingVars = requiredVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.error(`Missing required environment variables in production: ${missingVars.join(', ')}`);
    process.exit(1);
  }
}

export default config;