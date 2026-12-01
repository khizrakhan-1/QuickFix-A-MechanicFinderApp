import Joi from 'joi';

const validate = (schema) => async (req, res, next) => {
  try {
    const context = {
      userType: req.body.userType || 'customer'
    };

    const validationOptions = {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: false,
      context,
      errors: {
        wrap: {
          label: false
        }
      }
    };

    const { error, value } = schema.validate(req.body, validationOptions);

    if (error) {
      const errors = error.details.map((err) => {
        const path = err.path.join('.').replace(/\[(\d+)\]/g, '.$1');
        
        let message = err.message;
        
        // Custom error messages based on error type
        switch (err.type) {
          case 'object.allowUnknown':
            message = `${path} is not allowed for ${context.userType}`;
            break;
          case 'any.required':
            message = `${path} is required`;
            break;
          case 'any.only':
            message = `${path} must be one of ${err.context.valids.join(', ')}`;
            break;
          case 'string.pattern.base':
            if (path === 'password') {
              message = 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character';
            } else if (path === 'phone.number') {
              message = 'Please provide a valid phone number';
            } else if (path.includes('email')) {
              message = 'Please provide a valid email address';
            }
            break;
          case 'string.min':
            message = `${path} must be at least ${err.context.limit} characters`;
            break;
          case 'string.max':
            message = `${path} must not exceed ${err.context.limit} characters`;
            break;
          default:
            // Remove Joi-specific formatting from default messages
            message = message.replace(/"/g, '');
        }
        
        return {
          field: path,
          message,
          code: err.type.toUpperCase().replace(/\./g, '_')
        };
      });

      return res.status(422).json({
        status: 'fail',
        message: 'Validation failed',
        errors,
        errorCode: 'VALIDATION_ERROR'
      });
    }

    // Replace req.body with the validated data
    req.body = value;
    next();
  } catch (err) {
    next(err);
  }
};

const validateParams = (schema) => async (req, res, next) => {
  try {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      allowUnknown: false,
      convert: true
    });

    if (error) {
      const errors = error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message.replace(/"/g, ''),
        code: err.type.toUpperCase().replace(/\./g, '_')
      }));

      return res.status(400).json({
        status: 'fail',
        message: 'Invalid URL parameters',
        errors,
        errorCode: 'PARAMS_VALIDATION_ERROR'
      });
    }

    req.params = value;
    next();
  } catch (err) {
    next(err);
  }
};

const validateQuery = (schema) => async (req, res, next) => {
  try {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      allowUnknown: false,
      convert: true,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message.replace(/"/g, ''),
        code: err.type.toUpperCase().replace(/\./g, '_')
      }));

      return res.status(400).json({
        status: 'fail',
        message: 'Invalid query parameters',
        errors,
        errorCode: 'QUERY_VALIDATION_ERROR'
      });
    }

    req.query = value;
    next();
  } catch (err) {
    next(err);
  }
};

// Enhanced validation for admin routes
const validateAdmin = (schema) => async (req, res, next) => {
  try {
    const context = {
      userType: 'admin',
      isAdmin: true
    };

    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true,
      context
    });

    if (error) {
      const errors = error.details.map(err => ({
        field: err.path.join('.'),
        message: err.message.replace(/"/g, ''),
        code: err.type.toUpperCase().replace(/\./g, '_')
      }));

      return res.status(422).json({
        status: 'fail',
        message: 'Admin validation failed',
        errors,
        errorCode: 'ADMIN_VALIDATION_ERROR'
      });
    }

    req.body = value;
    next();
  } catch (err) {
    next(err);
  }
};

// Validation for device information
const validateDevice = (schema) => async (req, res, next) => {
  try {
    const { error, value } = schema.validate(req.body.deviceInfo || {}, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(err => ({
        field: `deviceInfo.${err.path.join('.')}`,
        message: err.message.replace(/"/g, ''),
        code: err.type.toUpperCase().replace(/\./g, '_')
      }));

      return res.status(422).json({
        status: 'fail',
        message: 'Device information validation failed',
        errors,
        errorCode: 'DEVICE_VALIDATION_ERROR'
      });
    }

    if (req.body.deviceInfo) {
      req.body.deviceInfo = value;
    }
    next();
  } catch (err) {
    next(err);
  }
};

// File upload validation middleware
const validateFile = (fieldName, options = {}) => async (req, res, next) => {
  try {
    const file = req.file || req.files?.[fieldName];
    const {
      required = false,
      maxSize = 5 * 1024 * 1024, // 5MB default
      allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'],
      maxCount = 1
    } = options;

    if (required && !file) {
      return res.status(422).json({
        status: 'fail',
        message: `${fieldName} is required`,
        errorCode: 'FILE_REQUIRED'
      });
    }

    if (file) {
      // Handle single file
      if (!Array.isArray(file)) {
        if (file.size > maxSize) {
          return res.status(422).json({
            status: 'fail',
            message: `${fieldName} must be less than ${maxSize / 1024 / 1024}MB`,
            errorCode: 'FILE_TOO_LARGE'
          });
        }

        if (!allowedTypes.includes(file.mimetype)) {
          return res.status(422).json({
            status: 'fail',
            message: `${fieldName} must be one of: ${allowedTypes.join(', ')}`,
            errorCode: 'INVALID_FILE_TYPE'
          });
        }
      } 
      // Handle multiple files
      else {
        if (file.length > maxCount) {
          return res.status(422).json({
            status: 'fail',
            message: `Maximum ${maxCount} files allowed for ${fieldName}`,
            errorCode: 'TOO_MANY_FILES'
          });
        }

        for (const f of file) {
          if (f.size > maxSize) {
            return res.status(422).json({
              status: 'fail',
              message: `${fieldName} must be less than ${maxSize / 1024 / 1024}MB`,
              errorCode: 'FILE_TOO_LARGE'
            });
          }

          if (!allowedTypes.includes(f.mimetype)) {
            return res.status(422).json({
              status: 'fail',
              message: `${fieldName} must be one of: ${allowedTypes.join(', ')}`,
              errorCode: 'INVALID_FILE_TYPE'
            });
          }
        }
      }
    }

    next();
  } catch (err) {
    next(err);
  }
};

// Error handling middleware for validation errors
const handleValidationError = (err, req, res, next) => {
  if (err instanceof Joi.ValidationError) {
    const errors = err.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message.replace(/"/g, ''),
      code: detail.type.toUpperCase().replace(/\./g, '_')
    }));

    return res.status(422).json({
      status: 'fail',
      message: 'Validation failed',
      errors,
      errorCode: 'VALIDATION_ERROR'
    });
  }

  next(err);
};

export { 
  validate, 
  validateParams, 
  validateQuery, 
  validateAdmin, 
  validateDevice, 
  validateFile, 
  handleValidationError 
};