// routes/debugRoutes.js
import express from 'express';
const router = express.Router();

// Debug endpoint to test connectivity
router.get('/debug/network', (req, res) => {
  res.json({
    status: 'success',
    message: 'Network debug information',
    timestamp: new Date().toISOString(),
    client: {
      ip: req.ip,
      ips: req.ips,
      headers: req.headers,
      hostname: req.hostname,
      protocol: req.protocol,
      secure: req.secure
    },
    server: {
      networkInterfaces: require('os').networkInterfaces()
    }
  });
});

// Test POST endpoint
router.post('/debug/echo', (req, res) => {
  res.json({
    status: 'success',
    message: 'Request received successfully',
    receivedAt: new Date().toISOString(),
    body: req.body,
    headers: req.headers
  });
});

export default router;