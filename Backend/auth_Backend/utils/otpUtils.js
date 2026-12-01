import crypto from 'crypto';

class OTPUtils {
  constructor() {
    this.otpStore = new Map(); // In production, use Redis or database
  }

  // Generate and store OTP with different purposes
  generateAndStoreOTP(email, purpose = 'registration', expiresInMinutes = 10) {
    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;
    
    this.otpStore.set(`${email}:${purpose}`, {
      otp,
      expiresAt,
      attempts: 0,
      purpose,
      createdAt: Date.now()
    });
    
    // Auto-remove expired OTPs after 1 hour
    setTimeout(() => {
      this.otpStore.delete(`${email}:${purpose}`);
    }, expiresInMinutes * 60 * 1000 + 3600000);
    
    return otp;
  }

  // Verify OTP with different purposes
  verifyOTP(email, userOTP, purpose = 'registration', maxAttempts = 3) {
    const key = `${email}:${purpose}`;
    const otpData = this.otpStore.get(key);
    
    if (!otpData) {
      return { 
        success: false, 
        message: 'OTP not found or expired. Please request a new one.',
        code: 'OTP_NOT_FOUND'
      };
    }
    
    if (otpData.attempts >= maxAttempts) {
      this.otpStore.delete(key);
      return { 
        success: false, 
        message: 'Too many attempts. Please request a new OTP.',
        code: 'MAX_ATTEMPTS_EXCEEDED'
      };
    }
    
    if (Date.now() > otpData.expiresAt) {
      this.otpStore.delete(key);
      return { 
        success: false, 
        message: 'OTP has expired. Please request a new one.',
        code: 'OTP_EXPIRED'
      };
    }
    
    if (otpData.otp !== userOTP) {
      otpData.attempts += 1;
      this.otpStore.set(key, otpData);
      return { 
        success: false, 
        message: 'Invalid OTP code.', 
        attemptsLeft: maxAttempts - otpData.attempts,
        code: 'INVALID_OTP'
      };
    }
    
    // OTP is valid
    this.otpStore.delete(key);
    return { 
      success: true, 
      message: 'OTP verified successfully.',
      code: 'OTP_VERIFIED'
    };
  }

  // Check if OTP exists
  hasOTP(email, purpose = 'registration') {
    const key = `${email}:${purpose}`;
    const otpData = this.otpStore.get(key);
    return otpData && Date.now() <= otpData.expiresAt;
  }

  // Get OTP info
  getOTPInfo(email, purpose = 'registration') {
    const key = `${email}:${purpose}`;
    const otpData = this.otpStore.get(key);
    
    if (!otpData) return null;
    
    return {
      exists: true,
      expiresAt: otpData.expiresAt,
      attempts: otpData.attempts,
      createdAt: otpData.createdAt,
      timeLeft: Math.max(0, Math.floor((otpData.expiresAt - Date.now()) / 1000))
    };
  }

  // Remove OTP
  removeOTP(email, purpose = 'registration') {
    const key = `${email}:${purpose}`;
    this.otpStore.delete(key);
  }

  // Clean up expired OTPs
  cleanupExpiredOTPs() {
    const now = Date.now();
    for (const [key, otpData] of this.otpStore.entries()) {
      if (now > otpData.expiresAt) {
        this.otpStore.delete(key);
      }
    }
  }

  // Get OTP count (for monitoring)
  getOTPCount() {
    return this.otpStore.size;
  }
}

// Create a singleton instance
const otpUtils = new OTPUtils();

// Clean up expired OTPs every 5 minutes
setInterval(() => {
  otpUtils.cleanupExpiredOTPs();
}, 5 * 60 * 1000);

export default otpUtils;