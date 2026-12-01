// utils/appError.js
class AppError extends Error {
  constructor(message, statusCode, details = null) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.details = details; // Additional error details
    this.timestamp = new Date().toISOString();

    // Capture stack trace (excluding constructor call from trace)
    Error.captureStackTrace(this, this.constructor);
  }

  // Static method for JWT-specific errors
  static jwtError(message = 'Invalid token. Please log in again.', details = null) {
    return new AppError(message, 401, details);
  }

  // Static method for expired token errors
  static tokenExpiredError(details = null) {
    return new AppError('Your token has expired. Please log in again.', 401, details);
  }

  // Static method for user authorization errors
  static authorizationError(message = 'You are not authorized to perform this action', details = null) {
    return new AppError(message, 403, details);
  }

  // Static method for validation errors
  static validationError(message = 'Validation failed', details = null) {
    return new AppError(message, 422, details);
  }

  // Static method for not found errors
  static notFoundError(resource = 'Resource', details = null) {
    return new AppError(`${resource} not found`, 404, details);
  }

  // Static method for duplicate entry errors
  static duplicateError(field = 'Field', details = null) {
    return new AppError(`${field} already exists`, 409, details);
  }

  // Static method for rate limiting errors
  static rateLimitError(message = 'Too many requests, please try again later', details = null) {
    return new AppError(message, 429, details);
  }

  // Static method for internal server errors
  static internalError(message = 'Internal server error', details = null) {
    return new AppError(message, 500, details);
  }

  // Static method for bad request errors
  static badRequestError(message = 'Bad request', details = null) {
    return new AppError(message, 400, details);
  }

  // Method to convert error to JSON response format
  toJSON() {
    return {
      status: this.status,
      statusCode: this.statusCode,
      message: this.message,
      ...(this.details && { details: this.details }),
      ...(process.env.NODE_ENV === 'development' && { stack: this.stack }),
      timestamp: this.timestamp
    };
  }
}

export default AppError;