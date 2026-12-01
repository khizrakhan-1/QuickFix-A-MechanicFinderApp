import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const secret = 'dfbd72bc76ca9280cc332d6c1ed86cced74d9aab82726f39e94e8bb072461ca4';
const payload = {
  id: '68b453b4099270cd5149bdde', // any user ID
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
};

export function generateToken() {
  const token = jwt.sign(payload, secret);
  return token;
}

export function generateTokenWithCustomPayload(customPayload) {
  const payloadWithDefaults = {
    ...payload,
    ...customPayload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
  };
  
  const token = jwt.sign(payloadWithDefaults, secret);
  return token;
}

export function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, secret);
    return { valid: true, decoded };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

// If run directly, generate and display a token
if (import.meta.url === `file://${process.argv[1]}`) {
  const token = generateToken();
  console.log('Generated JWT Token:');
  console.log(token);
  console.log('\nToken verified:', verifyToken(token).valid);
}

export default {
  generateToken,
  generateTokenWithCustomPayload,
  verifyToken,
  secret
};