import emailService from './services/emailService.js';
import otpUtils from './utils/otpUtils.js';

// Test function
const testEmailService = async () => {
  console.log('🧪 Testing QuickFix Email Service...\n');
  
  // 1. Test email configuration
  console.log('1. Testing email configuration...');
  const configValid = await emailService.verifyConfiguration();
  if (!configValid) {
    console.log('❌ Email configuration test failed');
    return;
  }
  console.log('✅ Email configuration test passed\n');
  
  // 2. Test OTP generation
  console.log('2. Testing OTP generation...');
  const testEmail = process.env.EMAIL_USER; // Send to yourself
  const testUsername = 'Test User';
  const otp = otpUtils.generateAndStoreOTP(testEmail);
  console.log(`✅ Generated OTP: ${otp} for ${testEmail}\n`);
  
  // 3. Test registration OTP email
  console.log('3. Testing registration OTP email...');
  const otpSent = await emailService.sendRegistrationOTP(testEmail, testUsername, otp);
  if (otpSent) {
    console.log('✅ Registration OTP email sent successfully\n');
  } else {
    console.log('❌ Failed to send registration OTP email\n');
  }
  
  // 4. Test OTP verification
  console.log('4. Testing OTP verification...');
  
  // Test correct OTP
  const correctResult = otpUtils.verifyOTP(testEmail, otp);
  console.log('Correct OTP verification:', correctResult);
  
  // Test incorrect OTP
  const incorrectResult = otpUtils.verifyOTP(testEmail, '999999');
  console.log('Incorrect OTP verification:', incorrectResult);
  
  // Generate new OTP for further testing
  const newOtp = otpUtils.generateAndStoreOTP(testEmail);
  console.log(`\n✅ New OTP generated: ${newOtp}\n`);
  
  // 5. Test login notification email
  console.log('5. Testing login notification email...');
  const deviceInfo = {
    deviceType: 'iPhone',
    platform: 'iOS 15.2',
    lastActive: new Date()
  };
  
  const loginNotified = await emailService.sendLoginNotification(testEmail, testUsername, deviceInfo);
  if (loginNotified) {
    console.log('✅ Login notification email sent successfully\n');
  } else {
    console.log('❌ Failed to send login notification email\n');
  }
  
  // 6. Test verification success email
  console.log('6. Testing verification success email...');
  const successSent = await emailService.sendVerificationSuccess(testEmail, testUsername);
  if (successSent) {
    console.log('✅ Verification success email sent successfully\n');
  } else {
    console.log('❌ Failed to send verification success email\n');
  }
  
  console.log('🎉 All email tests completed!');
  console.log('\n📋 Next steps:');
  console.log('1. Check your email inbox for the test messages');
  console.log('2. Verify the OTP functionality works correctly');
  console.log('3. Integrate these services into your authentication flow');
};

// Run the test
testEmailService().catch(console.error);