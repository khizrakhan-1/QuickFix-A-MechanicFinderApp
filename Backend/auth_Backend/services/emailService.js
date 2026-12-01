import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  // Generate a 6-digit OTP
  generateOTP() {
    return crypto.randomInt(100000, 999999).toString();
  }

  // Generic email sending method
  async sendEmail(to, subject, html, fromName = "QuickFix") {
    const mailOptions = {
      from: {
        name: fromName,
        address: process.env.EMAIL_USER
      },
      to: to,
      subject: subject,
      html: html,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully to:', to);
      console.log('Message ID:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email to:', to, error);
      return { success: false, error: error.message };
    }
  }

  // Send OTP email for registration
  async sendRegistrationOTP(email, username, otp) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #003366;">Welcome to QuickFix!</h2>
        <p>Hello ${username},</p>
        <p>Thank you for registering with QuickFix. Please use the following OTP to verify your email address:</p>
        
        <div style="background-color: #f5f5f5; padding: 15px; text-align: center; margin: 20px 0;">
          <h1 style="color: #003366; margin: 0; letter-spacing: 5px;">${otp}</h1>
        </div>
        
        <p>This OTP will expire in 10 minutes for security reasons.</p>
        
        <p>If you didn't create an account with QuickFix, please ignore this email.</p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">
          This is an automated message, please do not reply to this email.
        </p>
      </div>
    `;

    return this.sendEmail(email, "Verify Your QuickFix Account", html, "QuickFix Authentication");
  }

  // Add this method to your EmailService class
async sendPasswordChangeNotification(email, username, deviceInfo = {}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Password Changed Successfully
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Password Update Confirmation</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Your QuickFix account password was successfully changed. If you did not make this change, 
          please contact our support team immediately.
        </p>
        
        <!-- Change Details -->
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Change Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Device:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.deviceType || 'Unknown device'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Platform:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.platform || 'Unknown platform'}</td>
            </tr>
          </table>
        </div>
        
        <!-- Security Recommendations -->
        <div style="background-color: #fff3f3; padding: 15px; border-left: 4px solid #ff5252; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;"> Security Tips</h3>
          <ul style="color: #666; padding-left: 20px;">
            <li>Use a strong, unique password that you don't use elsewhere</li>
            <li>Enable two-factor authentication for extra security</li>
            <li>Never share your password with anyone</li>
            <li>Regularly review your account activity</li>
          </ul>
        </div>
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/security" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Review Security Settings
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #ff5252; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Contact Support
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated security message from QuickFix. Please do not reply to this email.<br>
          If you have questions, contact our support team at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " Your QuickFix Password Has Been Changed", 
    html, 
    "QuickFix Security"
  );
}

async sendLoginNotification(email, username, deviceInfo, loginLocation = 'Unknown location') {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header with QuickFix branding -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           QuickFix Security Alert
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">New Login Detected</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          We noticed a new login to your QuickFix account. If this was you, no action is needed. 
          If you don't recognize this activity, please secure your account immediately.
        </p>
        
        <!-- Login Details Box -->
        <div style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Login Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Device:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.deviceType || 'Unknown device'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Platform:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.platform || 'Unknown platform'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Location:</strong></td>
              <td style="padding: 8px 0; color: #333;">${loginLocation}</td>
            </tr>
          </table>
        </div>
        
        <!-- Security Tips -->
        <div style="background-color: #fff3f3; padding: 15px; border-left: 4px solid #ff5252; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;"> Security Recommendations</h3>
          <ul style="color: #666; padding-left: 20px;">
            <li>Use a strong, unique password</li>
            <li>Enable two-factor authentication</li>
            <li>Review your account activity regularly</li>
            <li>Log out from unused devices</li>
          </ul>
        </div>
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/security" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Review Security Settings
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #ff5252; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Report Suspicious Activity
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated security message from QuickFix. Please do not reply to this email.<br>
          If you have questions, contact our support team at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " New Login to Your QuickFix Account", 
    html, 
    "QuickFix Security"
  );
}

async sendSuspiciousLoginAlert(email, username, deviceInfo, location) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #fff5f5; padding: 20px;">
      <!-- Urgent Header -->
      <div style="background-color: #ff5252; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           URGENT: Suspicious Login Attempt
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #d32f2f; margin-top: 0;">Suspicious Activity Detected</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          We detected a login attempt that appears suspicious. If this wasn't you, 
          please secure your account immediately.
        </p>
        
        <!-- Suspicious Activity Details -->
        <div style="background-color: #fff5f5; padding: 15px; border: 2px solid #ff5252; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;">Suspicious Login Attempt:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Device:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.deviceType || 'Unknown device'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Location:</strong></td>
              <td style="padding: 8px 0; color: #d32f2f; font-weight: bold;">${location}</td>
            </tr>
          </table>
        </div>
        
        <!-- Immediate Actions -->
        <div style="background-color: #fff3f3; padding: 15px; border-left: 4px solid #d32f2f; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;"> Immediate Actions Required</h3>
          <ol style="color: #666; padding-left: 20px;">
            <li>Change your password immediately</li>
            <li>Enable two-factor authentication</li>
            <li>Review recent account activity</li>
            <li>Contact support if you need assistance</li>
          </ol>
        </div>
        
        <!-- Emergency Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/change-password" 
             style="background-color: #d32f2f; color: white; padding: 12px 25px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Change Password Now
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support/emergency" 
             style="background-color: #003366; color: white; padding: 12px 25px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Emergency Support
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an urgent security alert from QuickFix. Your account security is our top priority.
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " URGENT: Suspicious Login Attempt on Your QuickFix Account", 
    html, 
    "QuickFix Security Alert"
  );
}

  // Send Reset Password OTP email
  async sendResetPasswordOTP(email, username, otp) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #003366;">Password Reset Request</h2>
        <p>Hello ${username},</p>
        <p>We received a request to reset your QuickFix account password. Please use the following OTP to verify your identity:</p>
        
        <div style="background-color: #fff3e0; padding: 15px; text-align: center; margin: 20px 0; border: 2px solid #FF5722;">
          <h1 style="color: #003366; margin: 0; letter-spacing: 5px;">${otp}</h1>
        </div>
        
        <p>This OTP will expire in 10 minutes for security reasons.</p>
        
        <p style="color: #d32f2f; font-weight: bold;">
           If you didn't request this password reset, please ignore this email and review your account security.
        </p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">
          This is an automated security message from QuickFix.
        </p>
      </div>
    `;

    return this.sendEmail(email, "Reset Your QuickFix Password", html, "QuickFix Password Recovery");
  }

  // Send custom notification to any user
  async sendCustomNotification(email, username, title, message, actionUrl = null, actionText = null) {
    let actionButton = '';
    if (actionUrl && actionText) {
      actionButton = `
        <div style="text-align: center; margin: 25px 0;">
          <a href="${actionUrl}" style="background-color: #003366; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            ${actionText}
          </a>
        </div>
      `;
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #003366;">${title}</h2>
        <p>Hello ${username},</p>
        <p>${message}</p>
        ${actionButton}
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">
          This is an automated notification from QuickFix.
        </p>
      </div>
    `;

    return this.sendEmail(email, title, html, "QuickFix Notifications");
  }

  // Send Password Reset Success email

async sendPasswordResetSuccess(email, username, deviceInfo = {}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Password Reset Completed
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Password Successfully Reset</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Your QuickFix account password was successfully reset. If you did not perform this action, 
          please contact our support team immediately.
        </p>
        
        <!-- Reset Details -->
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Reset Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Device:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.deviceType || 'Unknown device'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Platform:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.platform || 'Unknown platform'}</td>
            </tr>
          </table>
        </div>
        
        <!-- Security Recommendations -->
        <div style="background-color: #fff3f3; padding: 15px; border-left: 4px solid #ff5252; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;"> Security Recommendations</h3>
          <ul style="color: #666; padding-left: 20px;">
            <li>Use a strong, unique password</li>
            <li>Enable two-factor authentication if available</li>
            <li>Review your account activity regularly</li>
            <li>Log out from unused devices</li>
          </ul>
        </div>
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/security" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Review Security Settings
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #ff5252; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Report Suspicious Activity
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated security message from QuickFix. Please do not reply to this email.<br>
          If you have questions, contact our support team at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " Your QuickFix Password Has Been Reset", 
    html, 
    "QuickFix Security"
  );
}

  // Send admin notification (to yourself or other admins)
  async sendAdminAlert(subject, message, priority = 'normal') {
    const adminEmails = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : [process.env.EMAIL_USER];
    
    const priorityColors = {
      high: '#f44336',
      medium: '#fff',
      normal: '#003366'
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${priorityColors[priority] || '#003366'};"> Admin Alert: ${subject}</h2>
        <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
        <p><strong>Priority:</strong> ${priority.toUpperCase()}</p>
        <div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-left: 4px solid ${priorityColors[priority] || '#2196F3'};">
          <p style="margin: 0;">${message}</p>
        </div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">
          This is an automated admin alert from QuickFix system.
        </p>
      </div>
    `;

    // Send to all admin emails
    const results = [];
    for (const email of adminEmails) {
      const result = await this.sendEmail(email.trim(), `[ADMIN] ${subject}`, html, "QuickFix System Alert");
      results.push({ email, result });
    }

    return results;
  }

  async sendBookingConfirmation(email, username, booking) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Booking Confirmed!
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Your Booking is Confirmed</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Thank you for booking with QuickFix! Your service appointment has been confirmed.
        </p>
        
        <!-- Booking Details -->
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Booking Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Service:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.serviceId?.name || 'Auto Service'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Date:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date(booking.date).toLocaleDateString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.time}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Vehicle:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.vehicleType}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Location:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.location}</td>
            </tr>
            ${booking.estimatedCost ? `
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Estimated Cost:</strong></td>
              <td style="padding: 8px 0; color: #333;">Rs. ${booking.estimatedCost}</td>
            </tr>
            ` : ''}
          </table>
        </div>
        
        <!-- Next Steps -->
        <div style="background-color: #f0fff0; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0;">
          <h3 style="color: #2E7D32; margin-top: 0;">What to Expect:</h3>
          <ul style="color: #666; padding-left: 20px;">
            <li>Our mechanic will arrive at the scheduled time</li>
            <li>Please have your vehicle accessible</li>
            <li>Keep your phone available for any updates</li>
            <li>Payment will be collected after service completion</li>
          </ul>
        </div>
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/bookings/${booking._id}" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            View Booking Details
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #6b7280; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Contact Support
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated booking confirmation from QuickFix.<br>
          If you need to reschedule or cancel, please contact us at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " Your QuickFix Booking is Confirmed", 
    html, 
    "QuickFix Booking"
  );
}

