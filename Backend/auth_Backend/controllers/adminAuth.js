import Admin from '../models/Admin.js';
import jwt from 'jsonwebtoken';
import AdminLog from '../models/AdminLog.js';

const JWT_SECRET = process.env.ADMIN_JWT_SECRET;
const JWT_EXPIRES = '8h';

export const adminLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Check admin exists
    const admin = await Admin.findOne({ email }).select('+password');
    if (!admin) {
      await logFailedAttempt(req.ip, email, 'Admin not found');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // 2. Verify password
    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      await logFailedAttempt(req.ip, email, 'Wrong password');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // 3. Check if admin is active
    if (!admin.isActive) {
      return res.status(403).json({ error: 'Account deactivated' });
    }

    // 4. Generate JWT token
    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    // 5. Update admin record
    admin.lastLogin = new Date();
    admin.loginAttempts = 0;
    await admin.save();

    // 6. Log successful login
    await AdminLog.create({
      adminId: admin._id,
      action: 'login',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ token });

  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

async function logFailedAttempt(ip, email, reason) {
  await AdminLog.create({
    action: 'failed_login',
    metadata: { email, reason },
    ipAddress: ip,
    status: 'failed'
  });
}