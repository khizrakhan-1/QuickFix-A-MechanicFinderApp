import jwt from 'jsonwebtoken';
import User from '../models/User.js';
export const mechanicEligibilityAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: 'Access denied. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select('+accountStatus +userType +mechanicStatus +mechanicEligibilitySubmitted');

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Check if user is a mechanic
    if (user.userType !== 'mechanic') {
      return res.status(401).json({ 
        success: false,
        message: 'Access denied. Mechanic account required.',
        code: 'MECHANIC_REQUIRED'
      });
    }

    // Check if application already exists
    const existingApplication = await Mechanic.findOne({ userId: user._id });
    
    console.log('Auth check - User:', {
      id: user._id,
      mechanicStatus: user.mechanicStatus,
      eligibilitySubmitted: user.mechanicEligibilitySubmitted
    });
    
    console.log('Auth check - Existing application:', existingApplication ? {
      id: existingApplication._id,
      status: existingApplication.status
    } : 'None');
    
    if (existingApplication && existingApplication.status !== 'rejected') {
      return res.status(400).json({ 
        success: false,
        message: 'Application already submitted',
        code: 'APPLICATION_EXISTS',
        existingStatus: existingApplication.status
      });
    }

    req.user = user;
    next();
    
  } catch (error) {
    console.error('Mechanic eligibility auth error:', error);
    res.status(401).json({ 
      success: false,
      message: 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }
};