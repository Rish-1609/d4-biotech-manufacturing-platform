import { body, param, validationResult } from 'express-validator';

// Custom validation middleware to handle validation results
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
};

// Predefined categories for supplier validation
const VALID_CATEGORIES = [
  'Raw Materials',
  'Electronics',
  'Plastics',
  'Chemicals',
  'Textiles',
  'Automotive',
  'Construction',
  'Food & Beverage',
  'Pharmaceuticals',
  'Energy',
  'Other'
];

// Validation rules for creating a supplier
export const validateCreateSupplier = [
  body('supplierName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Supplier name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s&.-]+$/)
    .withMessage('Supplier name contains invalid characters'),
  
  body('category')
    .trim()
    .isIn(VALID_CATEGORIES)
    .withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
  
  body('rating')
    .optional()
    .isFloat({ min: 0.0, max: 5.0 })
    .withMessage('Rating must be a number between 0.0 and 5.0'),
  
  body('onTimeDelivery')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('On-time delivery must be an integer between 0 and 100'),
  
  body('qualityScore')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Quality score must be an integer between 0 and 100'),
  
  body('totalOrders')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Total orders must be a non-negative integer'),
  
  body('totalValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total value must be a non-negative number'),
  
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),
  
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters'),
  
  body('contactPerson')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Contact person name must be between 2 and 100 characters'),
  
  // Prevent setting performance metrics directly during creation
  body(['rating', 'onTimeDelivery', 'qualityScore'])
    .custom((value, { req }) => {
      if (req.body.rating !== undefined || req.body.onTimeDelivery !== undefined || req.body.qualityScore !== undefined) {
        // Allow setting initial values but warn they should be managed by system
        console.warn('Performance metrics should typically be managed by the system, not set manually');
      }
      return true;
    }),

  handleValidationErrors
];

// Validation rules for editing a supplier (restricted fields)
export const validateEditSupplier = [
  param('id')
    .isLength({ min: 1 })
    .withMessage('Supplier ID is required'),
  
  body('supplierName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Supplier name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z0-9\s&.-]+$/)
    .withMessage('Supplier name contains invalid characters'),
  
  body('category')
    .optional()
    .trim()
    .isIn(VALID_CATEGORIES)
    .withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
  
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number'),
  
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters'),
  
  body('contactPerson')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Contact person name must be between 2 and 100 characters'),
  
  // Business logic: Prevent editing performance metrics
  body(['rating', 'onTimeDelivery', 'qualityScore', 'totalOrders', 'totalValue', 'status'])
    .custom((value, { req, path }) => {
      const restrictedFields = ['rating', 'onTimeDelivery', 'qualityScore', 'totalOrders', 'totalValue', 'status'];
      if (restrictedFields.includes(path) && value !== undefined) {
        throw new Error(`${path} cannot be modified directly. Use appropriate endpoints for performance metrics and status updates.`);
      }
      return true;
    }),

  handleValidationErrors
];

// Validation rules for updating supplier status
export const validateUpdateStatus = [
  param('id')
    .isLength({ min: 1 })
    .withMessage('Supplier ID is required'),
  
  body('status')
    .isIn(['ACTIVE', 'BLOCKED', 'PENDING'])
    .withMessage('Status must be one of: ACTIVE, BLOCKED, PENDING'),

  handleValidationErrors
];

// Validation rules for getting suppliers with query parameters
export const validateGetSuppliers = [
  // Query parameter validations
  body('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search term must not exceed 100 characters'),
  
  body('category')
    .optional()
    .isIn(VALID_CATEGORIES)
    .withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
  
  body('status')
    .optional()
    .isIn(['ACTIVE', 'BLOCKED', 'PENDING'])
    .withMessage('Status must be one of: ACTIVE, BLOCKED, PENDING'),
  
  body('sortBy')
    .optional()
    .isIn(['supplierName', 'category', 'rating', 'onTimeDelivery', 'qualityScore', 'createdAt', 'updatedAt'])
    .withMessage('Invalid sort field'),
  
  body('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Order must be either asc or desc'),

  handleValidationErrors
];

// Validation for supplier ID parameter
export const validateSupplierId = [
  param('id')
    .isLength({ min: 1 })
    .withMessage('Supplier ID is required'),

  handleValidationErrors
];

// Business logic middleware
export const businessLogicMiddleware = {
  // Prevent duplicate supplier names
  checkDuplicateSupplier: async (req, res, next) => {
    try {
      const { supplierName } = req.body;
      if (!supplierName) return next();

      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();

      const existingSupplier = await prisma.supplier.findFirst({
        where: {
          supplierName: {
            equals: supplierName,
            mode: 'insensitive'
          },
          // Exclude current supplier when editing
          ...(req.params.id && { NOT: { id: req.params.id } })
        }
      });

      if (existingSupplier) {
        return res.status(409).json({
          error: 'Supplier already exists',
          message: `A supplier with the name "${supplierName}" already exists.`
        });
      }

      await prisma.$disconnect();
      next();
    } catch (error) {
      console.error('Duplicate check error:', error);
      res.status(500).json({ error: 'Failed to validate supplier uniqueness' });
    }
  },

  // Set default values for new suppliers
  setDefaultValues: (req, res, next) => {
    if (req.method === 'POST') {
      req.body.rating = req.body.rating || 0;
      req.body.onTimeDelivery = req.body.onTimeDelivery || 0;
      req.body.qualityScore = req.body.qualityScore || 0;
      req.body.totalOrders = req.body.totalOrders || 0;
      req.body.totalValue = req.body.totalValue || 0;
      req.body.status = 'ACTIVE'; // Always set to ACTIVE for new suppliers
    }
    next();
  },

  // Log supplier operations for audit trail
  logOperation: (operation) => (req, res, next) => {
    const timestamp = new Date().toISOString();
    const userId = req.user?.id || 'unknown';
    const supplierData = req.body;
    
    console.log(`[${timestamp}] Supplier ${operation} by user ${userId}:`, {
      supplierId: req.params.id,
      data: supplierData
    });
    
    next();
  }
};