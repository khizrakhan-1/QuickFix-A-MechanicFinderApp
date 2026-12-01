// routes/testRoutes.js
import express from 'express';
import { sendVerificationEmail, sendPasswordResetEmail, sendBookingConfirmationEmail } from '../services/emailService.js';

const router = express.Router();

// Test email endpoint
router.post('/test-email', async (req, res) => {
  try {
    const { email, testType = 'verification' } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    let result;
    
    switch(testType) {
      case 'verification':
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        result = await sendVerificationEmail(email, otp);
        break;
        
      case 'password':
        const resetToken = 'test-reset-token-' + Date.now();
        result = await sendPasswordResetEmail(email, resetToken);
        break;
        
      case 'booking':
        const bookingDetails = {
          bookingId: 'TEST-123',
          serviceType: 'Oil Change',
          date: new Date(),
          time: '10:00 AM',
          location: '123 Test Street, Test City'
        };
        result = await sendBookingConfirmationEmail(email, bookingDetails);
        break;
        
      default:
        return res.status(400).json({ error: 'Invalid test type' });
    }

    res.json({ 
      success: true, 
      message: `Test ${testType} email sent successfully`,
      details: result ? { messageId: result.messageId } : null
    });
    
  } catch (error) {
    console.error('Email test error:', error);
    res.status(500).json({ 
      error: 'Failed to send test email',
      details: error.message 
    });
  }
});

export default router;