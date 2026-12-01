import jwt from 'jsonwebtoken';
import AppError from '../utils/AppError.js';
import axios from 'axios';
import User from '../models/User.js';
import { USER_TYPES, MECHANIC_STATUS } from '../utils/constants.js';

// Enhanced reCAPTCHA verification service with better error handling
const verifyRecaptchaToken = async (token) => {
  try {
    const response = await axios.post(
      'https://www.google.com/recaptcha/api/siteverify',
      null,
      {
        params: {
          secret: process.env.RECAPTCHA_SECRET_KEY,
          response: token
        },
        timeout: 5000 // 5 second timeout
      }
    );

    return {
      success: response.data.success,
      score: response.data.score,
      action: response.data.action,
      timestamp: response.data.challenge_ts,
      hostname: response.data.hostname
    };
  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return { 
      success: false,
      error: error.message 
    };
  }
};

// Device management function
const handleDeviceManagement = async (user, deviceId, req, maxDevices = 5) => {
  const device = user.devices.find(d => d.deviceId === deviceId);
  
  if (device) {
    // Update existing device
    device.lastActive = new Date();
    device.ipAddress = req.ip;
    device.userAgent = req.get('User-Agent');
  } else {
    // Check device limit
    if (user.devices.length >= maxDevices) {
      throw new AppError(
        `Maximum ${maxDevices} devices allowed. Please logout from another device.`,
        403,
        'DEVICE_LIMIT_EXCEEDED'
      );
    }
    
    // Add new device
    user.devices.push({
      deviceId,
      deviceType: req.headers['device-type'] || 'unknown',
      lastActive: new Date(),
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
  }
  
  await user.save({ validateBeforeSave: false });
  return device || user.devices[user.devices.length - 1];
};

// Enhanced authentication middleware with mechanic status handling
export const protect = (options = {}) => {
  return async (req, res, next) => {
    try {
      // 1. Check if reCAPTCHA is required for this route
      const requiresRecaptcha = options.recaptcha;
      let recaptchaResult = null;
      
      if (requiresRecaptcha) {
        const recaptchaToken = req.headers['recaptcha-token'];
        
        if (!recaptchaToken) {
          return next(new AppError('reCAPTCHA token is required', 400, 'RECAPTCHA_REQUIRED'));
        }
        
        recaptchaResult = await verifyRecaptchaToken(recaptchaToken);
        
        if (!recaptchaResult.success) {
          return next(new AppError(
            'Security verification failed', 
            403, 
            'RECAPTCHA_FAILED',
            { score: recaptchaResult.score }
          ));
        }
        
        if (recaptchaResult.score && recaptchaResult.score < 0.5) {
          return next(new AppError(
            'Suspicious activity detected', 
            403, 
            'LOW_RECAPTCHA_SCORE',
            { score: recaptchaResult.score }
          ));
        }
      }

      // 2. Get JWT token and device ID from headers
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
      const deviceId = req.headers['device-id'];

      if (!token) {
        return next(new AppError('Authentication token is required', 401, 'TOKEN_MISSING'));
      }
      
      if (!deviceId) {
        return next(new AppError('Device ID is required', 401, 'DEVICE_ID_MISSING'));
      }

      // 3. Verify JWT token
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
          algorithms: ['HS256']
        });
      } catch (jwtError) {
        if (jwtError.name === 'TokenExpiredError') {
          return next(new AppError('Token expired', 401, 'TOKEN_EXPIRED'));
        }
        if (jwtError.name === 'JsonWebTokenError') {
          return next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
        }
        return next(new AppError('Authentication failed', 401, 'AUTH_FAILED'));
      }

      // 4. Validate token structure
      if (!decoded.id || !decoded.deviceId || !decoded.deviceType) {
        return next(new AppError('Invalid token payload', 401, 'INVALID_TOKEN_PAYLOAD'));
      }

      // 5. Verify device matches token
      if (decoded.deviceId !== deviceId) {
        return next(new AppError('Unauthorized device access', 401, 'DEVICE_MISMATCH'));
      }

      // 6. Fetch user and verify device status
      const user = await User.findById(decoded.id).select('+devices +mechanicProfile');
      if (!user) {
        return next(new AppError('User not found', 404, 'USER_NOT_FOUND'));
      }

      // 7. Check if user account is active
      if (user.accountStatus !== 'active') {
        return next(new AppError('Account is deactivated', 403, 'ACCOUNT_DEACTIVATED'));
      }

      // 8. Check if mechanic account is approved
      if (user.userType === USER_TYPES.MECHANIC) {
        if (user.mechanicProfile?.status !== MECHANIC_STATUS.APPROVED) {
          let errorMessage = 'Mechanic account is pending approval';
          let errorCode = 'PENDING_APPROVAL';
          
          if (user.mechanicProfile?.status === MECHANIC_STATUS.REJECTED) {
            errorMessage = 'Mechanic application was rejected';
            errorCode = 'APPLICATION_REJECTED';
          } else if (user.mechanicProfile?.status === MECHANIC_STATUS.SUSPENDED) {
            errorMessage = 'Mechanic account is suspended';
            errorCode = 'ACCOUNT_SUSPENDED';
          }
          
          return next(new AppError(errorMessage, 403, errorCode));
        }
      }

      // 9. Handle device management
      const maxDevices = user.userType === 'mechanic' ? 3 : 5;
      try {
        await handleDeviceManagement(user, deviceId, req, maxDevices);
      } catch (deviceError) {
        return next(deviceError);
      }

      // 10. Check if device session is expired (30 days)
      const device = user.devices.find(d => d.deviceId === deviceId);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      if (device.lastActive < thirtyDaysAgo) {
        return next(new AppError('Device session expired', 401, 'SESSION_EXPIRED'));
      }

      // 11. Attach user to request
      req.user = {
        id: decoded.id,
        userType: decoded.userType,
        deviceId: decoded.deviceId,
        deviceType: decoded.deviceType,
        ...(decoded.role && { role: decoded.role })
      };
      
      // 12. Attach reCAPTCHA result if used
      if (requiresRecaptcha) {
        req.recaptcha = recaptchaResult;
      }

      next();
    } catch (error) {
      console.error('Authentication middleware error:', error);
      
      if (error.isOperational) {
        return next(error);
      }
      
      return next(new AppError('Authentication failed', 500, 'AUTHENTICATION_ERROR'));
    }
  };
};

