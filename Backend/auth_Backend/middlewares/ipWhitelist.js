const allowedIPs = ['192.168.1.0/24', '127.0.0.1']; // Add your admin panel IPs

export const ipWhitelist = (req, res, next) => {
  const clientIP = req.ip;
  
  if (!allowedIPs.some(ip => {
    if (ip.includes('/')) {
      // CIDR notation check
      return require('ip-cidr').contains(ip, clientIP);
    }
    return ip === clientIP;
  })) {
    return res.status(403).json({ error: 'IP not authorized' });
  }
  
  next();
};