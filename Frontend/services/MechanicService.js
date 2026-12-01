// Create a new file: services/MechanicService.js
import api from './ApiService';

const mechanicService = {
  // Get all mechanics with optional filtering
  getAllMechanics: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value);
      }
    });
    return api.get(`/api/mechanics?${params}`);
  },

  // Get mechanic by ID
  getMechanicById: (mechanicId) => api.get(`/api/mechanics/${mechanicId}`),

  // Get nearby mechanics
  getNearbyMechanics: (latitude, longitude, radius = 10) => {
    return api.get(`/api/mechanics/nearby?lat=${latitude}&lng=${longitude}&radius=${radius}`);
  },

  // Search mechanics by query
  searchMechanics: (query, filters = {}) => {
    const params = new URLSearchParams(filters);
    return api.get(`/api/mechanics/search/${encodeURIComponent(query)}?${params}`);
  },

  // Get mechanic services
  getMechanicServices: (mechanicId) => api.get(`/api/mechanics/${mechanicId}/services`),

  // Get mechanic availability
  getMechanicAvailability: (mechanicId, date) => {
    return api.get(`/api/mechanics/${mechanicId}/availability?date=${date}`);
  },

  // Get mechanic reviews
  getMechanicReviews: (mechanicId, page = 1, limit = 10) => {
    return api.get(`/api/mechanics/${mechanicId}/reviews?page=${page}&limit=${limit}`);
  }
};

export default mechanicService;