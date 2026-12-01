import express from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import User from '../models/User.js';
import Mechanic from '../models/Mechanic.js';
import OTP from '../models/OTP.js';
import { 
  generateOTP, 
  verifyOTP, 
  validateOTP, 
  sendVerificationEmail, 
  sendPasswordResetEmail, 
  sendPasswordResetSuccess, 
  sendPasswordChangeNotification,
  sendLoginNotification,      
  sendSuspiciousLoginAlert,
  sendMechanicStatusUpdate, 
  sendProfileUpdateNotification
} from '../services/otpService.js';
import auth from '../middlewares/auth.js';
import adminAuth from '../middlewares/adminAuth.js';
import { mechanicEligibilityAuth } from '../middlewares/mechanicEligibilityAuth.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config();

const detectSuspiciousLogin = (user, deviceInfo) => {
  const previousDevices = user.devices || [];
  const isNewDeviceType = !previousDevices.some(device => 
    device.deviceType === deviceInfo.deviceType
  );
  
  return isNewDeviceType;
};

let googleClient = null;
try {
  const { OAuth2Client } = await import('google-auth-library');
  if (process.env.GOOGLE_CLIENT_ID) {
    googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    console.log('Google authentication configured');
  } else {
    console.warn('GOOGLE_CLIENT_ID not set. Google Sign-In will be disabled.');
  }
} catch (error) {
  console.warn('Google authentication library not available:', error.message);
}

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// Enhanced refresh token rate limiter
const refreshTokenLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // max 5 attempts per window
  message: {
    success: false,
    message: 'Too many token refresh attempts. Please try again later.'
  },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many token refresh attempts. Please try again later.'
    });
  },
  skip: (req) => {
    // Skip rate limiting for certain conditions if needed
    return false;
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Generate JWT token
// const signToken = (id) => {
//   return jwt.sign({ id }, process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4', {
//     expiresIn: process.env.JWT_EXPIRES_IN || '7d'
//   });
// };
const checkIfEmailWasVerified = async (email) => {
  try {
    // Check OTP collection for verified status
    const otpRecord = await OTP.findOne({ 
      email: email.toLowerCase(), 
      purpose: 'verification',
      verified: true,
      expiresAt: { $gt: new Date() } // Only consider non-expired verifications
    });
    
    return !!otpRecord; // Returns true if email was verified
  } catch (error) {
    console.error('Error checking email verification status:', error);
    return false;
  }
};
// ======== BASE AND HEALTH ENDPOINTS ========

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Auth API is working',
    endpoints: {
      checkUsername: 'GET /check-username?username=',
      checkEmail: 'GET /check-email?email=',
      register: 'POST /register',
      login: 'POST /login',
      googleSignIn: 'POST /google',
      googleStatus: 'GET /google-status',
      googleStatusDetailed: 'GET /google-status-detailed',
      sendVerification: 'POST /send-verification',
      verifyEmail: 'POST /verify-email',
      requestPasswordReset: 'POST /request-password-reset',
      verifyPasswordResetOtp: 'POST /verify-password-reset-otp',
      resetPassword: 'POST /reset-password',
      refreshToken: 'POST /refresh-token',
      logout: 'POST /logout',
      me: 'GET /me',
      deleteAccount: 'DELETE /delete-account',
      mechanicStatus: 'GET /mechanic/status',
      mechanicEligibility: 'POST /mechanic/eligibility',
      updateMechanicEligibility: 'PUT /mechanic/eligibility/:id',
      mechanicApplication: 'GET /mechanic/application/:id',
      adminUsers: 'GET /admin/users',
      adminUserById: 'GET /admin/users/:id',
      adminUserDevices: 'GET /admin/users/:id/devices',
      adminDashboard: 'GET /admin/dashboard',
      adminFixAccounts: 'POST /admin/fix-admin-accounts',
      adminUpdateUserStatus: 'PATCH /admin/users/:id/status',
      adminMechanics: 'GET /admin/mechanics',
      adminMechanicById: 'GET /admin/mechanics/:id',
      adminUpdateMechanicStatus: 'PATCH /admin/mechanics/:id/status',
      health: 'GET /health',
      test: 'GET /test'
    }
  });
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Auth service is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Test endpoint is working',
    data: {
      serverTime: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    }
  });
});

