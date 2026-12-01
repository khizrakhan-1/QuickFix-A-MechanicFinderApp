import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export const getMe = async (req, res, next) => {
  try {
    // 1. Get user from DB (excluding sensitive fields)
    const user = await User.findById(req.user.id)
      .select('-password -__v -createdAt -updatedAt -devices -loginAttempts');

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    // 2. Verify device
    if (!user.devices.includes(req.headers['device-id'])) {
      return next(new AppError('Unauthorized device', 401));
    }

    // 3. Return user data
    res.status(200).json({
      status: 'success',
      data: { user }
    });

  } catch (err) {
    next(err);
  }
};