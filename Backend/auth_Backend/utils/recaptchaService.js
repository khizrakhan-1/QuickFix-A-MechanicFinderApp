// utils/recaptchaService.js
import axios from 'axios';
import AppError from './AppError.js';

/**
 * Verify reCAPTCHA token with Google's API
 * @param {string} token - reCAPTCHA token from client
 * @param {string} expectedAction - Expected action name for context-based verification
 * @returns {Promise<Object>} Verification result
 */
export const verifyRecaptchaToken = async (token, expectedAction = null) => {
  try {
    if (!token) {
      throw new AppError('reCAPTCHA token is required', 400);
    }

    if (!process.env.RECAPTCHA_SECRET_KEY) {
      console.warn('RECAPTCHA_SECRET_KEY not set, skipping reCAPTCHA verification');
      return { success: true, score: 1.0, action: expectedAction || 'default' };
    }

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

    // FIXED: Use valid JavaScript variable names (no hyphens)
    const { 
      success, 
      score, 
      action, 
      challenge_ts, 
      hostname, 
      'error-codes': errorCodes // Use quoted property name for hyphenated keys
    } = response.data;

    // Validate action if expected action is provided
    if (expectedAction && action !== expectedAction) {
      console.warn(`reCAPTCHA action mismatch: expected ${expectedAction}, got ${action}`);
    }

    return {
      success: Boolean(success),
      score: score || 0,
      action: action || '',
      timestamp: challenge_ts,
      hostname: hostname,
      errorCodes: errorCodes || []
    };

  } catch (error) {
    console.error('reCAPTCHA verification error:', error.message);
    
    if (error.code === 'ECONNABORTED') {
      throw new AppError('reCAPTCHA verification timeout', 408);
    }
    
    if (error.response) {
      // Google API error
      throw new AppError('reCAPTCHA service unavailable', 503);
    }
    
    throw new AppError('reCAPTCHA verification failed', 400);
  }
};

/**
 * Validate reCAPTCHA score against threshold
 * @param {Object} recaptchaResult - Result from verifyRecaptchaToken
 * @param {number} minScore - Minimum acceptable score (0.0 - 1.0)
 * @returns {boolean} Whether the score meets the threshold
 */
export const validateRecaptchaScore = (recaptchaResult, minScore = 0.5) => {
  if (!recaptchaResult.success) {
    return false;
  }

  return recaptchaResult.score >= minScore;
};

/**
 * Check if reCAPTCHA should be bypassed (for testing/development)
 * @returns {boolean} Whether to bypass reCAPTCHA
 */
export const shouldBypassRecaptcha = () => {
  return process.env.NODE_ENV === 'test' || 
         process.env.DISABLE_RECAPTCHA === 'true' ||
         !process.env.RECAPTCHA_SECRET_KEY;
};

export default {
  verifyRecaptchaToken,
  validateRecaptchaScore,
  shouldBypassRecaptcha
};