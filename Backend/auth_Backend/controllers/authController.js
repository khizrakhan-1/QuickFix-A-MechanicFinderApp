import User from '../models/User.js';
import SecurityLog from '../models/SecurityLog.js';
import { 
  generateOTP, 
  sendOTPEmail, 
  sendPasswordResetEmail,
  verifyOTP,
  sendPasswordResetSuccess,
  sendMechanicStatusUpdate
} from '../services/otpService.js';
import { signToken } from '../services/tokenService.js';
import AppError from '../utils/AppError.js';
import { MECHANIC_STATUS, USER_TYPES } from '../utils/constants.js';
import { verifyRecaptchaToken } from '../utils/recaptchaService.js';
import { 
  handleDeviceManagement
} from '../utils/authUtils.js';
import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client(process.env.GOOGLE_ANDROID_CLIENT_ID);

// Check username availability
const checkUsername = async (req, res, next) => {
  try {
    const { username } = req.query;
    
    if (!username) {
      return next(AppError.badRequestError('Username is required'));
    }

    const user = await User.findOne({ username });
    
    res.status(200).json({
      status: 'success',
      available: !user
    });
  } catch (err) {
    next(err);
  }
};

// Check email availability
const checkEmail = async (req, res, next) => {
  try {
    const { email } = req.query;
    
    if (!email) {
      return next(AppError.badRequestError('Email is required'));
    }

    const user = await User.findOne({ email });
    
    res.status(200).json({
      status: 'success',
      registered: !!user
    });
  } catch (err) {
    next(err);
  }
};

// Send verification email
const sendVerificationEmail = async (req, res, next) => {
  try {
    const { email, userType = 'customer' } = req.body;
    
    if (!email) {
      return next(AppError.badRequestError('Email is required'));
    }

    const user = await User.findOne({ email, userType });
    if (!user) {
      return next(AppError.notFoundError('User'));
    }

    if (user.emailVerified) {
      return next(AppError.badRequestError('Email is already verified'));
    }

    const otp = await generateOTP(email, 'verification');
    await sendOTPEmail(email, otp, 'verification', user.username);

    await SecurityLog.logEvent(
      user._id,
      'verification_email_sent',
      req,
      { email, userType }
    );

    res.status(200).json({
      status: 'success',
      message: 'Verification email sent'
    });
  } catch (err) {
    next(err);
  }
};

// Verify email with OTP
const verifyEmail = async (req, res, next) => {
  try {
    const { email, code, userType = 'customer' } = req.body;
    
    if (!email || !code) {
      return next(AppError.badRequestError('Email and OTP code are required'));
    }

    try {
      await verifyOTP(email, code, 'verification');
    } catch (error) {
      await SecurityLog.logEvent(
        null,
        'verification_failed',
        req,
        { email, reason: error.message, userType }
      );
      return next(AppError.badRequestError(error.message));
    }

    const user = await User.findOneAndUpdate(
      { email, userType },
      { emailVerified: true, emailVerifiedAt: new Date() },
      { new: true }
    );

    if (!user) {
      return next(AppError.notFoundError('User'));
    }

    await SecurityLog.logEvent(
      user._id,
      'account_verified',
      req,
      { email, userType }
    );

    res.status(200).json({
      status: 'success',
      message: 'Email verified successfully'
    });
  } catch (err) {
    next(err);
  }
};

// Request password reset
const requestPasswordReset = async (req, res, next) => {
  try {
    const { email, recaptchaToken, method = 'email', userType = 'customer' } = req.body;
    
    if (!email || !recaptchaToken) {
      return next(AppError.badRequestError('Email and recaptcha token are required'));
    }

    const recaptchaResult = await verifyRecaptchaToken(recaptchaToken);
    if (!recaptchaResult.success) {
      return next(AppError.authorizationError('Security verification failed'));
    }

    const user = await User.findOne({ email, userType });
    if (!user) {
      return res.status(200).json({
        status: 'success',
        message: 'If the email exists, a reset code has been sent'
      });
    }

    const otp = await generateOTP(email, 'passwordReset');
    
    if (method === 'email') {
      await sendPasswordResetEmail(email, otp, user.username);
    }

    await SecurityLog.logEvent(
      user._id,
      'password_reset_requested',
      req,
      { method, userType }
    );

    res.status(200).json({
      status: 'success',
      message: 'Reset code sent successfully',
      cooldown: 60
    });
  } catch (err) {
    next(err);
  }
};

