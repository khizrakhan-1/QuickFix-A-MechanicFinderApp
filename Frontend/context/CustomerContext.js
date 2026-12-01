import React, { createContext, useContext, useState, useCallback } from 'react';
import { 
  bookingAPI, 
  dashboardAPI, 
  feedbackAPI, 
  mechanicAPI, 
  reportAPI, 
  requestAPI, 
  serviceAPI, 
  vehicleAPI 
} from '../services/ApiService';

const CustomerContext = createContext();

export const useCustomer = () => {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomer must be used within a CustomerProvider');
  }
  return context;
};

export const CustomerProvider = ({ children }) => {
  // Booking Context State
  const [bookings, setBookings] = useState([]);
  const [currentBooking, setCurrentBooking] = useState(null);
  const [availability, setAvailability] = useState([]);
  
  // Dashboard Context State
  const [stats, setStats] = useState({});
  const [recentActivities, setRecentActivities] = useState([]);
  
  // Feedback Context State
  const [feedbacks, setFeedbacks] = useState([]);
  const [mechanicFeedbacks, setMechanicFeedbacks] = useState([]);
  const [ratingStats, setRatingStats] = useState({ averageRating: 0, totalReviews: 0 });
  
  // Mechanic Context State
  const [mechanics, setMechanics] = useState([]);
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [pagination, setPagination] = useState({});
  
  // Report Context State
  const [reports, setReports] = useState([]);
  
  // Request Context State
  const [requests, setRequests] = useState([]);
  
  // Service Context State
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  
  // Vehicle Context State
  const [vehicles, setVehicles] = useState([]);
  
  // Shared State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Booking Context Functions
  const createBooking = useCallback(async (bookingData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.createBooking(bookingData);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create booking';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getUserBookings = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.getUserBookings(filters);
      setBookings(response.data.bookings || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch bookings';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getBookingById = useCallback(async (bookingId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.getBookingById(bookingId);
      setCurrentBooking(response.data.booking);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch booking';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateBookingStatus = useCallback(async (bookingId, statusData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.updateBookingStatus(bookingId, statusData);
      
      setBookings(prev => prev.map(booking => 
        booking._id === bookingId ? response.data.booking : booking
      ));
      
      if (currentBooking && currentBooking._id === bookingId) {
        setCurrentBooking(response.data.booking);
      }
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update booking status';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [currentBooking]);

  const updateBooking = useCallback(async (bookingId, updateData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.updateBooking(bookingId, updateData);
      
      setBookings(prev => prev.map(booking => 
        booking._id === bookingId ? response.data.booking : booking
      ));
      
      if (currentBooking && currentBooking._id === bookingId) {
        setCurrentBooking(response.data.booking);
      }
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update booking';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [currentBooking]);

  const cancelBooking = useCallback(async (bookingId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.cancelBooking(bookingId);
      
      setBookings(prev => prev.map(booking => 
        booking._id === bookingId ? { ...booking, status: 'cancelled' } : booking
      ));
      
      if (currentBooking && currentBooking._id === bookingId) {
        setCurrentBooking({ ...currentBooking, status: 'cancelled' });
      }
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to cancel booking';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [currentBooking]);

  const getMechanicAvailability = useCallback(async (mechanicId, date) => {
    try {
      setLoading(true);
      setError(null);
      const response = await bookingAPI.getMechanicAvailability(mechanicId, date);
      setAvailability(response.data.availableSlots || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch availability';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Dashboard Context Functions
  const getDashboardStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await dashboardAPI.getStats();
      setStats(response.data.data || {});
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch dashboard stats';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getRecentActivities = useCallback(async (limit = 5) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await dashboardAPI.getRecentActivities(limit);
      setRecentActivities(response.data.data.activities || []);
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch recent activities';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Feedback Context Functions
  const submitFeedback = useCallback(async (feedbackData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await feedbackAPI.submitFeedback(feedbackData);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to submit feedback';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getMechanicFeedbacks = useCallback(async (mechanicId, page = 1, limit = 10) => {
    try {
      setLoading(true);
      setError(null);
      const response = await feedbackAPI.getMechanicFeedbacks(mechanicId, page, limit);
      setMechanicFeedbacks(response.data.feedbacks || []);
      setRatingStats(response.data.ratingStats || { averageRating: 0, totalReviews: 0 });
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch mechanic feedbacks';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getMyFeedbacks = useCallback(async (page = 1, limit = 10) => {
    try {
      setLoading(true);
      setError(null);
      const response = await feedbackAPI.getMyFeedbacks(page, limit);
      setFeedbacks(response.data.feedbacks || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch feedbacks';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateFeedback = useCallback(async (feedbackId, updateData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await feedbackAPI.updateFeedback(feedbackId, updateData);
      
      setFeedbacks(prev => prev.map(feedback => 
        feedback._id === feedbackId ? response.data.feedback : feedback
      ));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update feedback';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteFeedback = useCallback(async (feedbackId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await feedbackAPI.deleteFeedback(feedbackId);
      
      setFeedbacks(prev => prev.filter(feedback => feedback._id !== feedbackId));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to delete feedback';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Mechanic Context Functions
  const getNearbyMechanics = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await mechanicAPI.getNearbyMechanics(params);
      const mechanicsData = response.data.data.mechanics || [];
      
      if (params.page && params.page > 1) {
        setMechanics(prev => [...prev, ...mechanicsData]);
      } else {
        setMechanics(mechanicsData);
      }
      
      setPagination(response.data.data.pagination || {});
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch mechanics';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getMechanicById = useCallback(async (mechanicId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await mechanicAPI.getMechanic(mechanicId);
      setSelectedMechanic(response.data.data.mechanic);
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch mechanic details';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const searchMechanics = useCallback(async (query, params = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await mechanicAPI.searchMechanics(query, params);
      setMechanics(response.data.data.mechanics || []);
      setPagination(response.data.data.pagination || {});
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to search mechanics';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Report Context Functions
const submitReport = useCallback(async (reportData) => {
  try {
    setLoading(true);
    setError(null);
    const response = await customerAPI.submitReport(reportData);
    return response.data;
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Failed to submit report';
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, []);

const getMyReports = useCallback(async (page = 1, limit = 10, status) => {
  try {
    setLoading(true);
    setError(null);
    const response = await customerAPI.getMyReports(page, limit, status);
    setReports(response.data.reports || []);
    return response.data;
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch reports';
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, []);

const getReportById = useCallback(async (id) => {
  try {
    setLoading(true);
    setError(null);
    const response = await customerAPI.getReportById(id);
    return response.data;
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch report';
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, []);

// Admin report functions
const getAdminReports = useCallback(async (page = 1, limit = 10, status, mechanicId) => {
  try {
    setLoading(true);
    setError(null);
    const response = await customerAPI.getAdminReports(page, limit, status, mechanicId);
    setReports(response.data.reports || []);
    return response.data;
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch admin reports';
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, []);

const updateReportStatus = useCallback(async (id, statusData) => {
  try {
    setLoading(true);
    setError(null);
    const response = await customerAPI.updateReportStatus(id, statusData);
    
    setReports(prev => prev.map(report => 
      report._id === id ? response.data.report : report
    ));
    
    return response.data;
  } catch (error) {
    const errorMsg = error.response?.data?.message || error.message || 'Failed to update report status';
    setError(errorMsg);
    throw new Error(errorMsg);
  } finally {
    setLoading(false);
  }
}, []);

 
  // Request Context Functions
  const getRequestHistory = useCallback(async (status) => {
    try {
      setLoading(true);
      setError(null);
      const response = await requestAPI.getRequestHistory(status);
      setRequests(response.data.data || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch request history';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getRequestDetails = useCallback(async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await requestAPI.getRequestDetails(id);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch request details';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelRequest = useCallback(async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await requestAPI.cancelRequest(id);
      
      setRequests(prev => prev.map(request => 
        request._id === id ? { ...request, status: 'cancelled' } : request
      ));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to cancel request';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const rescheduleRequest = useCallback(async (id, newDate) => {
    try {
      setLoading(true);
      setError(null);
      const response = await requestAPI.rescheduleRequest(id, newDate);
      
      setRequests(prev => prev.map(request => 
        request._id === id ? { ...request, scheduledDate: newDate } : request
      ));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to reschedule request';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Service Context Functions
  const getCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await serviceAPI.getServiceCategories();
      setCategories(response.data.data || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch categories';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const getServices = useCallback(async (categoryId) => {
    try {
      setLoading(true);
      setError(null);
      const response = await serviceAPI.getServices(categoryId);
      setServices(response.data.data || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch services';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const searchServices = useCallback(async (query) => {
    try {
      setLoading(true);
      setError(null);
      const response = await serviceAPI.searchServices(query);
      setServices(response.data.data || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to search services';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const bookService = useCallback(async (serviceData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await serviceAPI.bookService(serviceData);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to book service';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Vehicle Context Functions
  const getVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await vehicleAPI.getVehicles();
      setVehicles(response.data.data || []);
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to fetch vehicles';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const addVehicle = useCallback(async (vehicleData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vehicleAPI.addVehicle(vehicleData);
      
      setVehicles(prev => [...prev, response.data.data]);
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to add vehicle';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateVehicle = useCallback(async (id, vehicleData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vehicleAPI.updateVehicle(id, vehicleData);
      
      setVehicles(prev => prev.map(vehicle => 
        vehicle._id === id ? response.data.data : vehicle
      ));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to update vehicle';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteVehicle = useCallback(async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await vehicleAPI.deleteVehicle(id);
      
      setVehicles(prev => prev.filter(vehicle => vehicle._id !== id));
      
      return response.data;
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Failed to delete vehicle';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Utility Functions
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearCurrentBooking = useCallback(() => {
    setCurrentBooking(null);
  }, []);

  const clearSelectedMechanic = useCallback(() => {
    setSelectedMechanic(null);
  }, []);

  const value = {
    // State
    bookings,
    currentBooking,
    availability,
    stats,
    recentActivities,
    feedbacks,
    mechanicFeedbacks,
    ratingStats,
    mechanics,
    selectedMechanic,
    pagination,
    reports,
    requests,
    services,
    categories,
    vehicles,
    loading,
    error,
    
    // Functions
    createBooking,
    getUserBookings,
    getBookingById,
    updateBookingStatus,
    updateBooking,
    cancelBooking,
    getMechanicAvailability,
    getDashboardStats,
    getRecentActivities,
    submitFeedback,
    getMechanicFeedbacks,
    getMyFeedbacks,
    updateFeedback,
    deleteFeedback,
    getNearbyMechanics,
    getMechanicById,
    searchMechanics,
    submitReport,
    getReportById,
    updateReportStatus,
    getRequestHistory,
    getRequestDetails,
    cancelRequest,
    rescheduleRequest,
    getCategories,
    getServices,
    searchServices,
    bookService,
    getVehicles,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    clearError,
    clearCurrentBooking,
    clearSelectedMechanic,
    submitReport,
    getMyReports,
    getReportById,
    getAdminReports,
    updateReportStatus
  };

  return (
    <CustomerContext.Provider value={value}>
      {children}
    </CustomerContext.Provider>
  );
};