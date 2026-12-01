import OTP from '../models/OTP.js';
import crypto from 'crypto';
import emailService from './emailService.js'; // Import your EmailService

// Generate and store OTP with expiration
export const generateOTP = async (email, purpose) => {
  try {
    // 1. Generate cryptographically secure 6-digit code
    const code = crypto.randomInt(100000, 999999).toString();
    
    // 2. Set expiration (15 minutes from now)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    
    // 3. Delete any existing OTPs for this email and purpose
    await OTP.deleteMany({ email, purpose });
    
    // 4. Create new OTP record
    const otpRecord = new OTP({
      email,
      code,
      purpose,
      expiresAt,
      verified: false,
      failedAttempts: 0
    });
    
    await otpRecord.save();

    // 5. Log for development
    console.log(`Generated OTP for ${email} (${purpose}): ${code}`);
    
    return code;
  } catch (error) {
    console.error('Error generating OTP:', error);
    throw new Error('Failed to generate OTP');
  }
};

// Add these methods to your OTP service
export const sendLoginNotification = async (email, username, deviceInfo, location = 'Unknown location') => {
  try {
    const result = await emailService.sendLoginNotification(email, username, deviceInfo, location);
    
    if (!result.success) {
      console.error('Failed to send login notification:', result.error);
      return false;
    }
    
    console.log(`Login notification sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending login notification:', error);
    return false;
  }
};

export const sendSuspiciousLoginAlert = async (email, username, deviceInfo, location) => {
  try {
    const result = await emailService.sendSuspiciousLoginAlert(email, username, deviceInfo, location);
    
    if (!result.success) {
      console.error('Failed to send suspicious login alert:', result.error);
      return false;
    }
    
    console.log(`Suspicious login alert sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending suspicious login alert:', error);
    return false;
  }
};
export const sendPasswordChangeNotification = async (email, username, deviceInfo = {}) => {
  try {
    const result = await emailService.sendPasswordChangeNotification(email, username, deviceInfo);
    
    if (!result.success) {
      console.error('Failed to send password change notification:', result.error);
      return false;
    }
    
    console.log(`Password change notification sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending password change notification:', error);
    return false;
  }
};
// Verify OTP
export const verifyOTP = async (email, code, purpose) => {
  try {
    // 1. Find the OTP record
    const otpRecord = await OTP.findOne({ 
      email, 
      purpose,
      expiresAt: { $gt: new Date() }
    });
    
    if (!otpRecord) {
      throw new Error('OTP not found or expired');
    }
    
    // 2. Check if already verified
    if (otpRecord.verified) {
      throw new Error('OTP already used');
    }
    
    // 3. Verify code matches
    if (otpRecord.code !== code) {
      // Increment failed attempts
      otpRecord.failedAttempts = (otpRecord.failedAttempts || 0) + 1;
      await otpRecord.save();
      
      if (otpRecord.failedAttempts >= 3) {
        await OTP.deleteOne({ _id: otpRecord._id });
        throw new Error('Too many failed attempts. OTP invalidated.');
      }
      
      throw new Error('Invalid OTP');
    }
    
    // 4. Mark as verified and save
    otpRecord.verified = true;
    otpRecord.verifiedAt = new Date();
    await otpRecord.save();
    
    return true;
  } catch (error) {
    console.error('OTP verification error:', error);
    throw error;
  }
};

// Send OTP via email using your EmailService
export const sendOTPEmail = async (email, code, purpose = 'verification', username = 'User') => {
  try {
    let result;
    
    switch (purpose) {
      case 'verification':
        result = await emailService.sendRegistrationOTP(email, username, code);
        break;
      case 'passwordReset':
        result = await emailService.sendResetPasswordOTP(email, username, code);
        break;
      case 'twoFactor':
        // You might want to add a 2FA method to your EmailService
        result = await emailService.sendCustomNotification(
          email, 
          username, 
          'Two-Factor Authentication Code',
          `Your QuickFix 2FA code is: ${code}`,
          null,
          null
        );
        break;
      default:
        result = await emailService.sendCustomNotification(
          email,
          username,
          'Your QuickFix Verification Code',
          `Your verification code is: ${code}`,
          null,
          null
        );
    }
    
    if (!result.success) {
      throw new Error(result.error || 'Failed to send OTP email');
    }
    
    console.log(`OTP email sent to ${email} for ${purpose}`);
    return true;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error('Failed to send OTP email');
  }
};
export const sendApplicationStatusNotification = async (mechanicEmail, status, reviewNotes = '') => {
  // Implement your email notification logic here
  console.log(`Sending ${status} notification to ${mechanicEmail}`);
  
  // You can integrate with your email service (Nodemailer, SendGrid, etc.)
  try {
    // Example using a hypothetical email service
    await sendEmail({
      to: mechanicEmail,
      subject: `Your Mechanic Application has been ${status}`,
      html: `
        <h2>Application ${status.charAt(0).toUpperCase() + status.slice(1)}</h2>
        <p>Your mechanic application has been ${status}.</p>
        ${reviewNotes ? `<p><strong>Review Notes:</strong> ${reviewNotes}</p>` : ''}
        <p>Thank you for applying to our platform.</p>
      `
    });
  } catch (error) {
    console.error('Failed to send notification email:', error);
  }
};
// Send password reset email
export const sendPasswordResetEmail = async (email, code, username = 'User') => {
  return sendOTPEmail(email, code, 'passwordReset', username);
};

// Send verification email
export const sendVerificationEmail = async (email, code, username = 'User') => {
  return sendOTPEmail(email, code, 'verification', username);
};

// Send password reset success notification
export const sendPasswordResetSuccess = async (email, username, deviceInfo = {}) => {
  try {
    // Change this to call the correct method name
    const result = await emailService.sendPasswordResetSuccess(email, username, deviceInfo);
    
    if (!result.success) {
      console.error('Failed to send password reset success email:', result.error);
      return false;
    }
    
    console.log(`Password reset success email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending password reset success email:', error);
    return false;
  }
};

// Send mechanic status update
export const sendMechanicStatusUpdate = async (email, username, status, message = '') => {
  try {
    const result = await emailService.sendMechanicStatusUpdate(email, username, status, message);
    
    if (!result.success) {
      console.error('Failed to send mechanic status email:', result.error);
      return false;
    }
    
    console.log(`Mechanic status email sent to ${email} (status: ${status})`);
    return true;
  } catch (error) {
    console.error('Error sending mechanic status email:', error);
    return false;
  }
};

// Clean up expired OTPs
export const cleanupExpiredOTPs = async () => {
  try {
    const result = await OTP.deleteMany({
      expiresAt: { $lt: new Date() }
    });
    
    console.log(`Cleaned up ${result.deletedCount} expired OTPs`);
    return result.deletedCount;
  } catch (error) {
    console.error('Error cleaning up expired OTPs:', error);
    throw new Error('Failed to clean up OTPs');
  }
};

// Get OTP status
export const getOTPStatus = async (email, purpose) => {
  try {
    const otpRecord = await OTP.findOne({ email, purpose });
    
    if (!otpRecord) {
      return { exists: false };
    }
    
    return {
      exists: true,
      expiresAt: otpRecord.expiresAt,
      verified: otpRecord.verified,
      failedAttempts: otpRecord.failedAttempts || 0,
      isExpired: otpRecord.expiresAt < new Date()
    };
  } catch (error) {
    console.error('Error getting OTP status:', error);
    throw new Error('Failed to get OTP status');
  }
};

// Resend OTP (extends expiration)
export const resendOTP = async (email, purpose, username = 'User') => {
  try {
    // Delete existing OTP first
    await OTP.deleteMany({ email, purpose });
    
    // Generate new OTP
    const newCode = await generateOTP(email, purpose);
    
    // Send email
    await sendOTPEmail(email, newCode, purpose, username);
    
    return newCode;
  } catch (error) {
    console.error('Error resending OTP:', error);
    throw new Error('Failed to resend OTP');
  }
};

// Validate OTP without marking as verified (for pre-check)
export const validateOTP = async (email, code, purpose) => {
  try {
    const otpRecord = await OTP.findOne({ 
      email, 
      purpose,
      expiresAt: { $gt: new Date() }
    });
    
    if (!otpRecord) {
      return { valid: false, reason: 'OTP not found or expired' };
    }
    
    if (otpRecord.verified) {
      return { valid: false, reason: 'OTP already used' };
    }
    
    if (otpRecord.code !== code) {
      return { valid: false, reason: 'Invalid OTP' };
    }
    
    return { valid: true };
  } catch (error) {
    console.error('Error validating OTP:', error);
    return { valid: false, reason: 'Validation error' };
  }
};

// Initialize email service configuration
export const initializeEmailService = async () => {
  try {
    const isConfigured = await emailService.verifyConfiguration();
    if (!isConfigured) {
      console.warn('Email service configuration failed. OTP emails will not be sent.');
    }
    return isConfigured;
  } catch (error) {
    console.error('Error initializing email service:', error);
    return false;
  }
};
export const sendProfileUpdateNotification = async (email, username, updateDetails, deviceInfo = {}) => {
  try {
    console.log('Attempting to send profile update notification to:', email);
    console.log('Update details:', updateDetails);
    
    const result = await emailService.sendProfileUpdateNotification(email, username, updateDetails, deviceInfo);
    
    if (!result.success) {
      console.error('Failed to send profile update notification:', result.error);
      return false;
    }
    
    console.log('Profile update notification sent successfully to:', email);
    return true;
  } catch (error) {
    console.error('Error in sendProfileUpdateNotification:', error);
    return false;
  }
};

export default {
  generateOTP,
  verifyOTP,
  sendOTPEmail,
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendPasswordResetSuccess,
  sendMechanicStatusUpdate,
  sendLoginNotification,          
  sendSuspiciousLoginAlert,
  cleanupExpiredOTPs,
  sendProfileUpdateNotification,
  sendPasswordChangeNotification,
  getOTPStatus,
  resendOTP,
  validateOTP,
  initializeEmailService,
  sendApplicationStatusNotification 
};