// Register with email/username - UPDATED to match schema
const register = async (req, res, next) => {
  try {
    const { 
      email, 
      username, 
      password, 
      fullName, 
      phone, 
      userType = 'customer', 
      deviceId, 
      deviceInfo,
      mechanicProfile 
    } = req.body;

    // Handle phone format (could be string or object)
    const phoneData = typeof phone === 'string' 
      ? { number: phone, countryCode: 'PK' } 
      : phone;

    
    // Change device structure to match User.js schema:
const devices = deviceId ? [{
  deviceId: deviceId,
  deviceType: deviceInfo?.deviceType || (userType === 'mechanic' ? 'mechanic_app' : 'customer_app'),
  lastActive: new Date(),
  platform: deviceInfo?.platform,
  osVersion: deviceInfo?.osVersion,
  appVersion: deviceInfo?.appVersion,
  fcmToken: deviceInfo?.fcmToken
}] : [];

    const userData = {
      email,
      username,
      password,
      fullName,
      phone: phoneData,
      userType,
      deviceId: deviceId || deviceInfo?.deviceId,
      devices,
      fcmToken: deviceInfo?.fcmToken
    };

    if (userType === USER_TYPES.MECHANIC && mechanicProfile) {
      userData.mechanicProfile = {
        ...mechanicProfile,
        eligibilityStatus: MECHANIC_STATUS.PENDING,
        eligibilitySubmittedAt: new Date()
      };
    }

    const user = await User.create(userData);
    const otp = await generateOTP(email, 'verification');
    await sendOTPEmail(email, otp, 'verification', username);

    await SecurityLog.logEvent(
      user._id,
      'registration_success',
      req,
      { userType }
    );

    user.password = undefined;

    res.status(201).json({
      status: 'success',
      message: 'OTP sent for verification',
      data: {
        userId: user._id,
        email: user.email,
        userType: user.userType
      }
    });

  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      return next(AppError.duplicateError(field));
    }
    next(err);
  }
};