async sendBookingUpdate(email, username, booking, oldStatus) {
  const statusMessages = {
    pending: 'is pending confirmation',
    confirmed: 'has been confirmed',
    in_progress: 'is now in progress',
    completed: 'has been completed',
    cancelled: 'has been cancelled'
  };

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Booking Status Updated
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Booking Update</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Your booking status has been updated from <strong>${oldStatus}</strong> to <strong>${booking.status}</strong>.
        </p>
        
        <!-- Status Update -->
        <div style="background-color: #fff3e0; padding: 15px; border-left: 4px solid #FF9800; margin: 20px 0;">
          <h3 style="color: #EF6C00; margin-top: 0;">Status Update:</h3>
          <p style="color: #666; margin: 0;">
            Your booking for <strong>${booking.serviceId?.name || 'Auto Service'}</strong> 
            ${statusMessages[booking.status] || 'has been updated'}.
          </p>
        </div>
        
        <!-- Booking Details -->
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Booking Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Service:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.serviceId?.name || 'Auto Service'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Date:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date(booking.date).toLocaleDateString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.time}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Vehicle:</strong></td>
              <td style="padding: 8px 0; color: #333;">${booking.vehicleType}</td>
            </tr>
          </table>
        </div>
        
        <!-- Next Steps based on status -->
        ${booking.status === 'completed' ? `
        <div style="background-color: #f0fff0; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0;">
          <h3 style="color: #2E7D32; margin-top: 0;">Service Completed</h3>
          <p style="color: #666; margin: 0;">
            Thank you for choosing QuickFix! We hope you were satisfied with our service.
            Please consider leaving a review to help us improve.
          </p>
        </div>
        ` : ''}
        
        ${booking.status === 'cancelled' ? `
        <div style="background-color: #ffebee; padding: 15px; border-left: 4px solid #f44336; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;">Booking Cancelled</h3>
          <p style="color: #666; margin: 0;">
            Your booking has been cancelled. If this was a mistake or you'd like to reschedule, 
            please contact our support team.
          </p>
        </div>
        ` : ''}
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/bookings/${booking._id}" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            View Booking
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #6b7280; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Contact Support
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated booking update from QuickFix.<br>
          For any questions, contact us at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    ` QuickFix Booking Update: ${booking.status.toUpperCase()}`, 
    html, 
    "QuickFix Booking"
  );
}