// Enhanced role-based access control middleware
export const restrictTo = (...allowedTypes) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
      }
      
      const userType = req.user.userType;
      
      // Handle admin roles separately
      if (userType === USER_TYPES.ADMIN) {
        if (!req.user.role || !allowedTypes.includes(req.user.role)) {
          return next(new AppError(
            `Admin permission denied. Required role: ${allowedTypes.join(' or ')}`,
            403,
            'ADMIN_PERMISSION_DENIED'
          ));
        }
      } 
      // Handle non-admin user types
      else if (!allowedTypes.includes(userType)) {
        return next(new AppError(
          `Access denied. Required account type: ${allowedTypes.join(' or ')}`,
          403,
          'ACCESS_DENIED'
        ));
      }
      
      next();
    } catch (error) {
      next(new AppError('Authorization check failed', 500, 'AUTHORIZATION_ERROR'));
    }
  };
};

// Admin authentication middleware
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.userType !== 'admin') {
    return next(new AppError('Admin access required', 403, 'ADMIN_ACCESS_REQUIRED'));
  }
  next();
};

export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.userType !== 'admin' || req.user.role !== 'super_admin') {
    return next(new AppError('Super admin access required', 403, 'SUPER_ADMIN_REQUIRED'));
  }
  next();
};

export const checkAdminPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user || 
        req.user.userType !== 'admin' || 
        !req.user.permissions?.includes(permission)) {
      return next(new AppError(`Permission denied: ${permission}`, 403, 'PERMISSION_DENIED'));
    }
    next();
  };
};