// Unified login for both customers and mechanics - UPDATED
const login = async (req, res, next) => {
  try {
    const { emailOrUsername, password, userType, rememberMe, deviceInfo, deviceId } = req.body;
    
    const actualDeviceId = deviceId || deviceInfo?.deviceId;
    
    if (!emailOrUsername || !password || !userType || !actualDeviceId) {
      return next(AppError.badRequestError('Please provide all required fields'));
    }

    const user = await User.findOne({
      $or: [{ email: emailOrUsername }, { username: emailOrUsername }],
      userType: userType
    }).select('+password +security.failedLoginAttempts +security.accountLockedUntil +mechanicProfile.status');

    if (!user) {
      const userExists = await User.findOne({
        $or: [{ email: emailOrUsername }, { username: emailOrUsername }]
      });
      
      if (userExists) {
        await SecurityLog.logEvent(
          userExists._id,
          'login_failed_wrong_type',
          req,
          { attemptedType: userType }
        );
        return next(AppError.authorizationError(`Account exists but not as ${userType}. Please select correct user type.`));
      }
      
      await SecurityLog.logEvent(
        null,
        'login_failed',
        req,
        { identifier: emailOrUsername, reason: 'User not found' }
      );
      return next(AppError.authorizationError('Invalid credentials'));
    }

    if (user.security?.accountLockedUntil && user.security.accountLockedUntil > Date.now()) {
      const timeLeft = Math.ceil((user.security.accountLockedUntil - Date.now()) / (60 * 1000));
      await SecurityLog.logEvent(
        user._id,
        'account_locked',
        req,
        { lockUntil: user.security.accountLockedUntil }
      );
      return next(AppError.authorizationError(`Account temporarily locked. Try again in ${timeLeft} minutes.`));
    }

    if (user.accountStatus !== 'active') {
      await SecurityLog.logEvent(
        user._id,
        'login_blocked',
        req,
        { reason: 'Account deactivated' }
      );
      return next(AppError.authorizationError('Your account has been deactivated'));
    }

    if (!user.emailVerified) {
      await SecurityLog.logEvent(
        user._id,
        'login_blocked',
        req,
        { reason: 'Email not verified' }
      );
      return next(AppError.authorizationError('Account not verified. Please verify your email.'));
    }

    // Check if mechanic account is approved
    if (user.userType === USER_TYPES.MECHANIC && 
        user.mechanicProfile?.status !== MECHANIC_STATUS.APPROVED) {
      let errorMessage = 'Mechanic account is pending approval';
      let errorCode = 'PENDING_APPROVAL';
      
      if (user.mechanicProfile.status === MECHANIC_STATUS.REJECTED) {
        errorMessage = 'Mechanic application was rejected';
        errorCode = 'APPLICATION_REJECTED';
      } else if (user.mechanicProfile.status === MECHANIC_STATUS.SUSPENDED) {
        errorMessage = 'Mechanic account is suspended';
        errorCode = 'ACCOUNT_SUSPENDED';
      }
      
      return next(AppError.authorizationError(errorMessage, errorCode));
    }

    const isCorrectPassword = await user.comparePassword(password);
    if (!isCorrectPassword) {
      user.security.failedLoginAttempts = (user.security.failedLoginAttempts || 0) + 1;
      
      if (user.security.failedLoginAttempts >= 5) {
        user.security.accountLockedUntil = Date.now() + 30 * 60 * 1000;
      }
      
      await user.save({ validateBeforeSave: false });
      
      const attemptsLeft = 5 - user.security.failedLoginAttempts;
      
      await SecurityLog.logEvent(
        user._id,
        'login_failed',
        req,
        { attempts: user.security.failedLoginAttempts }
      );
      
      let errorMessage = 'Invalid password';
      if (user.security.failedLoginAttempts >= 5) {
        errorMessage = 'Account locked due to multiple failed attempts. Try again in 30 minutes.';
      } else if (attemptsLeft > 0) {
        errorMessage += `. ${attemptsLeft} attempts remaining`;
      }
      
      return next(AppError.authorizationError(errorMessage));
    }

    // Reset security counters
    user.security.failedLoginAttempts = 0;
    user.security.accountLockedUntil = null;
    user.lastLogin = new Date();
    user.totalLogins = (user.totalLogins || 0) + 1;

    const maxDevices = user.userType === 'mechanic' ? 3 : 5;
    let deviceData = null;
    
    try {
      deviceData = await handleDeviceManagement(user, actualDeviceId, req, maxDevices);
    } catch (deviceError) {
      return next(AppError.authorizationError(deviceError.message));
    }

    await user.save({ validateBeforeSave: false });

    const tokenPayload = {
      id: user._id,
      userType: user.userType,
      deviceId: deviceData?.deviceId || actualDeviceId,
      deviceType: deviceData?.deviceType || (userType === 'mechanic' ? 'mechanic_app' : 'customer_app')
    };

    const token = signToken(tokenPayload, rememberMe ? '30d' : '1d');

    const responseData = {
      id: user._id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      userType: user.userType,
      phone: user.phone
    };

    if (user.userType === USER_TYPES.MECHANIC && user.mechanicProfile) {
      responseData.mechanicProfile = {
        status: user.mechanicProfile.status,
        specialization: user.mechanicProfile.specialization,
        yearsOfExperience: user.mechanicProfile.yearsOfExperience
      };
    }

    await SecurityLog.logEvent(user._id, 'login_success', req, { deviceId: actualDeviceId });

    res.status(200).json({
      status: 'success',
      token,
      tokenExpiresIn: rememberMe ? '30d' : '1d',
      data: {
        user: responseData
      }
    });

  } catch (err) {
    next(AppError.internalError('Login failed. Please try again.'));
  }
};

