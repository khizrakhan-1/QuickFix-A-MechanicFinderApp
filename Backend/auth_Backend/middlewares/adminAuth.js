// middlewares/adminAuth.js
const adminAuth = async (req, res, next) => {
  try {
    console.log('Admin auth check for user:', req.user?._id);
    
    if (!req.user) {
      console.log('No user found in request - auth middleware may not have run');
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please ensure auth middleware runs first.',
        code: 'AUTH_MIDDLEWARE_MISSING'
      });
    }
    
    // Check if user is an admin
    if (req.user.userType !== 'admin') {
      console.log('Admin access denied for user:', req.user._id, 'Type:', req.user.userType);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.',
        code: 'ADMIN_REQUIRED'
      });
    }

    // Additional check: Make sure the user has an active admin profile
    if (!req.user.adminProfile || !req.user.adminProfile.isActive) {
      console.log('Admin profile not active for user:', req.user._id);
      return res.status(403).json({
        success: false,
        message: 'Admin account is deactivated.',
        code: 'ADMIN_DEACTIVATED'
      });
    }

    console.log('Admin access granted for user:', req.user._id);
    next();
  } catch (error) {
    console.error('Admin auth error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error in admin authentication',
      code: 'SERVER_ERROR'
    });
  }
};

export default adminAuth;