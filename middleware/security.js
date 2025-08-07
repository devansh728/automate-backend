// Security middleware for AutomateAce backend
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const { body, validationResult } = require('express-validator');

// Rate limiting configuration
const createRateLimit = (windowMs = 15 * 60 * 1000, max = 100) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Slow down configuration
const createSlowDown = (windowMs = 15 * 60 * 1000, delayAfter = 50, delayMs = 500) => {
  return slowDown({
    windowMs,
    delayAfter,
    delayMs,
  });
};

// Form submission rate limit (stricter)
const formSubmissionLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 3, // 3 submissions per minute
  message: {
    error: 'Too many form submissions. Please wait before trying again.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Input validation for form submissions
const validateFormSubmission = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  
  body('service')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Service must be between 2 and 50 characters'),
  
  body('message')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Message must be less than 1000 characters'),
  
  body('company')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Company name must be less than 100 characters'),
];

// Validation result handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'https://automateace.com',
      'https://www.automateace.com'
    ];
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

// Security headers configuration
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true,
  frameguard: { action: 'deny' }
});

// SQL injection prevention
const sanitizeInput = (req, res, next) => {
  const sanitize = (obj) => {
    for (let key in obj) {
      if (typeof obj[key] === 'string') {
        // Remove SQL injection patterns
        obj[key] = obj[key]
          .replace(/['";]/g, '')
          .replace(/--/g, '')
          .replace(/\/\*/g, '')
          .replace(/\*\//g, '')
          .replace(/xp_/gi, '')
          .replace(/sp_/gi, '')
          .replace(/@@/g, '')
          .replace(/char\(/gi, '')
          .replace(/nchar\(/gi, '')
          .replace(/varchar\(/gi, '')
          .replace(/nvarchar\(/gi, '')
          .replace(/alter/gi, '')
          .replace(/begin/gi, '')
          .replace(/cast/gi, '')
          .replace(/create/gi, '')
          .replace(/cursor/gi, '')
          .replace(/declare/gi, '')
          .replace(/delete/gi, '')
          .replace(/drop/gi, '')
          .replace(/exec/gi, '')
          .replace(/execute/gi, '')
          .replace(/fetch/gi, '')
          .replace(/insert/gi, '')
          .replace(/kill/gi, '')
          .replace(/select/gi, '')
          .replace(/sys/gi, '')
          .replace(/sysobjects/gi, '')
          .replace(/syscolumns/gi, '')
          .replace(/table/gi, '')
          .replace(/update/gi, '');
      } else if (typeof obj[key] === 'object') {
        sanitize(obj[key]);
      }
    }
  };
  
  sanitize(req.body);
  sanitize(req.query);
  sanitize(req.params);
  next();
};

module.exports = {
  createRateLimit,
  createSlowDown,
  formSubmissionLimit,
  validateFormSubmission,
  handleValidationErrors,
  corsOptions,
  securityHeaders,
  sanitizeInput
};