// Google OAuth login - UPDATED
const googleLogin = async (req, res, next) => {
  try {
    const { token, userType, deviceInfo } = req.body;
    
    if (!token || !userType) {
      return next(AppError.badRequestError('Google token and user type are required'));
    }

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;
    
    let user = await User.findOne({
      $or: [
        { email },
        { 'socialAuth.googleId': googleId }
      ]
    });
    
    if (user) {
      if (!user.socialAuth?.googleId) {
        user.socialAuth = { googleId, isVerified: true };
        user.emailVerified = true;
        await user.save();
      }
    } else {
      user = await User.create({
        email,
        fullName: name,
        profilePicture: picture,
        userType,
        socialAuth: { googleId, isVerified: true },
        emailVerified: true,
        username: `${email.split('@')[0]}_${Math.random().toString(36).substr(2, 5)}`,
        accountStatus: 'active',
        deviceId: deviceInfo?.deviceId || 'google-auth',
        phone: { number: '', countryCode: '' }
      });
    }

    if (user.userType === USER_TYPES.MECHANIC && 
        user.mechanicProfile?.status !== MECHANIC_STATUS.APPROVED) {
      return next(AppError.authorizationError(
        'Mechanic account is pending approval',
        'PENDING_APPROVAL'
      ));
    }

    const maxDevices = user.userType === 'mechanic' ? 3 : 5;
    let deviceData = null;
    
    try {
      deviceData = await handleDeviceManagement(user, deviceInfo?.deviceId, req, maxDevices);
    } catch (deviceError) {
      return next(AppError.authorizationError(deviceError.message));
    }

    user.lastLogin = new Date();
    user.totalLogins = (user.totalLogins || 0) + 1;
    await user.save({ validateBeforeSave: false });

    const tokenPayload = {
      id: user._id,
      userType: user.userType,
      deviceId: deviceData?.deviceId || deviceInfo?.deviceId,
      deviceType: deviceData?.deviceType || (userType === 'mechanic' ? 'mechanic_app' : 'customer_app')
    };
    
    const authToken = signToken(tokenPayload);

    const responseData = {
      id: user._id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      userType: user.userType,
      phone: user.phone
    };

    if (user.userType === USER_TYPES.MECHANIC && user.mechanicProfile) {
      responseData.mechanicProfile = {
        status: user.mechanicProfile.status,
        specialization: user.mechanicProfile.specialization
      };
    }

    await SecurityLog.logEvent(user._id, 'login_success', req, { 
      method: 'google',
      deviceId: deviceInfo?.deviceId 
    });

    res.status(200).json({
      status: 'success',
      token: authToken,
      data: {
        user: responseData
      }
    });
  } catch (error) {
    if (error.message?.includes('Invalid token')) {
      return next(AppError.authorizationError('Invalid Google token'));
    }
    
    next(AppError.internalError('Google login failed. Please try again.'));
  }
};

// Admin login - UPDATED
const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return next(AppError.badRequestError('Email and password are required'));
    }

    const user = await User.findOne({ 
      email, 
      userType: USER_TYPES.ADMIN 
    }).select('+password');

    if (!user) {
      return next(AppError.authorizationError('Invalid admin credentials'));
    }

    if (user.accountStatus !== 'active') {
      return next(AppError.authorizationError('Admin account is deactivated'));
    }

    const isCorrectPassword = await user.comparePassword(password);
    if (!isCorrectPassword) {
      return next(AppError.authorizationError('Invalid admin credentials'));
    }

    const tokenPayload = {
      id: user._id,
      userType: user.userType,
      role: user.adminProfile?.adminLevel || 'admin',
      deviceId: 'admin_portal'
    };

    const token = signToken(tokenPayload, '8h');

    await SecurityLog.logEvent(user._id, 'admin_login_success', req);

    res.status(200).json({
      status: 'success',
      token,
      data: {
        user: {
          id: user._id,
          email: user.email,
          fullName: user.fullName,
          userType: user.userType,
          role: user.adminProfile?.adminLevel
        }
      }
    });
  } catch (err) {
    next(AppError.internalError('Admin login failed'));
  }
};