router.put('/profile', auth, async (req, res) => {
  try {
    const { fullName, email, phone, status } = req.body;
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    // Track changes for email notification
    const changes = [];
    const originalValues = {
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      status: user.status
    };
    
    // Check if email is being changed and if it's already taken
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ 
          success: false,
          message: 'Email already exists' 
        });
      }
      changes.push({ field: 'Email', oldValue: user.email, newValue: email });
      user.email = email;
      user.isEmailVerified = false; 
    }
    
    if (fullName && fullName !== user.fullName) {
      changes.push({ field: 'Full Name', oldValue: user.fullName, newValue: fullName });
      user.fullName = fullName;
    }
    
    if (phone && phone !== user.phone) {
      changes.push({ field: 'Phone', oldValue: user.phone, newValue: phone });
      user.phone = phone;
    }
    
    if (status !== undefined && status !== user.status) {
      changes.push({ field: 'Status', oldValue: user.status || 'Not set', newValue: status });
      user.status = status;
    }
    
    await user.save();
    
    // Send email notification if changes were made
    if (changes.length > 0) {
      try {
        const deviceInfo = {
          deviceType: req.headers['user-agent'] || 'Unknown',
          platform: 'Web',
          osVersion: 'Unknown'
        };
        
        await sendProfileUpdateNotification(
          user.email,
          user.username,
          changes,
          deviceInfo
        );
        
        console.log(`Profile update notification sent to ${user.email}`);
      } catch (emailError) {
        console.error('Failed to send profile update notification:', emailError);
        // Don't fail the request if email fails
      }
    }
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
      changes: changes.length > 0 ? changes : undefined
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.get('/me', auth, async (req, res) => {

  try {
        console.log(' /me endpoint called');
    console.log('User ID from token:', req.user.id);
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    let mechanicProfile = null;
    if (user.userType === 'mechanic') {
      mechanicProfile = await Mechanic.findOne({ userId: user._id });
    }
    
    res.json({
      success: true,
      data: { 
        user,
        mechanicProfile 
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
// Upload profile image
router.post('/profile/image', auth, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        message: 'No image provided' 
      });
    }
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    // Convert image to base64 or store file path
    user.profileImage = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    await user.save();
    
    res.json({
      success: true,
      message: 'Profile image updated successfully',
      data: { user }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.get('/profile/image', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || !user.profileImage) {
      return res.status(404).json({ 
        success: false,
        message: 'Profile image not found' 
      });
    }
    
    res.json({
      success: true,
      data: { profileImage: user.profileImage }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }
    
    const user = await User.findById(userId).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Verify current password
    const isPasswordCorrect = await user.correctPassword(currentPassword, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }
    
    // Update password
    user.password = newPassword;
    await user.save();
    
    // Send password change notification email
    try {
      const deviceInfo = {
        deviceType: req.headers['user-agent'] || 'Unknown',
        platform: 'Web',
        osVersion: 'Unknown'
      };
      
      await sendPasswordChangeNotification(
        user.email,
        user.username,
        deviceInfo
      );
      
      console.log(`Password change notification sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send password change notification:', emailError);
      // Don't fail the request if email fails
    }
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
    
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

router.get('/google-status', (req, res) => {
  res.json({
    success: true,
    googleAuthEnabled: !!googleClient,
    message: googleClient 
      ? 'Google authentication is configured' 
      : 'Google authentication is not configured'
  });
});

router.get('/google-status-detailed', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const isConfigured = !!googleClient && !!clientId;
  
  res.json({
    success: true,
    googleAuthEnabled: isConfigured,
    clientIdConfigured: !!clientId,
    clientIdPresent: clientId ? clientId.substring(0, 10) + '...' : 'Not set',
    libraryAvailable: !!googleClient,
    message: isConfigured 
      ? 'Google authentication is fully configured' 
      : 'Google authentication is not properly configured'
  });
});
// delete account endpoint
router.delete('/delete-account', auth, async (req, res) => {
  try {
    const { password } = req.body;
    
    if (!password) {
      return res.status(400).json({ 
        success: false,
        message: 'Password is required for account deletion' 
      });
    }
    
    const user = await User.findById(req.user.id).select('+password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    // Verify password
    if (!(await user.correctPassword(password, user.password))) {
      return res.status(401).json({ 
        success: false,
        message: 'Incorrect password' 
      });
    }
    
    // Generate deleted username
    const timestamp = Date.now();
    const deletedUsername = `deleted_${timestamp}`;
    
    user.username = deletedUsername;
    user.email = `deleted_${timestamp}@deleted.com`;
    user.phone = '0300-0000000';
    user.fullName = 'Deleted User';
    user.isActive = false;
    user.deletedAt = new Date();
    
    await user.save();
    
    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
    
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during account deletion', 
      error: error.message 
    });
  }
});
// ======== AUTHENTICATION ENDPOINTS ========

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many admin login attempts. Please try again later.'
  },
  skip: (req) => req.body.userType !== 'admin'
});

router.get('/check-username', async (req, res) => {
  try {
    const { username } = req.query;
    
    if (!username) {
      return res.status(400).json({ 
        success: false,
        message: 'Username is required' 
      });
    }
    
    const user = await User.findOne({ username });
    res.json({ 
      success: true,
      available: !user 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.get('/check-email', async (req, res) => {
  try {
    const { email } = req.query;
    
    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: 'Email is required' 
      });
    }
    
    const user = await User.findOne({ email });
    res.json({ 
      success: true,
      registered: !!user 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.post('/send-verification', async (req, res) => {
  try {
    const { email, username } = req.body;
    
    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: 'Email is required' 
      });
    }
    
    const user = await User.findOne({ email });
    const otp = await generateOTP(email, 'verification');
    
    if (user) {
      await sendVerificationEmail(email, otp, user.username);
    } else {
      await sendVerificationEmail(email, otp, username || email.split('@')[0]);
    }
    
    res.json({ 
      success: true, 
      message: 'Verification code sent to email',
      expiresIn: 15
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and code are required' 
      });
    }
    
    // Verify OTP
    await verifyOTP(email, code, 'verification');
    
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (user) {
      // Update existing user's verification status
      user.isEmailVerified = true;
      await user.save();
      
      const token = signToken(user._id);
      
      return res.json({
        success: true,
        message: 'Email verified successfully',
        token,
        data: { user }
      });
    } else {
      return res.json({
        success: true,
        message: 'Email verified successfully. Please complete registration.',
        verified: true
      });
    }
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, fullName, phone, countryCode, userType, deviceId, adminSecret } = req.body;
    
    // Validation
    if (!username || !email || !password || !fullName || !userType) {
      return res.status(400).json({ 
        success: false,
        message: 'Missing required fields' 
      });
    }
    
    // Validate user type
    const validUserTypes = ['customer', 'mechanic', 'admin'];
    if (!validUserTypes.includes(userType)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid user type' 
      });
    }
    
    // Admin registration requires secret
    if (userType === 'admin') {
      if (adminSecret !== process.env.ADMIN_REGISTRATION_SECRET) {
        return res.status(403).json({ 
          success: false,
          message: 'Admin registration requires valid secret key' 
        });
      }
    }
    
    // Check if email was previously verified via OTP
    const wasEmailVerified = await checkIfEmailWasVerified(email);
    
    // Check for existing user
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        message: existingUser.email === email ? 'Email already registered' : 'Username already taken'
      });
    }
    
    // Prepare user data - PRESERVE VERIFICATION STATUS
    const userData = {
      username,
      email,
      password,
      fullName,
      phone: phone || '0300-0000000',
      countryCode: countryCode || 'PK',
      userType,
      isEmailVerified: wasEmailVerified, // ← KEY FIX: Preserve verification status
      devices: [{
        deviceId: deviceId || `device-${Date.now()}`,
        deviceType: userType === 'mechanic' ? 'mechanic_app' : 
                   userType === 'admin' ? 'admin_portal' : 'customer_app',
        platform: req.headers['user-agent'] || 'unknown',
        osVersion: 'unknown',
        lastLogin: new Date()
      }]
    };
    
    // Set appropriate status based on user type
    if (userType === 'mechanic') {
      userData.accountStatus = 'pending';
      userData.mechanicStatus = 'not_submitted';
      userData.mechanicEligibilitySubmitted = false;
    }
    
    // Admin-specific setup
    if (userType === 'admin') {
      userData.adminProfile = {
        adminLevel: 'admin',
        permissions: ['verify_mechanics', 'manage_users', 'view_reports', 'manage_content'],
        isActive: true,
        lastActivity: new Date()
      };
      userData.accountStatus = 'active'; // Admins are active immediately
    }
    
    // Create user
    const newUser = await User.create(userData);
    const token = signToken(newUser._id);
    
    // Clean up OTP record after successful registration
    if (wasEmailVerified) {
      try {
        await OTP.deleteMany({ 
          email, 
          purpose: 'verification' 
        });
        console.log(`Cleaned up OTP records for ${email} after registration`);
      } catch (cleanupError) {
        console.error('Error cleaning up OTP records:', cleanupError);
      }
    }
    
    // Prepare response based on user type
    const responseData = {
      success: true,
      message: 'User registered successfully',
      token,
      data: { 
        user: newUser,
        requiresEligibility: newUser.userType === 'mechanic' && !newUser.mechanicEligibilitySubmitted,
        mechanicStatus: newUser.mechanicStatus,
        accountStatus: newUser.accountStatus,
        isEmailVerified: newUser.isEmailVerified // Include verification status in response
      }
    };
    
    res.status(201).json(responseData);
    
  } catch (error) {
    console.error('Registration error:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({ 
        success: false,
        message: `${field} already exists` 
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false,
        message: 'Validation failed',
        errors 
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: 'Server error during registration', 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Updated login endpoint
router.post('/login', adminLoginLimiter, async (req, res) => {
  try {
    const { emailOrUsername, password, userType, rememberMe, deviceId } = req.body;
    
    if (!emailOrUsername || !password || !userType) {
      return res.status(400).json({ 
        success: false,
        message: 'Email/username, password, and user type are required' 
      });
    }
    
    // Find user by email or username
    const user = await User.findOne({
      $or: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername }]
    }).select('+password');
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: 'Invalid credentials' 
      });
    }
    
    // Check password
    const isPasswordCorrect = await user.correctPassword(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ 
        success: false,
        message: 'Invalid credentials' 
      });
    }
    
    // Check if user type matches
    if (user.userType !== userType) {
      if (userType === 'admin') {
        return res.status(401).json({ 
          success: false,
          message: 'Admin access denied. User does not have admin privileges.' 
        });
      }
      return res.status(401).json({ 
        success: false,
        message: `Invalid user type. Account is registered as ${user.userType}, not ${userType}` 
      });
    }
    
    // Handle admin users specifically
    if (userType === 'admin') {
      if (!user.adminProfile) {
        user.adminProfile = {
          adminLevel: 'admin',
          permissions: ['verify_mechanics', 'manage_users', 'view_reports', 'manage_content'],
          isActive: true,
          securitySettings: {
            requireSuperAdminForPasswordReset: false,
            twoFactorEnabled: false
          }
        };
        await user.save();
      }
      
      if (!user.adminProfile.isActive) {
        return res.status(401).json({ 
          success: false,
          message: 'Admin account is deactivated' 
        });
      }
    }
    
    // SPECIAL CASE: Allow mechanics with pending status to login if they need to submit eligibility
    if (user.accountStatus !== 'active') {
      // For mechanics who haven't submitted eligibility yet, allow login to complete the form
      if (user.userType === 'mechanic' && 
          (user.mechanicEligibilitySubmitted === false || 
           user.mechanicEligibilitySubmitted === undefined ||
           user.mechanicEligibilitySubmitted === null ||
           user.mechanicStatus === 'not_submitted')) {
        // Allow login to proceed - they need to complete eligibility
      } else {
        // For all other cases, reject login
        let message = 'Account is not active';
        if (user.accountStatus === 'pending') {
          message = 'Account is pending approval';
        } else if (user.accountStatus === 'suspended') {
          message = 'Account has been suspended';
        } else if (user.accountStatus === 'banned') {
          message = 'Account has been banned';
        }
        return res.status(401).json({ 
          success: false,
          message 
        });
      }
    }
    
    // Update device information
    const deviceIndex = user.devices.findIndex(d => d.deviceId === deviceId);
    const deviceInfo = {
      deviceId: deviceId || `device-${Date.now()}`,
      deviceType: userType === 'mechanic' ? 'mechanic_app' : 
                 userType === 'admin' ? 'admin_portal' : 'customer_app',
      platform: req.headers['user-agent'] || 'unknown',
      osVersion: 'unknown',
      lastLogin: new Date()
    };
    
    if (deviceIndex > -1) {
      user.devices[deviceIndex] = deviceInfo;
    } else {
      user.devices.push(deviceInfo);
    }
    
    await user.save();
    const token = signToken(user._id);
    
    // Handle mechanic-specific logic
    let requiresEligibility = false;
    let mechanicStatus = null;
    
    if (user.userType === 'mechanic') {
      const mechanicProfile = await Mechanic.findOne({ userId: user._id });
      
      if (!mechanicProfile) {
        requiresEligibility = true;
        mechanicStatus = 'not_submitted';
      } else {
        mechanicStatus = mechanicProfile.status;
        requiresEligibility = mechanicStatus === 'rejected' || !user.mechanicEligibilitySubmitted;
      }
    }
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      data: { user },
      requiresEligibility,
      mechanicStatus
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login', 
      error: error.message 
    });
  }
});
router.post('/refresh-token', refreshTokenLimiter, async (req, res) => {
  try {
    console.log('Refresh token endpoint called');
    console.log('Headers received:', {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      userAgent: req.headers['user-agent']
    });
    
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Missing or invalid authorization header');
      return res.status(401).json({
        success: false,
        message: 'Authorization token required',
        errorCode: 'MISSING_TOKEN'
      });
    }

    const token = authHeader.substring(7);
    console.log('Token received:', token ? 'Present' : 'Missing');
    
    try {
      let decoded;
      let isExpired = false;
      
      try {
        // Try to verify the token first
        decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('Token is valid and not expired');
      } catch (verifyError) {
        console.log('Token verification failed:', verifyError.name);
        
        if (verifyError.name === 'TokenExpiredError') {
          // Token is expired, but we can still decode it to get user info
          isExpired = true;
          decoded = jwt.decode(token);
          console.log('Token is expired but decodable');
          
          if (!decoded || !decoded.id) {
            console.log('Decoded token is invalid or missing user ID');
            return res.status(401).json({
              success: false,
              message: 'Invalid token format',
              errorCode: 'INVALID_TOKEN'
            });
          }
        } else {
          // Token is malformed or invalid
          console.log('Token is malformed or invalid');
          return res.status(401).json({
            success: false,
            message: 'Invalid token',
            errorCode: 'MALFORMED_TOKEN'
          });
        }
      }
      
      // Find the user
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        console.log('User not found for ID:', decoded.id);
        return res.status(401).json({
          success: false,
          message: 'User not found',
          errorCode: 'USER_NOT_FOUND'
        });
      }

      console.log(`User found: ${user._id}, type: ${user.userType}, status: ${user.accountStatus}`);

      // Enhanced account status checking
      if (user.accountStatus !== 'active') {
        console.log(`User account status: ${user.accountStatus}`);
        
        // For mechanics, allow refresh token if they're in pending status or need eligibility
        if (user.userType === 'mechanic') {
          // Check if mechanic is in application process
          const mechanicProfile = await Mechanic.findOne({ userId: user._id });
          
          if (user.accountStatus === 'pending') {
            // Allow pending mechanics to refresh tokens
            console.log('Allowing pending mechanic to refresh token');
          } else if (!user.mechanicEligibilitySubmitted || !mechanicProfile) {
            // Allow mechanics who haven't submitted eligibility to refresh tokens
            console.log('Allowing mechanic without eligibility submission to refresh token');
          } else if (user.accountStatus === 'suspended' || user.accountStatus === 'banned') {
            console.log('Rejecting suspended/banned mechanic');
            return res.status(401).json({
              success: false,
              message: 'Account has been suspended or banned',
              errorCode: 'ACCOUNT_SUSPENDED'
            });
          }
        } else {
          // For non-mechanics, be more strict
          if (user.accountStatus === 'suspended') {
            return res.status(401).json({
              success: false,
              message: 'Account has been suspended',
              errorCode: 'ACCOUNT_SUSPENDED'
            });
          } else if (user.accountStatus === 'banned') {
            return res.status(401).json({
              success: false,
              message: 'Account has been banned',
              errorCode: 'ACCOUNT_BANNED'
            });
          } else {
            return res.status(401).json({
              success: false,
              message: 'Account is not active',
              errorCode: 'ACCOUNT_INACTIVE'
            });
          }
        }
      }

      // Check if token is too old (beyond acceptable refresh window)
      if (isExpired && decoded.exp) {
        const tokenAge = Date.now() / 1000 - decoded.exp;
        const maxRefreshWindow = 7 * 24 * 60 * 60; // 7 days
        
        if (tokenAge > maxRefreshWindow) {
          console.log('Token is too old to refresh:', tokenAge, 'seconds');
          return res.status(401).json({
            success: false,
            message: 'Token is too old to refresh. Please log in again.',
            errorCode: 'TOKEN_TOO_OLD'
          });
        }
      }

      // Generate new token with extended expiry
      const newToken = signToken(user._id);
      
      // Update user's last activity
      user.lastActivity = new Date();
      await user.save();

      console.log('Token refreshed successfully for user:', user._id);
      
      res.json({
        success: true,
        message: 'Token refreshed successfully',
        token: newToken,
        user: {
          id: user._id,
          userType: user.userType,
          accountStatus: user.accountStatus,
          mechanicEligibilitySubmitted: user.mechanicEligibilitySubmitted
        }
      });

    } catch (verifyError) {
      console.error('Token verification/processing error:', verifyError);
      
      return res.status(401).json({
        success: false,
        message: 'Token processing failed',
        errorCode: 'TOKEN_PROCESSING_ERROR'
      });
    }

  } catch (error) {
    console.error('Refresh token endpoint error:', error);
    
    // Handle different types of errors
    if (error.name === 'CastError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid user ID in token',
        errorCode: 'INVALID_USER_ID'
      });
    }
    
    if (error.name === 'MongooseError' || error.name === 'MongoError') {
      return res.status(500).json({
        success: false,
        message: 'Database error during token refresh',
        errorCode: 'DATABASE_ERROR'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error during token refresh',
      errorCode: 'SERVER_ERROR',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Enhanced signToken function with better expiry handling
const signToken = (id, options = {}) => {
  const defaultExpiry = process.env.JWT_EXPIRES_IN || '7d';
  const expiry = options.expiresIn || defaultExpiry;
  
  return jwt.sign({ id }, process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4', {
    expiresIn: expiry,
    issuer: 'AutoCare-API',
    audience: 'AutoCare-App'
  });
};
router.post('/google', async (req, res) => {
  try {
    if (!googleClient) {
      return res.status(501).json({
        success: false,
        message: 'Google Sign-In is not configured on the server. Please set GOOGLE_CLIENT_ID environment variable.'
      });
    }

    const { token, userType, deviceId } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Google token is required'
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { email, name, sub: googleId } = payload;

    let user = await User.findOne({ 
      $or: [{ email }, { googleId }] 
    });

    if (user) {
      if (user.userType !== userType) {
        return res.status(400).json({ 
          success: false,
          message: `Account exists as ${user.userType}, not ${userType}` 
        });
      }
      
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      const username = email.split('@')[0] + '_' + Date.now().toString().slice(-4);
      user = await User.create({
        username,
        email,
        password: 'google_signin',
        fullName: name,
        phone: '0300-0000000',
        countryCode: 'PK',
        userType,
        isEmailVerified: true,
        googleId,
        devices: [{
          deviceId: deviceId || 'google-device',
          deviceType: userType === 'mechanic' ? 'mechanic_app' : 'customer_app',
          platform: 'mobile',
          osVersion: 'unknown',
          lastLogin: new Date()
        }]
      });
    }

    try {
      const deviceInfo = {
        deviceType: userType === 'mechanic' ? 'mechanic_app' : 'customer_app',
        platform: 'google_signin',
        osVersion: 'unknown'
      };
      
      sendLoginNotification(
        user.email, 
        user.username, 
        deviceInfo,
        'Google Sign-In'
      );
    } catch (emailError) {
      console.error('Failed to send Google login notification:', emailError);
    }

    if (user.userType === 'mechanic') {
      const mechanicProfile = await Mechanic.findOne({ userId: user._id });
      
      if (!mechanicProfile) {
        const authToken = signToken(user._id);
        return res.json({
          success: true,
          message: 'Please complete mechanic registration',
          token: authToken,
          requiresEligibility: true,
          data: { user }
        });
      }
      
      const authToken = signToken(user._id);
      return res.json({
        success: true,
        message: 'Login successful',
        token: authToken,
        mechanicStatus: mechanicProfile.status,
        data: { user }
      });
    }

    const authToken = signToken(user._id);
    res.json({
      success: true,
      message: 'Login successful',
      token: authToken,
      data: { user }
    });

  } catch (error) {
    console.error('Google login error:', error);
    if (error.message.includes('Token used too late') || error.message.includes('expired')) {
      return res.status(400).json({ 
        success: false,
        message: 'Google token has expired' 
      });
    }
    
    if (error.message.includes('invalid signature') || error.message.includes('malformed')) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid Google token' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: 'Google authentication failed', 
      error: error.message 
    });
  }
});

router.post('/test-login-notification', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const deviceInfo = {
      deviceType: 'test_device',
      platform: 'Test Platform',
      osVersion: 'Test OS'
    };
    
    await sendLoginNotification(
      user.email,
      user.username,
      deviceInfo,
      'Test Location'
    );
    
    res.json({
      success: true,
      message: 'Login notification test email sent'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification',
      error: error.message
    });
  }
});

router.post('/test-suspicious-login', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const deviceInfo = {
      deviceType: 'suspicious_device',
      platform: 'Suspicious Browser',
      osVersion: 'Unknown OS'
    };
    
    await sendSuspiciousLoginAlert(
      user.email,
      user.username,
      deviceInfo,
      'Suspicious Location'
    );
    
    res.json({
      success: true,
      message: 'Suspicious login alert test email sent'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send test alert',
      error: error.message
    });
  }
});

// ======== SIMPLIFIED PASSWORD RESET ENDPOINTS ========

router.post('/request-password-reset', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: 'Email is required' 
      });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ 
        success: true, 
        message: 'If the email exists, a reset code has been sent',
        expiresIn: 15
      });
    }
    
    if (user.userType === 'admin') {
      if (user.adminProfile?.securitySettings?.requireSuperAdminForPasswordReset) {
        return res.status(403).json({
          success: false,
          message: 'SUPER_ADMIN_APPROVAL_REQUIRED: Please contact super administrator'
        });
      }
    }
    
    const otp = await generateOTP(email, 'passwordReset');
    await sendPasswordResetEmail(email, otp, user.username);
    
    res.json({ 
        success: true, 
        message: 'If the email exists, a reset code has been sent',
        expiresIn: 15
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.post('/verify-password-reset-otp', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.status(400).json({ 
        success: false,
        message: 'Email and code are required' 
      });
    }
    
    const validation = await validateOTP(email, code, 'passwordReset');
    
    if (!validation.valid) {
      return res.status(400).json({ 
        success: false,
        message: validation.reason 
      });
    }
    
    const resetToken = jwt.sign(
      { email, purpose: 'password_reset' }, 
      process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4',
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: {
        resetToken,
        verified: true
      }
    });
  } catch (error) {
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword, confirmPassword } = req.body;
    
    if (!resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({ 
        success: false,
        message: 'Reset token and passwords are required' 
      });
    }
    
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ 
        success: false,
        message: 'Passwords do not match' 
      });
    }
    
    let decoded;
    try {
      decoded = jwt.verify(
        resetToken, 
        process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4'
      );
    } catch (error) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired reset token' 
      });
    }
    
    if (decoded.purpose !== 'password_reset') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid token purpose' 
      });
    }
    
    const { email } = decoded;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    user.password = newPassword;
    await user.save();
    
    try {
      await redisClient.del(`passwordReset:${email}`);
    } catch (error) {
      console.error('Error deleting OTP from Redis:', error);
    }
    
    await sendPasswordResetSuccess(email, user.username);
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// ======== MECHANIC ELIGIBILITY ENDPOINTS (UPDATED FOR BASE64) ========
router.post('/mechanic/eligibility', mechanicEligibilityAuth, async (req, res) => {
  console.log('Received mechanic eligibility request for user:', req.user._id);
  
  try {
    const { 
      cnicNumber, address, experience, services,
      fullName, email, phone, countryCode,
      cnicFront, cnicBack
    } = req.body;
    
    const userId = req.user.id;
    
    // Validate required fields
    if (!cnicNumber || !address || !experience || !services || !fullName || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    // Validate Base64 images
    const base64Regex = /^data:image\/(jpeg|jpg|png|webp);base64,/;
    if (!cnicFront || !base64Regex.test(cnicFront)) {
      return res.status(400).json({
        success: false,
        message: 'Valid front image is required'
      });
    }
    if (!cnicBack || !base64Regex.test(cnicBack)) {
      return res.status(400).json({
        success: false,
        message: 'Valid back image is required'
      });
    }

    // Check if application already exists
    const existingApplication = await Mechanic.findOne({ userId });
    
    // If application exists and is not rejected, return specific error code for frontend
    if (existingApplication && existingApplication.status !== 'rejected') {
      return res.status(400).json({ 
        success: false,
        message: 'Application already submitted',
        errorCode: 'ELIGIBILITY_ALREADY_SUBMITTED',
        data: {
          existingApplication: {
            status: existingApplication.status,
            submittedAt: existingApplication.createdAt,
            reviewedAt: existingApplication.reviewedAt,
            reviewNotes: existingApplication.reviewNotes
          }
        }
      });
    }

    const session = await mongoose.startSession();
    
    try {
      await session.withTransaction(async () => {
        let mechanicApplication;
        
        if (existingApplication && existingApplication.status === 'rejected') {
          // Update existing rejected application
          existingApplication.cnicNumber = cnicNumber;
          existingApplication.address = address;
          existingApplication.experience = parseInt(experience);
          existingApplication.services = Array.isArray(services) ? services : services.split(',').map(s => s.trim()).filter(s => s);
          existingApplication.cnicFront = cnicFront;
          existingApplication.cnicBack = cnicBack;
          existingApplication.status = 'pending';
          existingApplication.reviewNotes = undefined;
          existingApplication.reviewedBy = undefined;
          existingApplication.reviewedAt = undefined;
          
          mechanicApplication = await existingApplication.save({ session });
        } else {
          // Create new application
          mechanicApplication = await Mechanic.create([{
            userId,
            cnicNumber,
            address,
            experience: parseInt(experience),
            services: Array.isArray(services) ? services : services.split(',').map(s => s.trim()).filter(s => s),
            cnicFront,
            cnicBack,
            status: 'pending'
          }], { session });
          mechanicApplication = mechanicApplication[0];
        }
        
        // CRITICAL: Update user status with proper error handling
        const user = await User.findById(userId).session(session);
        if (!user) {
          throw new Error('User not found');
        }
        
        user.accountStatus = 'pending';
        user.mechanicEligibilitySubmitted = true;
        user.mechanicStatus = 'pending';
        user.fullName = fullName;
        user.email = email;
        user.phone = phone;
        user.countryCode = countryCode;
        
        await user.save({ session });
        
        console.log('User document successfully updated');
      });
      
      session.endSession();
      
    } catch (transactionError) {
      session.endSession();
      throw transactionError;
    }
    
    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: { 
        mechanic: mechanicApplication
      }
    });
    
  } catch (error) {
    console.error('Mechanic eligibility error:', error);
    
    if (error.message === 'Application already submitted') {
      return res.status(400).json({ 
        success: false,
        message: error.message,
        errorCode: 'ELIGIBILITY_ALREADY_SUBMITTED'
      });
    }
    
    res.status(500).json({ 
      success: false,
      message: 'Server error processing application', 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});
router.get('/admin/check-consistency/:userId', adminAuth, async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const user = await User.findById(userId);
    const mechanicApp = await Mechanic.findOne({ userId });
    
    const consistencyReport = {
      userExists: !!user,
      mechanicAppExists: !!mechanicApp,
      inconsistencies: []
    };
    
    if (user && mechanicApp) {
      // Check if user status matches mechanic app status
      if (user.mechanicEligibilitySubmitted !== true) {
        consistencyReport.inconsistencies.push('User eligibilitySubmitted should be true but is false');
      }
      if (user.mechanicStatus !== mechanicApp.status) {
        consistencyReport.inconsistencies.push(`User status (${user.mechanicStatus}) doesn't match mechanic app status (${mechanicApp.status})`);
      }
    } else if (user && !mechanicApp && user.mechanicEligibilitySubmitted) {
      consistencyReport.inconsistencies.push('User claims eligibility submitted but no mechanic app exists');
    } else if (!user && mechanicApp) {
      consistencyReport.inconsistencies.push('Mechanic app exists but user does not');
    }
    
    res.json({
      success: true,
      data: consistencyReport
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking consistency',
      error: error.message
    });
  }
});
router.post('/admin/cleanup-mechanic-data', adminAuth, async (req, res) => {
  try {
    // Find users with inconsistent data
    const inconsistentUsers = await User.find({
      userType: 'mechanic',
      $or: [
        { mechanicEligibilitySubmitted: true, mechanicStatus: 'not_submitted' },
        { mechanicEligibilitySubmitted: false, mechanicStatus: { $in: ['pending', 'approved'] } }
      ]
    });

    let fixedCount = 0;
    
    for (const user of inconsistentUsers) {
      const mechanicApp = await Mechanic.findOne({ userId: user._id });
      
      if (mechanicApp) {
        // Sync user status with mechanic application status
        user.mechanicStatus = mechanicApp.status;
        user.mechanicEligibilitySubmitted = true;
        await user.save();
        fixedCount++;
      } else if (user.mechanicEligibilitySubmitted && user.mechanicStatus !== 'not_submitted') {
        // No mechanic app but user thinks they submitted - reset
        user.mechanicEligibilitySubmitted = false;
        user.mechanicStatus = 'not_submitted';
        await user.save();
        fixedCount++;
      }
    }

    res.json({
      success: true,
      message: `Fixed ${fixedCount} inconsistent mechanic records`,
      fixedCount
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cleaning up mechanic data',
      error: error.message
    });
  }
});
router.post('/admin/fix-mechanic-status', adminAuth, async (req, res) => {
  try {
    // Find all mechanics with eligibility submitted but wrong status
    const mechanicsToFix = await User.find({
      userType: 'mechanic',
      mechanicEligibilitySubmitted: true,
      $or: [
        { mechanicStatus: { $exists: false } },
        { mechanicStatus: 'not_submitted' }
      ]
    });

    let fixedCount = 0;
    
    for (const user of mechanicsToFix) {
      user.mechanicStatus = 'pending';
      await user.save();
      fixedCount++;
    }

    res.json({
      success: true,
      message: `Fixed ${fixedCount} mechanic status records`,
      fixedUsers: fixedCount
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fixing mechanic status',
      error: error.message
    });
  }
});
// Update mechanic eligibility
router.put('/mechanic/eligibility/:id', auth, async (req, res) => {
  try {
    const { 
      cnicNumber, 
      address, 
      experience, 
      services,
      cnicFront, // Base64 encoded image (optional for updates)
      cnicBack   // Base64 encoded image (optional for updates)
    } = req.body;
    
    const userId = req.user.id;
    const applicationId = req.params.id;
    
    const user = await User.findById(userId);
    if (!user || user.userType !== 'mechanic') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid user' 
      });
    }
    
    // Find the existing application
    const existingApplication = await Mechanic.findOne({ 
      _id: applicationId, 
      userId 
    });
    
    if (!existingApplication) {
      return res.status(404).json({ 
        success: false,
        message: 'Application not found' 
      });
    }
    
    // Update fields
    if (cnicNumber) existingApplication.cnicNumber = cnicNumber;
    if (address) existingApplication.address = address;
    if (experience) existingApplication.experience = parseInt(experience);
    if (services) {
      existingApplication.services = Array.isArray(services) ? services : JSON.parse(services || '[]');
    }
    
    // Update images only if new ones are provided
    if (cnicFront) {
      const base64Regex = /^data:image\/(png|jpeg|jpg);base64,/;
      if (!base64Regex.test(cnicFront)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid front image format'
        });
      }
      existingApplication.cnicFront = cnicFront;
    }
    
    if (cnicBack) {
      const base64Regex = /^data:image\/(png|jpeg|jpg);base64,/;
      if (!base64Regex.test(cnicBack)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid back image format'
        });
      }
      existingApplication.cnicBack = cnicBack;
    }
    
    // Reset status to pending when updating
    existingApplication.status = 'pending';
    existingApplication.reviewNotes = undefined;
    existingApplication.reviewedBy = undefined;
    existingApplication.reviewedAt = undefined;
    
    await existingApplication.save();
    
    res.json({
      success: true,
      message: 'Application updated successfully',
      data: { 
        mechanic: existingApplication
      }
    });
  } catch (error) {
    console.error('Mechanic eligibility update error:', error);
    console.log('CNIC Front type:', cnicFront?.substring(0, 30));
console.log('CNIC Back type:', cnicBack?.substring(0, 30));
    
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
process.on('unhandledRejection', (reason, promise) => {
  console.log('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.log('Uncaught Exception:', error);
});


// Get mechanic application by ID
router.get('/mechanic/application/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const applicationId = req.params.id;
    
    const user = await User.findById(userId);
    if (!user || user.userType !== 'mechanic') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid user' 
      });
    }
    
    const application = await Mechanic.findOne({ 
      _id: applicationId, 
      userId 
    });
    
    if (!application) {
      return res.status(404).json({ 
        success: false,
        message: 'Application not found' 
      });
    }
    
    res.json({
      success: true,
      data: { 
        mechanic: application
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get mechanic status
router.get('/mechanic/status', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user || user.userType !== 'mechanic') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid user' 
      });
    }
    
    const mechanicProfile = await Mechanic.findOne({ userId });
    
    if (!mechanicProfile) {
      return res.json({
        success: true,
        status: 'not_submitted',
        message: 'No application submitted'
      });
    }
    
    res.json({
      success: true,
      status: mechanicProfile.status,
      reviewNotes: mechanicProfile.reviewNotes,
      submittedAt: mechanicProfile.createdAt,
      reviewedAt: mechanicProfile.reviewedAt,
      data: { mechanic: mechanicProfile }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Debug endpoint to test Base64 image reception
router.post('/debug/base64-test', auth, async (req, res) => {
  try {
    const { cnicFront, cnicBack } = req.body;
    
    console.log('CNIC Front received:', cnicFront ? `Length: ${cnicFront.length}, Type: ${cnicFront.substring(0, 50)}` : 'MISSING');
    console.log('CNIC Back received:', cnicBack ? `Length: ${cnicBack.length}, Type: ${cnicBack.substring(0, 50)}` : 'MISSING');
    
    res.json({
      success: true,
      message: 'Base64 test successful',
      frontLength: cnicFront ? cnicFront.length : 0,
      backLength: cnicBack ? cnicBack.length : 0,
      frontType: cnicFront ? cnicFront.substring(0, 50) : 'none',
      backType: cnicBack ? cnicBack.substring(0, 50) : 'none'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Debug test failed',
      error: error.message
    });
  }
});

// ======== ADMIN ENDPOINTS ========
router.get('/admin/users', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, userType, status } = req.query;
    
    const query = {};
    if (userType) query.userType = userType;
    if (status) query.accountStatus = status;
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } }
      ];
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      data: { users },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        usersPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
// Get user by ID (admin only)
router.get('/admin/users/:id', auth, adminAuth, async (req, res) => {

  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    let mechanicProfile = null;
    if (user.userType === 'mechanic') {
      mechanicProfile = await Mechanic.findOne({ userId: user._id });
    }
    
    res.json({
      success: true,
      data: { 
        user,
        mechanicProfile 
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get user devices (admin only)
router.get('/admin/users/:id/devices', auth, adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('devices username email');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    res.json({
      success: true,
      data: { 
        devices: user.devices || [],
        user: {
          username: user.username,
          email: user.email
        }
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Admin dashboard stats
router.get('/admin/dashboard', auth, adminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalMechanics = await User.countDocuments({ userType: 'mechanic' });
    const totalCustomers = await User.countDocuments({ userType: 'customer' });
    const totalAdmins = await User.countDocuments({ userType: 'admin' });
    
    const pendingMechanics = await Mechanic.countDocuments({ status: 'pending' });
    const approvedMechanics = await Mechanic.countDocuments({ status: 'approved' });
    const rejectedMechanics = await Mechanic.countDocuments({ status: 'rejected' });
    
    const activeUsers = await User.countDocuments({ accountStatus: 'active' });
    const pendingUsers = await User.countDocuments({ accountStatus: 'pending' });
    const suspendedUsers = await User.countDocuments({ accountStatus: 'suspended' });
    
    const recentUsers = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(5);
    
    const recentMechanics = await Mechanic.find()
      .populate('userId', 'username email fullName')
      .sort({ createdAt: -1 })
      .limit(5);
    
    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalMechanics,
          totalCustomers,
          totalAdmins,
          pendingMechanics,
          approvedMechanics,
          rejectedMechanics,
          activeUsers,
          pendingUsers,
          suspendedUsers
        },
        recentUsers,
        recentMechanics
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Fix admin accounts (creates default admin if none exists)
router.post('/admin/fix-admin-accounts', auth, adminAuth, async (req, res) => {
  try {
    const { secret } = req.body;
    
    if (secret !== process.env.ADMIN_REGISTRATION_SECRET) {
      return res.status(403).json({ 
        success: false,
        message: 'Invalid secret' 
      });
    }
    
    const adminCount = await User.countDocuments({ userType: 'admin' });
    
    if (adminCount === 0) {
      const defaultAdmin = await User.create({
        username: 'admin',
        email: 'admin@autocare.com',
        password: 'admin123',
        fullName: 'System Administrator',
        phone: '0300-0000000',
        countryCode: 'PK',
        userType: 'admin',
        isEmailVerified: true,
        accountStatus: 'active',
        adminProfile: {
          adminLevel: 'super_admin',
          permissions: ['all'],
          isActive: true,
          securitySettings: {
            requireSuperAdminForPasswordReset: true,
            twoFactorEnabled: false
          }
        }
      });
      
      return res.json({
        success: true,
        message: 'Default admin account created',
        data: { admin: defaultAdmin }
      });
    }
    
    res.json({
      success: true,
      message: 'Admin accounts already exist',
      adminCount
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Update user status (admin only)
router.get('/admin/mechanics', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    
    const query = {};
    if (status) query.status = status;
    
    if (search) {
      const users = await User.find({
        $or: [
          { username: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { fullName: { $regex: search, $options: 'i' } }
        ],
        userType: 'mechanic'
      }).select('_id');
      
      query.userId = { $in: users.map(u => u._id) };
    }
    
    const mechanics = await Mechanic.find(query)
      .populate('userId', 'username email fullName phone countryCode accountStatus')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Mechanic.countDocuments(query);
    
    res.json({
      success: true,
      data: { mechanics },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalMechanics: total,
        mechanicsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get mechanic by ID (admin only) - FIXED: Add auth middleware
router.get('/admin/mechanics/:id', auth, adminAuth, async (req, res) => {
  try {
    const mechanic = await Mechanic.findById(req.params.id)
      .populate('userId', 'username email fullName phone countryCode accountStatus createdAt');
    
    if (!mechanic) {
      return res.status(404).json({ 
        success: false,
        message: 'Mechanic not found' 
      });
    }
    
    res.json({
      success: true,
      data: { mechanic }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

router.get('/mechanics/my-profile', auth, async (req, res) => {
  try {
    // Check if user is a mechanic
    if (req.user.userType !== 'mechanic') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only mechanics can access this endpoint.'
      });
    }

    // Find mechanic profile for the current user
    const mechanic = await Mechanic.findOne({ userId: req.user._id })
      .populate('userId', 'username email fullName phone countryCode accountStatus createdAt');
    
    if (!mechanic) {
      return res.status(404).json({
        success: false,
        message: 'Mechanic profile not found'
      });
    }

    res.json({
      success: true,
      data: { mechanic }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Update mechanic status (admin only) - FIXED: Add auth middleware
router.patch('/admin/mechanics/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { status, reviewNotes } = req.body;
    const mechanicId = req.params.id;
    
    if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid status' 
      });
    }
    
    const mechanic = await Mechanic.findById(mechanicId).populate('userId');
    if (!mechanic) {
      return res.status(404).json({ 
        success: false,
        message: 'Mechanic not found' 
      });
    }
    
    const oldStatus = mechanic.status;
    mechanic.status = status;
    mechanic.reviewNotes = reviewNotes;
    mechanic.reviewedBy = req.user.id;
    mechanic.reviewedAt = new Date();
    
    await mechanic.save();
    
    // CRITICAL: Update user's mechanicStatus to match mechanic profile
    const userUpdate = {
      mechanicStatus: status
    };
    
    // Also update accountStatus based on mechanic status
    if (status === 'approved') {
      userUpdate.accountStatus = 'active';
    } else if (status === 'suspended') {
      userUpdate.accountStatus = 'suspended';
    } else if (status === 'rejected' && oldStatus === 'approved') {
      // If rejecting an approved mechanic, suspend their account
      userUpdate.accountStatus = 'suspended';
    }
    
    await User.findByIdAndUpdate(
      mechanic.userId._id, 
      userUpdate,
      { new: true }
    );
    
    // Send email notification
    try {
      await sendMechanicStatusUpdate(
        mechanic.userId.email,
        mechanic.userId.username,
        status,
        reviewNotes
      );
    } catch (emailError) {
      console.error('Failed to send status update email:', emailError);
    }
    
    res.json({
      success: true,
      message: `Mechanic status updated from ${oldStatus} to ${status}`,
      data: { mechanic }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
router.post('/logout', auth, async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get all customers (admin only)
router.get('/admin/customers', auth, adminAuth, async (req, res) => {
  try {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    const { page = 1, limit = 10, search, status } = req.query;
    
    // Build query specifically for customers
    const query = { userType: 'customer' };
    
    if (status) query.accountStatus = status;
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    
    const customers = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      data: { 
    customers,
    pagination: {
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      totalCustomers: total,
      customersPerPage: parseInt(limit)}
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Get customer by ID (admin only)
router.get('/admin/customers/:id', auth, adminAuth, async (req, res) => {
  try {
    const user = await User.findOne({ 
      _id: req.params.id, 
      userType: 'customer' 
    }).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'Customer not found' 
      });
    }
    
    res.json({
      success: true,
      data: { customer: user }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

// Update customer status (admin only)
router.patch('/admin/customers/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const customerId = req.params.id;
    
    if (!['active', 'suspended', 'banned'].includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid status. Must be active, suspended, or banned.' 
      });
    }
    
    const customer = await User.findOne({ 
      _id: customerId, 
      userType: 'customer' 
    });
    
    if (!customer) {
      return res.status(404).json({ 
        success: false,
        message: 'Customer not found' 
      });
    }
    
    const oldStatus = customer.accountStatus;
    customer.accountStatus = status;
    await customer.save();
    
    res.json({
      success: true,
      message: `Customer status updated from ${oldStatus} to ${status}`,
      data: { customer }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});
export default router;