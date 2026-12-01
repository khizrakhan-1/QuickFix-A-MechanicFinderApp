export const generatePassword = (options = {}) => {
  const {
    length = 12,
    numbers = true,
    symbols = true,
    uppercase = true,
    lowercase = true,
    excludeSimilar = true
  } = options;

  const similarChars = 'il1Lo0O';
  const lowercaseChars = 'abcdefghjkmnpqrstuvwxyz';
  const uppercaseChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const numberChars = '23456789';
  const symbolChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  let chars = '';
  if (lowercase) chars += lowercaseChars;
  if (uppercase) chars += uppercaseChars;
  if (numbers) chars += numberChars;
  if (symbols) chars += symbolChars;

  if (excludeSimilar) {
    chars = chars.split('').filter(c => !similarChars.includes(c)).join('');
  }

  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return password;
};