// Submit mechanic eligibility data
const submitMechanicEligibility = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const eligibilityData = req.body;
    
    const user = await User.findById(userId);
    if (!user || user.userType !== USER_TYPES.MECHANIC) {
      return next(AppError.badRequestError('Only mechanics can submit eligibility data'));
    }
    
    user.mechanicProfile = {
      ...user.mechanicProfile.toObject(),
      ...eligibilityData,
      status: MECHANIC_STATUS.UNDER_REVIEW,
      eligibilitySubmittedAt: new Date()
    };
    
    await user.save();
    
    await SecurityLog.logEvent(
      user._id,
      'mechanic_eligibility_submitted',
      req,
      { status: MECHANIC_STATUS.UNDER_REVIEW }
    );

    res.status(200).json({
      status: 'success',
      message: 'Eligibility data submitted for review',
      data: { user: user.toObject() }
    });
  } catch (error) {
    next(error);
  }
};

// Check mechanic status
const checkMechanicStatus = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user || user.userType !== USER_TYPES.MECHANIC) {
      return next(AppError.badRequestError('User is not a mechanic'));
    }
    
    res.status(200).json({
      status: 'success',
      data: {
        mechanicStatus: user.mechanicProfile.status,
        reviewNotes: user.mechanicProfile.reviewNotes || ''
      }
    });
  } catch (error) {
    next(error);
  }
};

// Enhanced Reset Password with proper OTP verification
const resetPassword = async (req, res, next) => {
  try {
    const { email, code, newPassword, recaptchaToken, userType = 'customer' } = req.body;
    
    if (!email || !code || !newPassword || !recaptchaToken) {
      return next(AppError.badRequestError('All fields are required'));
    }

    const recaptchaResult = await verifyRecaptchaToken(recaptchaToken);
    if (!recaptchaResult.success) {
      await SecurityLog.logEvent(
        null,
        'recaptcha_failed',
        req,
        { email, action: 'password_reset_confirm', userType }
      );
      return next(AppError.authorizationError('Security verification failed'));
    }

    try {
      await verifyOTP(email, code, 'passwordReset');
    } catch (error) {
      await SecurityLog.logEvent(
        null,
        'password_reset_failed',
        req,
        { email, reason: error.message, userType }
      );
      return next(AppError.badRequestError(error.message));
    }

    const user = await User.findOne({ 
      email,
      userType
    }).select('+password');

    if (!user) {
      await SecurityLog.logEvent(
        null,
        'password_reset_failed',
        req,
        { email, reason: 'User not found', userType }
      );
      return next(AppError.notFoundError('User'));
    }

    user.password = newPassword;
    user.security.lastPasswordChange = new Date();
    await user.save();

    await sendPasswordResetSuccess(email, user.username);

    await SecurityLog.logEvent(user._id, 'password_reset_success', req, { userType });

    res.status(200).json({
      status: 'success',
      message: 'Password updated successfully'
    });
  } catch (err) {
    await SecurityLog.logEvent(null, 'password_reset_error', req, { error: err.message, userType });
    next(AppError.internalError('Password reset failed. Please try again.'));
  }
};

// Get current user
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password -security.passwordHistory');

    if (!user) {
      return next(AppError.notFoundError('User'));
    }

    res.status(200).json({
      status: 'success',
      data: {
        user: user.toObject()
      }
    });
  } catch (err) {
    next(err);
  }
};

