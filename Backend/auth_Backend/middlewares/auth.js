import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const auth = async (req, res, next) => {
  try {
    let token;
    
    // Check for token in multiple locations
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.substring(7);
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    } else if (req.query?.token) {
      token = req.query.token;
    }
    
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: 'Access denied. No authentication token provided.',
        code: 'NO_TOKEN'
      });
    }
    
    try {
      let decoded;
      let isTokenExpired = false;
      
      try {
        // First try to verify normally
        decoded = jwt.verify(token, process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4');
      } catch (verifyError) {
        if (verifyError.name === 'TokenExpiredError') {
          // Token is expired, but decode it anyway to get user info
          isTokenExpired = true;
          decoded = jwt.decode(token);
          
          if (!decoded || !decoded.id) {
            return res.status(401).json({ 
              success: false,
              message: 'Invalid authentication token.',
              code: 'INVALID_TOKEN'
            });
          }
          
          console.log('Token expired but allowing request for potential refresh');
        } else {
          // For other JWT errors, reject immediately
          return res.status(401).json({ 
            success: false,
            message: 'Invalid authentication token.',
            code: 'INVALID_TOKEN'
          });
        }
      }
      
      // FIXED: Remove .lean() to get Mongoose document
      const currentUser = await User.findById(decoded.id)
        .select('+accountStatus +userType +mechanicStatus +mechanicEligibilitySubmitted +adminProfile');
      
      if (!currentUser) {
        return res.status(401).json({ 
          success: false,
          message: 'User account no longer exists.',
          code: 'USER_NOT_FOUND'
        });
      }
      
      // Check if account is active (even for expired tokens)
      if (currentUser.accountStatus !== 'active') {
        let message = 'Account is not active';
        let code = 'ACCOUNT_INACTIVE';
        
        if (currentUser.accountStatus === 'pending') {
          message = 'Account is pending approval';
          code = 'ACCOUNT_PENDING';
        } else if (currentUser.accountStatus === 'suspended') {
          message = 'Account has been suspended';
          code = 'ACCOUNT_SUSPENDED';
        } else if (currentUser.accountStatus === 'banned') {
          message = 'Account has been banned';
          code = 'ACCOUNT_BANNED';
        } else if (currentUser.accountStatus === 'deleted') {
          message = 'Account has been deleted';
          code = 'ACCOUNT_DELETED';
        }
        
        return res.status(401).json({ 
          success: false,
          message,
          code,
          userType: currentUser.userType,
          accountStatus: currentUser.accountStatus
        });
      }
      
      // If token is expired, set a flag but don't reject the request
      if (isTokenExpired) {
        req.tokenExpired = true;
        // Continue processing the request - the client interceptor will handle refresh
      }
      
      // Attach user to request as Mongoose document
      req.user = currentUser;
      req.userType = currentUser.userType;
      
      // Add helper flags
      req.isAdmin = currentUser.userType === 'admin';
      req.isMechanic = currentUser.userType === 'mechanic';
      req.isCustomer = currentUser.userType === 'customer';
      
      // Add mechanic-specific flags
      if (currentUser.userType === 'mechanic') {
        req.requiresEligibility = !currentUser.mechanicEligibilitySubmitted && currentUser.mechanicStatus === 'not_submitted';
        req.pendingApproval = currentUser.mechanicStatus === 'pending';
        req.eligibilityRejected = currentUser.mechanicStatus === 'rejected';
      }
      
      next();
    } catch (error) {
      console.error('Token verification error:', error);
      return res.status(401).json({ 
        success: false,
        message: 'Authentication failed.',
        code: 'AUTH_FAILED'
      });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during authentication', 
      code: 'SERVER_ERROR',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Optional: Create specialized middleware functions
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
      code: 'ADMIN_REQUIRED'
    });
  }
  next();
};

export const requireMechanic = (req, res, next) => {
  if (!req.user || req.user.userType !== 'mechanic') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Mechanic account required.',
      code: 'MECHANIC_REQUIRED'
    });
  }
  
  // Additional mechanic-specific checks
  if (req.user.mechanicStatus !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Mechanic account not yet approved.',
      code: 'MECHANIC_NOT_APPROVED',
      mechanicStatus: req.user.mechanicStatus
    });
  }
  
  next();
};

export const requireCustomer = (req, res, next) => {
  if (!req.user || req.user.userType !== 'customer') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Customer account required.',
      code: 'CUSTOMER_REQUIRED'
    });
  }
  next();
};

export const optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.substring(7);
    }
    
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4');
        const currentUser = await User.findById(decoded.id)
          .select('+accountStatus +userType')
          .lean();
        
        if (currentUser && currentUser.accountStatus === 'active') {
          req.user = currentUser;
          req.userType = currentUser.userType;
          req.isAuthenticated = true;
        }
      } catch (error) {
        // Silently fail for optional auth
        console.log('Optional auth failed:', error.message);
      }
    }
    
    next();
  } catch (error) {
    next(); // Continue even if optional auth fails
  }
};

export default auth;