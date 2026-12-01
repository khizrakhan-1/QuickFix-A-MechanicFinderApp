import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { signToken } from './tokenService.js';
import { sendVerificationEmail } from './emailService.js';
import { generateOTP, verifyOTP } from './otpService.js';

/**
 * Register a new user
 */
export const register = async (userData) => {
  // 1. Check if user exists
  const existingUser = await User.findOne({ 
    $or: [
      { email: userData.email },
      { username: userData.username }
    ]
  });

  if (existingUser) {
    throw new AppError('Email or username already exists', 400);
  }

  // 2. Create user
  const user = await User.create({
    username: userData.username,
    email: userData.email,
    password: userData.password,
    role: userData.role || 'user',
    isVerified: false
  });

  // 3. Generate verification OTP
  const otp = generateOTP(user.email);
  await sendVerificationEmail(user.email, otp);

  // 4. Generate auth token
  const token = signToken(user._id);

  return { user, token };
};

/**
 * Login user
 */
export const login = async (email, password) => {
  // 1. Check if user exists and password is correct
  const user = await User.findOne({ email }).select('+password');
  
  if (!user || !(await user.correctPassword(password))) {
    throw new AppError('Incorrect email or password', 401);
  }

  // 2. Check if user is verified
  if (!user.isVerified) {
    throw new AppError('Please verify your email first', 403);
  }

  // 3. Generate token
  const token = signToken(user._id);

  return { user, token };
};

/**
 * Verify user email with OTP
 */
export const verifyEmail = async (email, otp) => {
  // 1. Verify OTP
  const isValid = verifyOTP(email, otp);
  
  if (!isValid) {
    throw new AppError('Invalid or expired OTP', 400);
  }

  // 2. Update user verification status
  const user = await User.findOneAndUpdate(
    { email },
    { isVerified: true },
    { new: true }
  );

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return user;
};

/**
 * Check username availability
 */
export const checkUsername = async (username) => {
  const exists = await User.exists({ username });
  return !exists;
};