// Admin controller methods
const getAdminDashboard = async (req, res, next) => {
  try {
    const customerCount = await User.countDocuments({ userType: USER_TYPES.CUSTOMER });
    const mechanicCount = await User.countDocuments({ userType: USER_TYPES.MECHANIC });
    const pendingMechanics = await User.countDocuments({ 
      userType: USER_TYPES.MECHANIC,
      'mechanicProfile.status': MECHANIC_STATUS.PENDING
    });
    
    res.status(200).json({
      status: 'success',
      data: {
        counts: {
          customers: customerCount,
          mechanics: mechanicCount,
          pendingMechanics
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getUsersList = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const skip = (page - 1) * limit;
    
    const filter = { userType: USER_TYPES.CUSTOMER };
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } }
      ];
    }
    
    const users = await User.find(filter)
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });
    
    const total = await User.countDocuments(filter);
    
    res.status(200).json({
      status: 'success',
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMechanicsList = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, search = '' } = req.query;
    const skip = (page - 1) * limit;
    
    const filter = { userType: USER_TYPES.MECHANIC };
    
    if (status) {
      filter['mechanicProfile.status'] = status;
    }
    
    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { fullName: { $regex: search, $options: 'i' } }
      ];
    }

    const mechanics = await User.find(filter)
      .select('-password')
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });
    
    const total = await User.countDocuments(filter);
    
    res.status(200).json({
      status: 'success',
      data: {
        mechanics,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { accountStatus } = req.body;
    
    if (!['active', 'suspended', 'deactivated'].includes(accountStatus)) {
      return next(AppError.badRequestError('Invalid account status'));
    }
    
    const user = await User.findByIdAndUpdate(
      userId,
      { accountStatus },
      { new: true, runValidators: true }
    );
    
    if (!user) {
      return next(AppError.notFoundError('User'));
    }
    
    await SecurityLog.logEvent(
      user._id,
      'account_status_updated',
      req,
      { status: accountStatus, updatedBy: req.user.id }
    );
    
    res.status(200).json({
      status: 'success',
      message: 'User status updated successfully',
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

const approveMechanic = async (req, res, next) => {
  try {
    const { mechanicId } = req.params;
    const { status, reviewNotes } = req.body;
    
    if (![MECHANIC_STATUS.APPROVED, MECHANIC_STATUS.REJECTED].includes(status)) {
      return next(AppError.badRequestError('Invalid status'));
    }
    
    const user = await User.findById(mechanicId);
    if (!user || user.userType !== USER_TYPES.MECHANIC) {
      return next(AppError.notFoundError('Mechanic'));
    }
    
    user.mechanicProfile.status = status;
    if (reviewNotes) {
      user.mechanicProfile.reviewNotes = reviewNotes;
    }
    
    await user.save();
    
    await sendMechanicStatusUpdate(user.email, user.username, status, reviewNotes);
    
    await SecurityLog.logEvent(
      user._id,
      'mechanic_status_updated',
      req,
      { status, updatedBy: req.user.id }
    );
    
    res.status(200).json({
      status: 'success',
      message: `Mechanic application ${status === MECHANIC_STATUS.APPROVED ? 'approved' : 'rejected'}`,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

const getAdminProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.status(200).json({
      status: 'success',
      data: { admin: user }
    });
  } catch (error) {
    next(error);
  }
};

const updateAdminProfile = async (req, res, next) => {
  try {
    const { fullName, phone } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { fullName, phone },
      { new: true, runValidators: true }
    ).select('-password');
    
    res.status(200).json({
      status: 'success',
      message: 'Admin profile updated successfully',
      data: { admin: user }
    });
  } catch (error) {
    next(error);
  }
};

// Export all controller functions
export default {
  checkUsername,
  checkEmail,
  sendVerificationEmail,
  verifyEmail,
  register,
  login,
  googleLogin,
  adminLogin,
  requestPasswordReset,
  submitMechanicEligibility,
  checkMechanicStatus,
  resetPassword,
  getMe,
  getAdminDashboard,
  getUsersList,
  getMechanicsList,
  updateUserStatus,
  approveMechanic,
  getAdminProfile,
  updateAdminProfile
};