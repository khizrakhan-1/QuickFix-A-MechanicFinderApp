import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// 1. Key Management
const generateSecret = () => crypto.randomBytes(64).toString('hex');
const JWT_SECRET = process.env.JWT_SECRET || generateSecret();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '90d';

// 2. Token Generation
export const signToken = (payload, expiresIn = JWT_EXPIRES_IN) => {
  return jwt.sign(
    { 
      ...payload,
      iat: Math.floor(Date.now() / 1000)
    },
    JWT_SECRET,
    { 
      expiresIn,
      algorithm: 'HS256' 
    }
  );
};

// 3. Token Verification
export const verifyToken = async (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) throw new AppError('User no longer exists', 401);

    if (user.passwordChangedAt && decoded.iat < user.passwordChangedAt.getTime() / 1000) {
      throw new AppError('Password changed recently', 401);
    }

    return { user, decoded };
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new AppError('Session expired', 401);
    if (err.name === 'JsonWebTokenError') throw new AppError('Invalid token', 401);
    throw err;
  }
};