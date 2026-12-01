import emailService from './services/emailService.js';
import otpUtils from './utils/otpUtils.js';

// Test function for sending emails to any user
const testSendToAnyUser = async () => {
  console.log('🧪 Testing Email Sending to Any User...\n');
  
  // 1. Test email configuration
  console.log('1. Testing email configuration...');
  const configValid = await emailService.verifyConfiguration();
  if (!configValid) {
    console.log('❌ Email configuration test failed');
    return;
  }
  console.log('✅ Email configuration test passed\n');
  
  // Test emails (replace with actual emails you want to test with)
  const testEmails = [
    process.env.EMAIL_USER, // Your own email
    'testuser1@example.com',
    'testuser2@example.com'
  ].filter(email => email && email !== 'testuser1@example.com'); // Remove test emails if they're not real
  
  if (testEmails.length === 0) {
    console.log('❌ No valid test emails found. Please set EMAIL_USER in .env file');
    return;
  }
  
  console.log('Testing with emails:', testEmails);
  
  // 2. Test sending to multiple users
  console.log('\n2. Testing sending to multiple users...');
  for (const email of testEmails) {
    console.log(`\nSending test email to: ${email}`);
    
    const result = await emailService.sendCustomNotification(
      email,
      'Test User',
      'Test Notification from QuickFix',
      'This is a test email sent to demonstrate that QuickFix can send emails to any user account. This feature can be used for notifications, alerts, and communications with your users.',
      'https://yourapp.com',
      'Visit QuickFix'
    );
    
    if (result.success) {
      console.log('✅ Email sent successfully');
    } else {
      console.log('❌ Failed to send email:', result.error);
    }
  }
  
  // 3. Test admin alerts (only if ADMIN_EMAILS is set)
  console.log('\n3. Testing admin alerts...');
  try {
    const adminResults = await emailService.sendAdminAlert(
      'System Test Notification',
      'This is a test admin alert to verify that the system can send notifications to multiple administrators. All systems are functioning normally.',
      'normal'
    );
    
    console.log('Admin alerts sent to:', adminResults.map(r => r.email));
  } catch (error) {
    console.log('ℹ️ Admin alerts test skipped (ADMIN_EMAILS not set or error):', error.message);
  }
  
  // 4. Test mechanic status updates
  console.log('\n4. Testing mechanic status updates...');
  const mechanicResult = await emailService.sendMechanicStatusUpdate(
    testEmails[0],
    'John Mechanic',
    'approved',
    'Congratulations! Your mechanic application has been approved. You can now start accepting service requests from customers.'
  );
  
  if (mechanicResult.success) {
    console.log('✅ Mechanic status email sent successfully');
  } else {
    console.log('❌ Failed to send mechanic status email:', mechanicResult.error);
  }
  
  // 5. Test OTP to different users
  console.log('\n5. Testing OTP to different users...');
  for (const email of testEmails.slice(0, 2)) {
    const otp = otpUtils.generateAndStoreOTP(email, 'registration');
    const otpResult = await emailService.sendRegistrationOTP(email, 'Test User', otp);
    
    if (otpResult.success) {
      console.log(`✅ Registration OTP sent to: ${email}`);
    } else {
      console.log(`❌ Failed to send OTP to: ${email}`, otpResult.error);
    }
  }
  
  // 6. Test reset password functionality
  console.log('\n6. Testing reset password functionality...');
  
  // Test reset password OTP
  const resetOtp = otpUtils.generateAndStoreOTP(testEmails[0], 'reset_password');
  const resetOtpResult = await emailService.sendResetPasswordOTP(testEmails[0], 'Test User', resetOtp);
  
  if (resetOtpResult.success) {
    console.log('✅ Reset password OTP sent successfully');
  } else {
    console.log('❌ Failed to send reset password OTP:', resetOtpResult.error);
  }
  
  // Test password reset success email
  const resetSuccessResult = await emailService.sendPasswordResetSuccess(testEmails[0], 'Test User');
  
  if (resetSuccessResult.success) {
    console.log('✅ Password reset success email sent successfully');
  } else {
    console.log('❌ Failed to send password reset success email:', resetSuccessResult.error);
  }
  
  // 7. Test OTP verification
  console.log('\n7. Testing OTP verification...');
  
  // Generate a new OTP for verification test
  const verifyOtp = otpUtils.generateAndStoreOTP(testEmails[0], 'verification');
  console.log('Generated OTP for verification:', verifyOtp);
  
  // Test correct OTP
  const correctResult = otpUtils.verifyOTP(testEmails[0], verifyOtp, 'verification');
  console.log('Correct OTP verification:', correctResult);
  
  // Test incorrect OTP
  const incorrectResult = otpUtils.verifyOTP(testEmails[0], '999999', 'verification');
  console.log('Incorrect OTP verification:', incorrectResult);
  
  console.log('\n🎉 All email sending tests completed!');
  console.log('\n📋 Check your email accounts for the test messages');
  console.log('\n💡 Tips:');
  console.log('- Check spam folder if emails are not in inbox');
  console.log('- Verify EMAIL_USER and EMAIL_PASSWORD in .env file');
  console.log('- Ensure Gmail app password is correctly set up');
};

// Run the test
testSendToAnyUser().catch(console.error);