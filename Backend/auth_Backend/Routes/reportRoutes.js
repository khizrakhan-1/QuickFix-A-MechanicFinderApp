// routes/reportRoutes.js
import express from 'express';
import Report from '../models/Report.js';
import auth from '../middlewares/auth.js';
import adminAuth from '../middlewares/adminAuth.js';

const router = express.Router();

// Submit a report
router.post('/submit', auth, async (req, res) => {
  try {
    const { 
      mechanicId, 
      issueType, 
      description, 
      rating
    } = req.body;

    const userId = req.user.id;

    if (!mechanicId || !issueType || !description || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Mechanic ID, issue type, description, and rating are required'
      });
    }

    const report = await Report.create({
      userId,
      mechanicId,
      issueType,
      description,
      rating: parseInt(rating),
      status: 'pending'
    });

    // Populate user details for response
    await report.populate('userId', 'fullName email profileImage');
    await report.populate('mechanicId', 'fullName email profileImage');

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      data: { report }
    });
  } catch (error) {
    console.error('Report submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get reports for current user
router.get('/my-reports', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const userId = req.user.id;

    const query = { userId };
    if (status) query.status = status;

    const reports = await Report.find(query)
      .populate('mechanicId', 'fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      data: { reports },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalReports: total
      }
    });
  } catch (error) {
    console.error('Get my reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get report by ID
router.get('/admin/reports', auth, adminAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, mechanicId } = req.query;

    const query = {};
    if (status) query.status = status;
    if (mechanicId) query.mechanicId = mechanicId;

    const reports = await Report.find(query)
      .populate('userId', 'fullName email')
      .populate('mechanicId', 'userId')
      .populate('mechanicId.userId', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      data: { reports },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalReports: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Admin: Update report status
router.patch('/admin/reports/:id/status', auth, adminAuth, async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    if (!['pending', 'under_review', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { 
        status, 
        adminNotes,
        reviewedBy: req.user.id,
        reviewedAt: new Date()
      },
      { new: true }
    )
      .populate('userId', 'fullName email')
      .populate('mechanicId', 'userId')
      .populate('mechanicId.userId', 'fullName email');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report status updated',
      data: { report }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get report by ID - MOVE THIS AFTER ALL ADMIN ROUTES
router.get('/:id', auth, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('userId', 'fullName email')
      .populate('mechanicId', 'userId')
      .populate('mechanicId.userId', 'fullName email');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Check if user owns the report or is admin
    if (req.user.id !== report.userId._id.toString() && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { report }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});
export default router;