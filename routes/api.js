// routes/api.js - Production-ready API endpoints for AutomateAce
const express = require('express');
const router = express.Router();
const { pool } = require('../database');
const { 
  formSubmissionLimit, 
  validateFormSubmission, 
  handleValidationErrors 
} = require('../middleware/security');
const { 
  logApiRequest, 
  logDatabaseOperation, 
  logError, 
  logInfo 
} = require('../utils/logger');

// Submit Get Started form with enhanced security
router.post('/submit-inquiry', 
  formSubmissionLimit,
  validateFormSubmission,
  handleValidationErrors,
  async (req, res) => {
    const startTime = Date.now();
    const { name, email, service, message, company } = req.body;
    
    try {
      const client = await pool.connect();
      const dbStartTime = Date.now();
      
      // Insert or update contact with transaction
      await client.query('BEGIN');
      
      const contactResult = await client.query(`
        INSERT INTO contacts (name, email, company, updated_at) 
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        ON CONFLICT (email) 
        DO UPDATE SET 
            name = EXCLUDED.name,
            company = EXCLUDED.company,
            updated_at = CURRENT_TIMESTAMP
        RETURNING id
      `, [name, email, company || null]);
      
      const contactId = contactResult.rows[0].id;
      
      // Insert service inquiry
      await client.query(`
        INSERT INTO service_inquiries (contact_id, service_type, message) 
        VALUES ($1, $2, $3)
      `, [contactId, service, message || '']);
      
      await client.query('COMMIT');
      client.release();
      
      const duration = Date.now() - startTime;
      const dbDuration = Date.now() - dbStartTime;
      
      // Log successful operation
      logApiRequest('/api/submit-inquiry', 'POST', 200, duration);
      logDatabaseOperation('INSERT', 'contacts/service_inquiries', dbDuration, true);
      logInfo('Form submission successful', { 
        email, 
        service, 
        duration: `${duration}ms` 
      });
      
      res.json({ 
        success: true, 
        message: 'Thank you! Your inquiry has been submitted successfully.',
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      const duration = Date.now() - startTime;
      logError(error, 'Form Submission');
      logApiRequest('/api/submit-inquiry', 'POST', 500, duration, error);
      
      res.status(500).json({ 
        success: false, 
        error: 'Failed to submit inquiry. Please try again.',
        timestamp: new Date().toISOString()
      });
    }
});

// Get portfolio projects for work page with caching
router.get('/portfolio', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const result = await pool.query(`
      SELECT id, title, description, video_url, outcomes, client_name, featured, created_at
      FROM portfolio_projects 
      WHERE featured = true 
      ORDER BY created_at DESC
    `);
    
    const duration = Date.now() - startTime;
    logApiRequest('/api/portfolio', 'GET', 200, duration);
    logDatabaseOperation('SELECT', 'portfolio_projects', duration, true);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(error, 'Portfolio Fetch');
    logApiRequest('/api/portfolio', 'GET', 500, duration, error);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch portfolio',
      timestamp: new Date().toISOString()
    });
  }
});

// Get services for services page
router.get('/services', async (req, res) => {
  const startTime = Date.now();
  
  try {
    const result = await pool.query(`
      SELECT id, name, description, features, category, is_active, created_at
      FROM services 
      WHERE is_active = true 
      ORDER BY id
    `);
    
    const duration = Date.now() - startTime;
    logApiRequest('/api/services', 'GET', 200, duration);
    logDatabaseOperation('SELECT', 'services', duration, true);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(error, 'Services Fetch');
    logApiRequest('/api/services', 'GET', 500, duration, error);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch services',
      timestamp: new Date().toISOString()
    });
  }
});

// Admin endpoint to view submissions with pagination
router.get('/submissions', async (req, res) => {
  const startTime = Date.now();
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const offset = (page - 1) * limit;
  
  try {
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM contacts c
      LEFT JOIN service_inquiries s ON c.id = s.contact_id
    `);
    
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated submissions
    const result = await pool.query(`
      SELECT 
        c.name, 
        c.email, 
        c.company,
        s.service_type,
        s.message,
        s.created_at,
        c.id as contact_id,
        s.id as inquiry_id
      FROM contacts c
      LEFT JOIN service_inquiries s ON c.id = s.contact_id
      ORDER BY s.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
    
    const duration = Date.now() - startTime;
    logApiRequest('/api/submissions', 'GET', 200, duration);
    logDatabaseOperation('SELECT', 'contacts/service_inquiries', duration, true);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(error, 'Submissions Fetch');
    logApiRequest('/api/submissions', 'GET', 500, duration, error);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch submissions',
      timestamp: new Date().toISOString()
    });
  }
});

// Analytics endpoint for admin dashboard
router.get('/analytics', async (req, res) => {
  const startTime = Date.now();
  
  try {
    // Get various analytics
    const [
      totalSubmissions,
      todaySubmissions,
      uniqueEmails,
      serviceBreakdown
    ] = await Promise.all([
      // Total submissions
      pool.query('SELECT COUNT(*) as count FROM service_inquiries'),
      
      // Today's submissions
      pool.query(`
        SELECT COUNT(*) as count 
        FROM service_inquiries 
        WHERE DATE(created_at) = CURRENT_DATE
      `),
      
      // Unique emails
      pool.query('SELECT COUNT(DISTINCT email) as count FROM contacts'),
      
      // Service breakdown
      pool.query(`
        SELECT service_type, COUNT(*) as count
        FROM service_inquiries
        GROUP BY service_type
        ORDER BY count DESC
      `)
    ]);
    
    const duration = Date.now() - startTime;
    logApiRequest('/api/analytics', 'GET', 200, duration);
    
    res.json({
      success: true,
      data: {
        totalSubmissions: parseInt(totalSubmissions.rows[0].count),
        todaySubmissions: parseInt(todaySubmissions.rows[0].count),
        uniqueEmails: parseInt(uniqueEmails.rows[0].count),
        serviceBreakdown: serviceBreakdown.rows
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(error, 'Analytics Fetch');
    logApiRequest('/api/analytics', 'GET', 500, duration, error);
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch analytics',
      timestamp: new Date().toISOString()
    });
  }
});

// Health check endpoint for API
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

module.exports = router;