async sendServiceAcceptanceNotification(email, username, mechanicName, serviceType, serviceDetails) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Service Request Accepted!
        </h1>
      </div>
      
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Your ${serviceType} Has Been Accepted</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Great news! Mechanic <strong>${mechanicName}</strong> has accepted your ${serviceType}.
        </p>
        
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Service Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            ${serviceDetails.map(detail => `
              <tr>
                <td style="padding: 8px 0; color: #666; width: 120px;"><strong>${detail.label}:</strong></td>
                <td style="padding: 8px 0; color: #333;">${detail.value}</td>
              </tr>
            `).join('')}
          </table>
        </div>
        
        <p style="color: #666; line-height: 1.6;">
          The mechanic will contact you shortly to coordinate the service. Please keep your phone available.
        </p>
        
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/dashboard" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            View Dashboard
          </a>
        </div>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    `Your ${serviceType} Has Been Accepted by ${mechanicName}`, 
    html, 
    "QuickFix Service Update"
  );
}

  async sendProfileUpdateNotification(email, username, updateDetails, deviceInfo = {}) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa; padding: 20px;">
      <!-- Header -->
      <div style="background-color: #003366; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">
           Profile Updated Successfully
        </h1>
      </div>
      
      <!-- Content -->
      <div style="background-color: white; padding: 25px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <h2 style="color: #003366; margin-top: 0;">Profile Update Confirmation</h2>
        
        <p style="color: #666; line-height: 1.6;">
          Hello <strong>${username}</strong>,
        </p>
        
        <p style="color: #666; line-height: 1.6;">
          Your QuickFix profile information was successfully updated. If you did not make these changes, 
          please contact our support team immediately.
        </p>
        
        <!-- Update Details -->
        <div style="background-color: #f0f8ff; padding: 15px; border-left: 4px solid #003366; margin: 20px 0;">
          <h3 style="color: #003366; margin-top: 0;">Update Details:</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Time:</strong></td>
              <td style="padding: 8px 0; color: #333;">${new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;"><strong>Device:</strong></td>
              <td style="padding: 8px 0; color: #333;">${deviceInfo.deviceType || 'Unknown device'}</td>
            </tr>
            ${updateDetails.map(detail => `
              <tr>
                <td style="padding: 8px 0; color: #666;"><strong>${detail.field}:</strong></td>
                <td style="padding: 8px 0; color: #333;">${detail.oldValue} → ${detail.newValue}</td>
              </tr>
            `).join('')}
          </table>
        </div>
        
        <!-- Security Recommendations -->
        <div style="background-color: #fff3f3; padding: 15px; border-left: 4px solid #ff5252; margin: 20px 0;">
          <h3 style="color: #d32f2f; margin-top: 0;"> Security Notice</h3>
          <p style="color: #666; line-height: 1.6;">
            If you did not authorize these changes to your profile, please secure your account immediately 
            by changing your password and reviewing your security settings.
          </p>
        </div>
        
        <!-- Action Buttons -->
        <div style="text-align: center; margin: 30px 0 20px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/security" 
             style="background-color: #003366; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Review Security Settings
          </a>
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/support" 
             style="background-color: #ff5252; color: white; padding: 12px 30px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 5px; font-weight: bold;">
            Report Suspicious Activity
          </a>
        </div>
        
        <p style="color: #999; font-size: 12px; text-align: center; border-top: 1px solid #eee; padding-top: 20px; margin-top: 30px;">
          This is an automated security message from QuickFix. Please do not reply to this email.<br>
          If you have questions, contact our support team at support@quickfix.com
        </p>
      </div>
    </div>
  `;

  return this.sendEmail(
    email, 
    " Your QuickFix Profile Has Been Updated", 
    html, 
    "QuickFix Security"
  );
}
  // Send mechanic application status update
  async sendMechanicStatusUpdate(email, username, status, message = '') {
    const statusConfig = {
      approved: {
        color: '#003366',
        title: 'Mechanic Application Approved!',
        icon: '✅'
      },
      rejected: {
        color: '#f44336',
        title: 'Mechanic Application Update',
        icon: '❌'
      },
      pending: {
        color: '#FF9800',
        title: 'Mechanic Application Received',
        icon: '⏳'
      }
    };

    const config = statusConfig[status] || statusConfig.pending;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: ${config.color};">${config.icon} ${config.title}</h2>
        <p>Hello ${username},</p>
        <p>Your mechanic application status has been updated to: <strong>${status.toUpperCase()}</strong></p>
        
        ${message ? `<div style="background-color: #f9f9f9; padding: 15px; margin: 20px 0; border-radius: 5px;">
          <p style="margin: 0;"><strong>Message from QuickFix team:</strong><br>${message}</p>
        </div>` : ''}
        
        <p>You can check your application status in your QuickFix account dashboard.</p>
        
        <div style="text-align: center; margin: 25px 0;">
          <a href="${process.env.APP_URL || 'https://localhost:5000'}/dashboard" style="background-color: ${config.color}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            View Dashboard
          </a>
        </div>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">
          QuickFix Mechanic Team
        </p>
      </div>
    `;

    return this.sendEmail(email, config.title, html, "QuickFix Mechanic Support");
  }

  // Verify transporter configuration
  async verifyConfiguration() {
    try {
      await this.transporter.verify();
      console.log(' Email server is ready to send messages');
      return true;
    } catch (error) {
      console.error(' Email configuration error:', error);
      return false;
    }
  }
}

// Create a singleton instance
const emailService = new EmailService();

export default emailService;