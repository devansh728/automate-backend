// Logging utility for AutomateAce backend
const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

// Tell winston that you want to link the colors
winston.addColors(colors);

// Define which level to log based on environment
const level = () => {
  const env = process.env.NODE_ENV || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'warn';
};

// Define different log formats
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`,
  ),
);

// Define transports
const transports = [
  // Console transport
  new winston.transports.Console({
    format: logFormat,
  }),
  
  // Error log file
  new winston.transports.File({
    filename: path.join(__dirname, '../logs/error.log'),
    level: 'error',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
  }),
  
  // Combined log file
  new winston.transports.File({
    filename: path.join(__dirname, '../logs/combined.log'),
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
  }),
];

// Create the logger
const logger = winston.createLogger({
  level: level(),
  levels,
  transports,
});

// Create a stream object for Morgan
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

// Helper functions for different log types
const logError = (error, context = '') => {
  logger.error(`${context}: ${error.message}`, {
    stack: error.stack,
    timestamp: new Date().toISOString(),
  });
};

const logInfo = (message, data = {}) => {
  logger.info(message, {
    ...data,
    timestamp: new Date().toISOString(),
  });
};

const logWarn = (message, data = {}) => {
  logger.warn(message, {
    ...data,
    timestamp: new Date().toISOString(),
  });
};

const logHttp = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
    };
    
    if (res.statusCode >= 400) {
      logger.warn(`HTTP ${res.statusCode} - ${req.method} ${req.url}`, logData);
    } else {
      logger.http(`HTTP ${res.statusCode} - ${req.method} ${req.url}`, logData);
    }
  });
  
  next();
};

// Database logging
const logDatabaseOperation = (operation, table, duration, success = true) => {
  const level = success ? 'info' : 'error';
  logger[level](`Database ${operation} on ${table}`, {
    operation,
    table,
    duration: `${duration}ms`,
    success,
    timestamp: new Date().toISOString(),
  });
};

// API logging
const logApiRequest = (endpoint, method, statusCode, duration, error = null) => {
  const logData = {
    endpoint,
    method,
    statusCode,
    duration: `${duration}ms`,
    timestamp: new Date().toISOString(),
  };
  
  if (error) {
    logger.error(`API Error: ${endpoint}`, { ...logData, error: error.message });
  } else if (statusCode >= 400) {
    logger.warn(`API Warning: ${endpoint}`, logData);
  } else {
    logger.info(`API Success: ${endpoint}`, logData);
  }
};

module.exports = {
  logger,
  logError,
  logInfo,
  logWarn,
  logHttp,
  logDatabaseOperation,
  logApiRequest,
};
