const validateRegistration = (req, res, next) => {
  const { username, email, password, fullName, phone, userType } = req.body;
  
  if (!username || !email || !password || !fullName || !phone || !userType) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  
  if (username.length < 5) {
    return res.status(400).json({ message: 'Username must be at least 5 characters' });
  }
  
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Invalid email format' });
  }
  
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  
  if (!['customer', 'mechanic', 'admin'].includes(userType)) {
    return res.status(400).json({ message: 'Invalid user type' });
  }
  
  next();
};

const validateLogin = (req, res, next) => {
  const { emailOrUsername, password, userType } = req.body;
  
  if (!emailOrUsername || !password || !userType) {
    return res.status(400).json({ message: 'Email/username, password and user type are required' });
  }
  
  if (!['customer', 'mechanic', 'admin'].includes(userType)) {
    return res.status(400).json({ message: 'Invalid user type' });
  }
  
  next();
};

export {
  validateRegistration,
  validateLogin
};