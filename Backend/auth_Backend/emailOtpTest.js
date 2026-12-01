import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { 
  generateOTP, 
  verifyOTP, 
  sendOTPEmail, 
  sendPasswordResetEmail, 
  sendVerificationEmail, 
  send2FAEmail, 
  sendPasswordResetSuccess, 
  sendMechanicStatusUpdate, 
  cleanupExpiredOTPs, 
  getOTPStatus, 
  resendOTP, 
  validateOTP, 
  initializeEmailService 
} from './services/otpService.js';
import emailService from './services/emailService.js';

// Load environment variables
dotenv.config();

async function testEmailOTPServices() {
  console.log('=== Testing Email & OTP Services ===\n');
  
  // Test MongoDB connection
  console.log('1. Testing MongoDB connection...');
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.log('❌ MongoDB connection failed:', error.message);
    return;
  }

  // Test email service configuration
  console.log('\n2. Testing email service configuration...');
  try {
    const emailConfigured = await initializeEmailService();
    console.log('✅ Email service configured:', emailConfigured);
  } catch (error) {
    console.log('❌ Email service configuration failed:', error.message);
  }

  // Test data
  const testEmail = process.env.TEST_EMAIL || 'test@example.com';
  const testUsername = 'Test User';
  
  // Test 1: Generate OTP
  console.log('\n3. Testing OTP Generation...');
  try {
    const otpCode = await generateOTP(testEmail, 'verification');
    console.log('✅ OTP generated successfully:', otpCode);
  } catch (error) {
    console.log('❌ OTP generation failed:', error.message);
  }

  // Test 2: Get OTP Status
  console.log('\n4. Testing OTP Status Check...');
  try {
    const status = await getOTPStatus(testEmail, 'verification');
    console.log('✅ OTP status retrieved:', status);
  } catch (error) {
    console.log('❌ OTP status check failed:', error.message);
  }

  // Test 3: Validate OTP (pre-check)
  console.log('\n5. Testing OTP Validation...');
  try {
    // This will fail because we don't have the actual code
    const validation = await validateOTP(testEmail, '000000', 'verification');
    console.log('✅ OTP validation completed:', validation);
  } catch (error) {
    console.log('❌ OTP validation failed:', error.message);
  }

  // Test 4: Send Verification Email
  console.log('\n6. Testing Verification Email...');
  try {
    const otpCode = await generateOTP(testEmail, 'verification');
    const emailSent = await sendVerificationEmail(testEmail, otpCode, testUsername);
    console.log('✅ Verification email sent:', emailSent);
  } catch (error) {
    console.log('❌ Verification email failed:', error.message);
  }

  // Test 5: Send Password Reset Email
  console.log('\n7. Testing Password Reset Email...');
  try {
    const otpCode = await generateOTP(testEmail, 'passwordReset');
    const emailSent = await sendPasswordResetEmail(testEmail, otpCode, testUsername);
    console.log('✅ Password reset email sent:', emailSent);
  } catch (error) {
    console.log('❌ Password reset email failed:', error.message);
  }

  // Test 6: Send 2FA Email
  console.log('\n8. Testing 2FA Email...');
  try {
    const otpCode = await generateOTP(testEmail, 'twoFactor');
    const emailSent = await send2FAEmail(testEmail, otpCode, testUsername);
    console.log('✅ 2FA email sent:', emailSent);
  } catch (error) {
    console.log('❌ 2FA email failed:', error.message);
  }

  // Test 7: Send Password Reset Success Notification
  console.log('\n9. Testing Password Reset Success Notification...');
  try {
    const emailSent = await sendPasswordResetSuccess(testEmail, testUsername);
    console.log('✅ Password reset success email sent:', emailSent);
  } catch (error) {
    console.log('❌ Password reset success email failed:', error.message);
  }

  // Test 8: Send Mechanic Status Update
  console.log('\n10. Testing Mechanic Status Update...');
  try {
    const emailSent = await sendMechanicStatusUpdate(
      testEmail, 
      testUsername, 
      'approved', 
      'Your application has been approved! Welcome to the QuickFix team.'
    );
    console.log('✅ Mechanic status email sent:', emailSent);
  } catch (error) {
    console.log('❌ Mechanic status email failed:', error.message);
  }

  // Test 9: Test OTP Resend Functionality
  console.log('\n11. Testing OTP Resend...');
  try {
    const newCode = await resendOTP(testEmail, 'verification', testUsername);
    console.log('✅ OTP resent successfully:', newCode);
  } catch (error) {
    console.log('❌ OTP resend failed:', error.message);
  }

  // Test 10: Clean up expired OTPs
  console.log('\n12. Testing OTP Cleanup...');
  try {
    const cleanedCount = await cleanupExpiredOTPs();
    console.log('✅ Expired OTPs cleaned up:', cleanedCount);
  } catch (error) {
    console.log('❌ OTP cleanup failed:', error.message);
  }

  // Test 11: Test custom notification
  console.log('\n13. Testing Custom Notification...');
  try {
    const result = await emailService.sendCustomNotification(
      testEmail,
      testUsername,
      'Test Notification',
      'This is a test notification from QuickFix.',
      'https://yourapp.com/dashboard',
      'Go to Dashboard'
    );
    console.log('✅ Custom notification sent:', result.success);
  } catch (error) {
    console.log('❌ Custom notification failed:', error.message);
  }

  // Test 12: Test admin alert
  console.log('\n14. Testing Admin Alert...');
  try {
    const results = await emailService.sendAdminAlert(
      'System Test',
      'This is a test alert from the automated testing system.',
      'normal'
    );
    console.log('✅ Admin alerts sent:', results.length);
  } catch (error) {
    console.log('❌ Admin alert failed:', error.message);
  }

  // Close connection
  await mongoose.connection.close();
  console.log('\n=== All Tests Completed ===');
}

// Handle uncaught errors
process.on('unhandledRejection', (error) => {
  console.log('Unhandled rejection:', error.message);
  process.exit(1);
});

// Run the tests
testEmailOTPServices().catch(console.error);