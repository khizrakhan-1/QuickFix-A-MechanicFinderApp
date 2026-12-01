import api from './ApiService';

const customerAPI = {
  // ========== BOOKING ENDPOINTS ==========
createBooking: (bookingData) => {
    try {
      console.log('Sending booking data to API:', bookingData);
      const response = api.post('/api/bookings/create', bookingData);
      return response;
    } catch (error) {
      console.error('Booking API error:', error.response?.data || error.message);
      throw error;
    }
  },
  
  getUserBookings: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value);
      }
    });
    return api.get(`/api/bookings/my-bookings?${params}`);
  },
  
  getBookingById: (bookingId) => api.get(`/api/bookings/${bookingId}`),
  
  updateBookingStatus: (bookingId, statusData) => 
    api.patch(`/api/bookings/${bookingId}/status`, statusData),
  
  updateBooking: (bookingId, updateData) => 
    api.put(`/api/bookings/${bookingId}`, updateData),
  
  cancelBooking: (bookingId) => api.delete(`/api/bookings/${bookingId}`),
  
  // FIX: Add the missing getMechanicAvailability endpoint
  getMechanicAvailability: (mechanicId, date) => 
    api.get(`/api/bookings/mechanic/${mechanicId}/availability?date=${date}`),

  // ========== DASHBOARD ENDPOINTS ==========
  getStats: () => api.get('/api/dashboard/stats'), // Added /api prefix
  
  getRecentActivities: (limit = 10) => 
    api.get('/api/dashboard/recent-activities', { params: { limit } }),

  // ========== FEEDBACK ENDPOINTS ==========
  submitFeedback: (feedbackData) => api.post('/api/feedback/submit', feedbackData),
  
  getMechanicFeedbacks: (mechanicId, page = 1, limit = 10) => 
    api.get(`/api/feedback/mechanic/${mechanicId}`, { params: { page, limit } }),
  
  getMyFeedbacks: (page = 1, limit = 10) => 
    api.get('/api/feedback/my-feedback', { params: { page, limit } }),
  
  updateFeedback: (feedbackId, updateData) => 
    api.put(`/api/feedback/${feedbackId}`, updateData),
  
  deleteFeedback: (feedbackId) => 
    api.delete(`/api/feedback/${feedbackId}`),

  // ========== MECHANIC ENDPOINTS ==========
  getMechanic: (mechanicId) => api.get(`/api/mechanics/${mechanicId}`),
  
  getNearbyMechanics: (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value);
      }
    });
    return api.get(`/api/mechanics/nearby?${queryParams}`);
  },
  
  searchMechanics: (query, params = {}) => {
    const queryParams = new URLSearchParams();
    queryParams.append('q', query);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, value);
      }
    });
    return api.get(`/api/mechanics/search?${queryParams}`);
  },

  // ========== REPORT ENDPOINTS ==========
 submitReport: (reportData) => api.post('/api/reports/submit', reportData),
  
  getMyReports: (page = 1, limit = 10, status) => {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', limit);
    if (status) params.append('status', status);
    
    return api.get(`/api/reports/my-reports?${params}`);
  },
  
  getReportById: (id) => api.get(`/api/reports/${id}`),
  
  updateReportStatus: (id, statusData) => 
    api.patch(`/api/reports/admin/reports/${id}/status`, statusData),
  // ========== REQUEST ENDPOINTS ==========
createServiceRequest: (requestData) => api.post('/api/service-requests', requestData),

getServiceRequests: (status) => 
  api.get('/api/service-requests', { params: { status } }),

getServiceRequestById: (id) => api.get(`/api/service-requests/${id}`),
  
updateServiceRequest: (id, updateData) => 
  api.put(`/api/service-requests/${id}`, updateData),
  
cancelServiceRequest: (id) => 
  api.patch(`/api/service-requests/${id}/cancel`),
  // ========== SERVICE ENDPOINTS ==========
  getServices: () => api.get('/api/services'),
  
  getServiceById: (id) => api.get(`/api/services/${id}`),
  
  searchServices: (query) => 
    api.get('/api/services/search', { params: { q: query } }),
  getServices: (page = 1, limit = 20, search = '') => {
  const params = new URLSearchParams();
  params.append('page', page);
  params.append('limit', limit);
  if (search) params.append('search', search);
  
  return api.get(`/api/services?${params}`);
},

getServiceById: (id) => api.get(`/api/services/${id}`),

getServicesByMechanic: (mechanicId) => 
  api.get(`/api/services/mechanic/${mechanicId}`),

getNearbyServices: (params = {}) => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, value);
    }
  });
  return api.get(`/api/services/nearby/offered?${queryParams}`);
},

searchServices: (query) => 
  api.get('/api/services/search', { params: { q: query } }),

  // ========== VEHICLE ENDPOINTS ==========
  getVehicles: () => api.get('/api/auth/vehicles'),
  
  addVehicle: (vehicleData) => api.post('/api/auth/vehicles', vehicleData),
  
  updateVehicle: (id, vehicleData) => api.put(`/api/auth/vehicles/${id}`, vehicleData),
  
  deleteVehicle: (id) => api.delete(`/api/auth/vehicles/${id}`),

  getRecommendedServices: (vehicleId) => 
    api.get(`/api/services/recommendations/${vehicleId}`),

  // ========== ADMIN REPORT ENDPOINTS ==========
  getAdminReports: (page = 1, limit = 10, status, mechanicId) => {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', limit);
    if (status) params.append('status', status);
    if (mechanicId) params.append('mechanicId', mechanicId);
    
    return api.get(`/api/reports/admin/reports?${params}`);
  },
  
  updateAdminReportStatus: (id, statusData) => 
    api.patch(`/api/reports/admin/reports/${id}/status`, statusData),
};

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      // Handle unauthorized access
      console.log('Unauthorized access - redirect to login');
    }
    
    if (error.response?.status === 404) {
      console.log('Resource not found');
    }
    
    return Promise.reject(error);
  }
);

export default customerAPI;