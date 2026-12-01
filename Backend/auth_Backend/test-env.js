// test-env.js
import dotenv from 'dotenv';
dotenv.config();

console.log('All environment variables:');
console.log(process.env);
console.log('\nGoogle-specific:');
console.log('GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID);
console.log('GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET);