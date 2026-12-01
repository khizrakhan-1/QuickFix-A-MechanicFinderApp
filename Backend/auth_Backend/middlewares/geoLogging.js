// middleware/geoLogging.js
import AdminLog from '../models/AdminLog.js';
import axios from 'axios';

export const geoLogging = async (req, res, next) => {
  res.on('finish', async () => {
    try {
      const adminLog = await AdminLog.findOne({
        _id: req.adminLogId // Attach this in your controllers
      });
      
      if (adminLog && !adminLog.location) {
        const geoResponse = await axios.get(
          `http://ip-api.com/json/${adminLog.ipAddress}`
        );
        
        adminLog.location = {
          country: geoResponse.data.country,
          region: geoResponse.data.regionName,
          city: geoResponse.data.city,
          coordinates: [
            geoResponse.data.lon,
            geoResponse.data.lat
          ]
        };
        
        await adminLog.save();
      }
    } catch (error) {
      console.error('Geo-logging failed:', error);
    }
  });
  next();
};