import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('Current directory:', __dirname);
console.log('Uploads path:', path.join(__dirname, 'uploads'));

// Check if uploads directory exists
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  console.log('Uploads directory does not exist. Creating it...');
  fs.mkdirSync(uploadsPath, { recursive: true });
  console.log('Uploads directory created');
} else {
  console.log('Uploads directory exists');
}

// Create a test file
const testFilePath = path.join(uploadsPath, 'test.txt');
fs.writeFileSync(testFilePath, 'This is a test file');
console.log('Test file created:', testFilePath);