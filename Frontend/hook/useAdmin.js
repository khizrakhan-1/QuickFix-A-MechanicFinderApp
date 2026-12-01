// hooks/useAdmin.js
import { useState } from 'react';
import { 
  getMechanicApplications, 
  updateMechanicApplicationStatus,
  getApplicationCounts 
} from '../services/AdminService';

export const useAdmin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMechanicApplications = async (status, page = 1, limit = 10) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMechanicApplications(status, page, limit);
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateMechanicStatus = async (applicationId, status, reviewNotes = '') => {
    setLoading(true);
    setError(null);
    try {
      const response = await updateMechanicApplicationStatus(applicationId, status, reviewNotes);
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const fetchApplicationCounts = async () => {
    setLoading(true);
    setError(null);
    try {
      const counts = await getApplicationCounts();
      return counts;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    fetchMechanicApplications,
    updateMechanicStatus,
    fetchApplicationCounts,
    clearError: () => setError(null)
  };
};
const approveApplication = async (applicationId, reviewNotes = '') => {
  setLoading(true);
  setError(null);
  try {
    const response = await updateMechanicStatus(applicationId, 'approved', reviewNotes);
    return response;
  } catch (err) {
    setError(err.message);
    throw err;
  } finally {
    setLoading(false);
  }
};

const rejectApplication = async (applicationId, reviewNotes = '') => {
  setLoading(true);
  setError(null);
  try {
    const response = await updateMechanicStatus(applicationId, 'rejected', reviewNotes);
    return response;
  } catch (err) {
    setError(err.message);
    throw err;
  } finally {
    setLoading(false);
  }
};

// Return these functions
return {
  loading,
  error,
  fetchMechanicApplications,
  updateMechanicStatus,
  fetchApplicationCounts,
  approveApplication,
  rejectApplication,
  clearError: () => setError(null)
};