// Enhanced reCAPTCHA verification middleware
export const verifyRecaptcha = (action, minScore = 0.5) => {
  return async (req, res, next) => {
    try {
      const token = req.body.recaptchaToken || req.headers['recaptcha-token'];
      
      if (!token) {
        return next(new AppError('reCAPTCHA token is required', 400, 'RECAPTCHA_REQUIRED'));
      }
      
      const result = await verifyRecaptchaToken(token);
      
      if (!result.success) {
        return next(new AppError(
          'Security verification failed', 
          403, 
          'RECAPTCHA_FAILED',
          { error: result.error }
        ));
      }
      
      if (action && result.action !== action) {
        return next(new AppError(
          `reCAPTCHA action mismatch: expected ${action}`, 
          403, 
          'RECAPTCHA_ACTION_MISMATCH'
        ));
      }
      
      if (result.score && result.score < minScore) {
        return next(new AppError(
          `reCAPTCHA score too low: ${result.score}`, 
          403, 
          'LOW_RECAPTCHA_SCORE'
        ));
      }
      
      req.recaptcha = result;
      next();
    } catch (error) {
      next(new AppError('Security verification failed', 500, 'RECAPTCHA_ERROR'));
    }
  };
};

// Enhanced device validation middleware
export const validateDevice = (requiredType) => {
  return (req, res, next) => {
    try {
      if (req.user.deviceType !== requiredType) {
        return next(new AppError(
          `This action requires ${requiredType} device access`,
          403,
          'INVALID_DEVICE_TYPE'
        ));
      }
      next();
    } catch (error) {
      next(new AppError('Device validation failed', 500, 'DEVICE_VALIDATION_ERROR'));
    }
  };
};

// New middleware to check mechanic profile completion
export const requireMechanicProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (user.userType !== USER_TYPES.MECHANIC) {
      return next(new AppError(
        'This action is only available for mechanics',
        403,
        'NOT_A_MECHANIC'
      ));
    }
    
    if (!user.mechanicProfile?.isProfileComplete) {
      return next(new AppError(
        'Mechanic profile is not complete',
        403,
        'PROFILE_INCOMPLETE'
      ));
    }
    
    next();
  } catch (error) {
    next(new AppError('Profile validation failed', 500, 'PROFILE_VALIDATION_ERROR'));
  }
};

// New middleware for admin password reset authorization
export const requirePasswordResetPermission = async (req, res, next) => {
  try {
    if (!req.user || req.user.userType !== 'admin') {
      return next(new AppError('Admin access required', 403, 'ADMIN_ACCESS_REQUIRED'));
    }

    const user = await User.findById(req.user.id);
    
    // Check if admin has permission to reset passwords
    if (!user.adminProfile?.permissions?.includes('reset_passwords')) {
      return next(new AppError(
        'Permission denied: reset_passwords',
        403,
        'PERMISSION_DENIED'
      ));
    }

    // Check if super admin approval is required
    if (user.adminProfile?.securitySettings?.requireSuperAdminForPasswordReset &&
        user.adminProfile?.adminLevel !== 'super_admin') {
      return next(new AppError(
        'Super admin approval required for password reset',
        403,
        'SUPER_ADMIN_APPROVAL_REQUIRED'
      ));
    }

    next();
  } catch (error) {
    next(new AppError('Authorization check failed', 500, 'AUTHORIZATION_ERROR'));
  }
};

// Middleware to verify admin can perform sensitive operations
export const verifyAdminAction = (actionType) => {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.userType !== 'admin') {
        return next(new AppError('Admin access required', 403, 'ADMIN_ACCESS_REQUIRED'));
      }

      const user = await User.findById(req.user.id);
      
      // Record the admin action for audit purposes
      await user.recordAdminAction(actionType);
      
      next();
    } catch (error) {
      next(new AppError('Admin action verification failed', 500, 'ADMIN_ACTION_ERROR'));
    }
  };
};

export default { 
  protect, 
  restrictTo, 
  verifyRecaptcha,
  validateDevice,
  requireMechanicProfile,
  requireAdmin,
  requireSuperAdmin,
  checkAdminPermission,
  requirePasswordResetPermission,
  verifyAdminAction
};