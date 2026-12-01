// generate-test-token.js
import jwt from 'jsonwebtoken';

// Generate a test JWT token that looks like a Google token
const testPayload = {
  iss: 'https://accounts.google.com',
  sub: 'test_google_id_123',
  aud: process.env.GOOGLE_CLIENT_ID || 'test_client_id',
  email: 'test.google@example.com',
  email_verified: true,
  name: 'Test Google User',
  picture: 'https://example.com/avatar.jpg',
  given_name: 'Test',
  family_name: 'User',
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 3600 // 1 hour
};

const testToken = jwt.sign(testPayload, 'test_secret');
console.log('Test Google Token:', testToken);