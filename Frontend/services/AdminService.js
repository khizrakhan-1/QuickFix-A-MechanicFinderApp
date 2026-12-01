// services/AdminService.js
import { authAPI } from './ApiService';

// Admin Dashboard Statistics
export const getAdminDashboardStats = async () => {
  try {
    const response = await authAPI.getAdminDashboard();
    return response.data;
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw error;
  }
};

// User Management
export const getUsers = async (params = {}) => {
  try {
    const queryString = new URLSearchParams(params).toString();
    const response = await authAPI.getAdminUsers(queryString);
    return response.data;
  } catch (error) {
    console.error('Error fetching users:', error);
    throw error;
  }
};

export const getUserById = async (userId) => {
  try {
    const response = await authAPI.getAdminUserById(userId);
    return response.data;
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
};

export const updateUserStatus = async (userId, status, reason = '') => {
  try {
    const response = await authAPI.updateUserStatus(userId, status, reason);
    return response.data;
  } catch (error) {
    console.error('Error updating user status:', error);
    throw error;
  }
};

// Mechanic Applications Management
export const getMechanicApplications = async (status = null, page = 1, limit = 10, search = '') => {
  try {
    let queryParams = `page=${page}&limit=${limit}`;
    if (status) queryParams += `&status=${status}`;
    if (search) queryParams += `&search=${encodeURIComponent(search)}`;
    
    const response = await authAPI.getAdminMechanics(queryParams);
    return response.data;
  } catch (error) {
    console.error('Error fetching mechanic applications:', error);
    throw error;
  }
};

export const getMechanicApplicationById = async (applicationId) => {
  try {
    const response = await authAPI.getAdminMechanicById(applicationId);
    return response.data;
  } catch (error) {
    console.error('Error fetching mechanic application:', error);
    throw error;
  }
};

export const updateMechanicApplicationStatus = async (applicationId, status, reviewNotes = '') => {
  try {
    const response = await authAPI.updateMechanicStatus(applicationId, status, reviewNotes);
    return response.data;
  } catch (error) {
    console.error('Error updating mechanic status:', error);
    throw error;
  }
};

// User Devices
export const getUserDevices = async (userId) => {
  try {
    const response = await authAPI.getAdminUserDevices(userId);
    return response.data;
  } catch (error) {
    console.error('Error fetching user devices:', error);
    throw error;
  }
};

// Fix Admin Accounts
export const fixAdminAccounts = async () => {
  try {
    const response = await authAPI.fixAdminAccounts();
    return response.data;
  } catch (error) {
    console.error('Error fixing admin accounts:', error);
    throw error;
  }
};

// Export functions for statistics
export const getApplicationCounts = async () => {
  try {
    const response = await getAdminDashboardStats();
    return response.data.stats;
  } catch (error) {
    console.error('Error getting application counts:', error);
    return {
      pendingMechanics: 0,
      approvedMechanics: 0,
      rejectedMechanics: 0,
      totalUsers: 0,
      totalMechanics: 0,
      totalCustomers: 0
    };
  }
};

// Search mechanics with filters
export const searchMechanics = async (filters = {}) => {
  try {
    const queryString = new URLSearchParams(filters).toString();
    const response = await authAPI.getAdminMechanics(queryString);
    return response.data;
  } catch (error) {
    console.error('Error searching mechanics:', error);
    throw error;
  }
};
export const getPendingApplications = async (page = 1, limit = 20) => {
  try {
    const response = await authAPI.getAdminMechanics('pending', page, limit);
    return response.data;
  } catch (error) {
    console.error('Error fetching pending applications:', error);
    throw error;
  }
};

export const approveMechanicApplication = async (applicationId, reviewNotes = '') => {
  try {
    const response = await authAPI.updateMechanicStatus(applicationId, 'approved', reviewNotes);
    return response.data;
  } catch (error) {
    console.error('Error approving application:', error);
    throw error;
  }
};

export const rejectMechanicApplication = async (applicationId, reviewNotes = '') => {
  try {
    const response = await authAPI.updateMechanicStatus(applicationId, 'rejected', reviewNotes);
    return response.data;
  } catch (error) {
    console.error('Error rejecting application:', error);
    throw error;
  }
};

export const getApplicationStats = async () => {
  try {
    const response = await authAPI.getAdminDashboard();
    return response.data.stats;
  } catch (error) {
    console.error('Error fetching application stats:', error);
    return {
      pendingMechanics: 0,
      approvedMechanics: 0,
      rejectedMechanics: 0
    };
  }
};