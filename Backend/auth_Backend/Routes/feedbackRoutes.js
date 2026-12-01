import express from 'express';
import Feedback from '../models/Feedback.js';
import auth from '../middlewares/auth.js';

const router = express.Router();

// Submit feedback
router.post('/submit', auth, async (req, res) => {
  try {
    const { mechanicId, serviceRequestId, rating, comment } = req.body;
    const customerId = req.user.id;

    // Validate required fields
    if (!mechanicId || !serviceRequestId || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Mechanic ID, service request ID, and rating are required'
      });
    }

    // Check if feedback already exists for this service request
    const existingFeedback = await Feedback.findOne({ serviceRequestId });
    if (existingFeedback) {
      return res.status(400).json({
        success: false,
        message: 'Feedback already submitted for this service request'
      });
    }

    // Create new feedback
    const feedback = await Feedback.create({
      mechanicId,
      customerId,
      serviceRequestId,
      rating,
      comment
    });

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      data: { feedback }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get feedback for a mechanic
router.get('/mechanic/:mechanicId', async (req, res) => {
  try {
    const { mechanicId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const feedbacks = await Feedback.find({ mechanicId })
      .populate('customerId', 'username fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments({ mechanicId });

    // Get average rating
    const ratingStats = await Feedback.getAverageRating(mechanicId);

    res.json({
      success: true,
      data: {
        feedbacks,
        ratingStats
      },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalFeedbacks: total,
        feedbacksPerPage: parseInt(limit)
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

// Get user's feedback history
router.get('/my-feedback', auth, async (req, res) => {
  try {
    const customerId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    const feedbacks = await Feedback.find({ customerId })
      .populate('mechanicId', 'username fullName profileImage')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Feedback.countDocuments({ customerId });

    res.json({
      success: true,
      data: { feedbacks },
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalFeedbacks: total,
        feedbacksPerPage: parseInt(limit)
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

// Update feedback
router.put('/:feedbackId', auth, async (req, res) => {
  try {
    const { feedbackId } = req.params;
    const { rating, comment } = req.body;

    const feedback = await Feedback.findOne({
      _id: feedbackId,
      customerId: req.user.id
    });

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    feedback.rating = rating || feedback.rating;
    feedback.comment = comment || feedback.comment;
    feedback.updatedAt = new Date();

    await feedback.save();

    res.json({
      success: true,
      message: 'Feedback updated successfully',
      data: { feedback }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Delete feedback
router.delete('/:feedbackId', auth, async (req, res) => {
  try {
    const { feedbackId } = req.params;

    const feedback = await Feedback.findOneAndDelete({
      _id: feedbackId,
      customerId: req.user.id
    });

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found'
      });
    }

    res.json({
      success: true,
      message: 'Feedback deleted successfully'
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