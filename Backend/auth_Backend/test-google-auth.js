import { google } from 'googleapis';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'http://localhost:5000' // Redirect URI
);

// This is just for testing - in production, tokens come from the frontend
async function testGoogleAuth() {
  try {
    // For testing purposes, you might need to create a test user
    // or use a service account to generate a valid token
    
    console.log('Google Client ID:', process.env.GOOGLE_CLIENT_ID);
    console.log('Test endpoint is available');
  } catch (error) {
    console.error('Test error:', error.message);
  }
}

testGoogleAuth();