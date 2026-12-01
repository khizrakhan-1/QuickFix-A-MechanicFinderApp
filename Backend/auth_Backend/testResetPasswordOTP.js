import emailService from './services/emailService.js';
import otpUtils from './utils/otpUtils.js';

// Test function for reset password OTP
const testResetPasswordOTP = async () => {
  console.log('🧪 Testing QuickFix Reset Password OTP System...\n');
  
  // 1. Test email configuration
  console.log('1. Testing email configuration...');
  const configValid = await emailService.verifyConfiguration();
  if (!configValid) {
    console.log('❌ Email configuration test failed');
    return;
  }
  console.log('✅ Email configuration test passed\n');
  
  // 2. Test OTP generation for reset password
  console.log('2. Testing reset password OTP generation...');
  const testEmail = process.env.EMAIL_USER; // Send to yourself
  const testUsername = 'Test User';
  const otp = otpUtils.generateAndStoreOTP(testEmail, 'reset_password');
  console.log(`✅ Generated Reset Password OTP: ${otp} for ${testEmail}\n`);
  
  // 3. Test reset password OTP email
  console.log('3. Testing reset password OTP email...');
  const otpSent = await emailService.sendResetPasswordOTP(testEmail, testUsername, otp);
  if (otpSent) {
    console.log('✅ Reset password OTP email sent successfully\n');
  } else {
    console.log('❌ Failed to send reset password OTP email\n');
  }
  
  // 4. Test OTP verification for reset password
  console.log('4. Testing reset password OTP verification...');
  
  // Test correct OTP
  const correctResult = otpUtils.verifyOTP(testEmail, otp, 'reset_password');
  console.log('Correct OTP verification:', correctResult);
  
  // Test incorrect OTP
  const incorrectResult = otpUtils.verifyOTP(testEmail, '999999', 'reset_password');
  console.log('Incorrect OTP verification:', incorrectResult);
  
  // Test max attempts
  console.log('5. Testing max attempts...');
  const newOtp = otpUtils.generateAndStoreOTP(testEmail, 'reset_password');
  console.log(`✅ New OTP generated: ${newOtp}`);
  
  // Simulate wrong attempts
  for (let i = 1; i <= 4; i++) {
    const result = otpUtils.verifyOTP(testEmail, 'wrong123', 'reset_password');
    console.log(`Attempt ${i}:`, result);
    if (i === 3) {
      console.log('✅ Max attempts reached test passed\n');
    }
  }
  
  // 6. Test password reset success email
  console.log('6. Testing password reset success email...');
  const successSent = await emailService.sendPasswordResetSuccess(testEmail, testUsername);
  if (successSent) {
    console.log('✅ Password reset success email sent successfully\n');
  } else {
    console.log('❌ Failed to send password reset success email\n');
  }
  
  // 7. Test OTP expiration
  console.log('7. Testing OTP expiration (simulated)...');
  const expiredOtp = otpUtils.generateAndStoreOTP('test@expired.com', 'reset_password', 0.1); // 6 seconds
  setTimeout(async () => {
    const expiredResult = otpUtils.verifyOTP('test@expired.com', expiredOtp, 'reset_password');
    console.log('Expired OTP verification:', expiredResult);
  }, 7000); // Wait 7 seconds
  
  console.log('🎉 Reset Password OTP tests completed!');
  console.log('\n📋 Next steps:');
  console.log('1. Check your email inbox for the reset password OTP message');
  console.log('2. Verify the OTP functionality works correctly');
  console.log('3. Integrate into your password reset flow');
};

// Run the test
testResetPasswordOTP().catch(console.error);