import express from 'express';
import { adminLogin } from '../controllers/adminAuth.js';
import { verifyAdmin } from '../middleware/adminAuth.js';
import { ipWhitelist } from '../middleware/ipWhitelist.js';

const router = express.Router();

// Public routes
router.post('/login', ipWhitelist, adminLogin);

// Protected routes
router.use(verifyAdmin);
router.get('/dashboard', (req, res) => {
  res.json({ message: `Welcome admin ${req.admin.email}` });
});

export default router;