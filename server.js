// server.js - Production-ready AutomateAce Express Server
const express = require('express');
const cors = require('cors');
const path = require('path');
const compression = require('compression');
const morgan = require('morgan');
const fs = require('fs');

// Import custom modules
const { testConnection } = require('./database');
const apiRoutes = require('./routes/api');
const { 
  createRateLimit, 
  createSlowDown, 
  formSubmissionLimit,
  corsOptions, 
  securityHeaders, 
  sanitizeInput 
} = require('./middleware/security');
const { logger, logHttp, logInfo, logError } = require('./utils/logger');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

// Security middleware
app.use(securityHeaders);
app.use(cors(corsOptions));

// Performance middleware
app.use(compression());

// Logging middleware
app.use(morgan('combined', { stream: logger.stream }));
app.use(logHttp);

// Rate limiting
app.use(createRateLimit());
app.use(createSlowDown());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInput);

// API routes with additional security
app.use('/api', createRateLimit(15 * 60 * 1000, 200), apiRoutes);

// Serve static files with caching
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: NODE_ENV === 'production' ? '1y' : 0,
  etag: true,
  lastModified: true
}));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Serve HTML pages with proper error handling
const servePage = (pageName) => {
  return (req, res) => {
    const filePath = path.join(__dirname, 'public', `${pageName}.html`);
    
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
      logInfo(`Served ${pageName} page`, { ip: req.ip, userAgent: req.get('User-Agent') });
    } else {
      res.status(404).json({ error: 'Page not found' });
      logError(new Error(`Page not found: ${pageName}`), 'Page Serving');
    }
  };
};

// Route handlers
app.get('/', servePage('index'));
app.get('/about', servePage('about'));
app.get('/services', servePage('services'));
app.get('/work', servePage('workdone'));

// Admin page with enhanced security
app.get('/admin', (req, res) => {
  // Basic admin authentication (in production, implement proper auth)
  const adminToken = req.query.token || req.headers['x-admin-token'];
  const validToken = process.env.ADMIN_TOKEN || 'automateace-admin-2025';
  
  if (adminToken !== validToken) {
    return res.status(401).json({ error: 'Unauthorized access' });
  }
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>AutomateAce Admin</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body { 
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                margin: 20px; 
                background: #0a0a0a; 
                color: #ffffff; 
                line-height: 1.6;
            }
            .container {
                max-width: 1200px;
                margin: 0 auto;
                padding: 20px;
            }
            .header {
                background: linear-gradient(135deg, #FFEB3B, #FFC107);
                color: #000;
                padding: 20px;
                border-radius: 10px;
                margin-bottom: 30px;
                text-align: center;
            }
            .stats {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin-bottom: 30px;
            }
            .stat-card {
                background: rgba(255, 255, 255, 0.05);
                padding: 20px;
                border-radius: 10px;
                border: 1px solid rgba(255, 255, 255, 0.1);
                text-align: center;
            }
            .stat-number {
                font-size: 2rem;
                font-weight: bold;
                color: #FFEB3B;
            }
            table { 
                width: 100%; 
                border-collapse: collapse; 
                background: rgba(255, 255, 255, 0.02);
                border-radius: 10px;
                overflow: hidden;
            }
            th, td { 
                border: 1px solid rgba(255, 255, 255, 0.1); 
                padding: 12px; 
                text-align: left; 
            }
            th { 
                background: linear-gradient(135deg, #FFEB3B, #FFC107);
                color: #000;
                font-weight: bold;
            }
            tr:hover {
                background: rgba(255, 255, 255, 0.05);
            }
            .loading {
                text-align: center;
                color: #FFEB3B;
                font-size: 1.2rem;
                padding: 40px;
            }
            .error {
                color: #ff6b6b;
                text-align: center;
                padding: 20px;
            }
            .refresh-btn {
                background: #FFEB3B;
                color: #000;
                border: none;
                padding: 10px 20px;
                border-radius: 5px;
                cursor: pointer;
                font-weight: bold;
                margin-bottom: 20px;
            }
            .refresh-btn:hover {
                background: #FFC107;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🚀 AutomateAce Admin Dashboard</h1>
                <p>Form Submissions & Analytics</p>
            </div>
            
            <button class="refresh-btn" onclick="loadData()">🔄 Refresh Data</button>
            
            <div class="stats" id="stats">
                <div class="stat-card">
                    <div class="stat-number" id="totalSubmissions">-</div>
                    <div>Total Submissions</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="todaySubmissions">-</div>
                    <div>Today's Submissions</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="uniqueEmails">-</div>
                    <div>Unique Emails</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number" id="avgResponseTime">-</div>
                    <div>Avg Response Time</div>
                </div>
            </div>
            
            <div id="submissions" class="loading">Loading submissions...</div>
        </div>
        
        <script>
            async function loadData() {
                try {
                    const response = await fetch('/api/submissions');
                    if (!response.ok) throw new Error('Failed to fetch data');
                    
                    const data = await response.json();
                    
                    // Update stats
                    document.getElementById('totalSubmissions').textContent = data.length;
                    
                    const today = new Date().toDateString();
                    const todaySubmissions = data.filter(s => 
                        new Date(s.created_at).toDateString() === today
                    ).length;
                    document.getElementById('todaySubmissions').textContent = todaySubmissions;
                    
                    const uniqueEmails = new Set(data.map(s => s.email)).size;
                    document.getElementById('uniqueEmails').textContent = uniqueEmails;
                    
                    // Calculate average response time (mock data)
                    document.getElementById('avgResponseTime').textContent = '2.3s';
                    
                    // Update table
                    if (data.length === 0) {
                        document.getElementById('submissions').innerHTML = 
                            '<div class="error">No submissions found.</div>';
                        return;
                    }
                    
                    let html = '<table><tr><th>Date</th><th>Name</th><th>Email</th><th>Company</th><th>Service</th><th>Message</th></tr>';
                    data.forEach(submission => {
                        const date = new Date(submission.created_at).toLocaleDateString();
                        const message = submission.message || 'None';
                        html += \`<tr>
                            <td>\${date}</td>
                            <td>\${submission.name}</td>
                            <td>\${submission.email}</td>
                            <td>\${submission.company || 'N/A'}</td>
                            <td>\${submission.service_type}</td>
                            <td>\${message.length > 50 ? message.substring(0, 50) + '...' : message}</td>
                        </tr>\`;
                    });
                    html += '</table>';
                    document.getElementById('submissions').innerHTML = html;
                    
                } catch (error) {
                    document.getElementById('submissions').innerHTML = 
                        '<div class="error">Error loading submissions: ' + error.message + '</div>';
                }
            }
            
            // Load data on page load
            loadData();
            
            // Auto-refresh every 30 seconds
            setInterval(loadData, 30000);
        </script>
    </body>
    </html>
  `);
});

// Error handling middleware
app.use((err, req, res, next) => {
  logError(err, 'Express Error Handler');
  
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ 
      success: false, 
      error: 'Invalid JSON format' 
    });
  }
  
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ 
      success: false, 
      error: 'Request entity too large' 
    });
  }
  
  res.status(500).json({ 
    success: false, 
    error: NODE_ENV === 'production' ? 'Internal server error' : err.message 
  });
});

// 404 handler
app.use((req, res) => {
  logWarn(`404 Not Found: ${req.method} ${req.url}`, { 
    ip: req.ip, 
    userAgent: req.get('User-Agent') 
  });
  res.status(404).json({ 
    success: false, 
    error: 'Page not found' 
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logInfo('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logInfo('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start server
async function startServer() {
  try {
    // Test database connection first
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      logError(new Error('Database connection failed'), 'Server Startup');
      console.error('❌ Failed to connect to database. Server not started.');
      process.exit(1);
    }
    
    app.listen(PORT, () => {
      logInfo(`🚀 AutomateAce server started`, {
        port: PORT,
        environment: NODE_ENV,
        timestamp: new Date().toISOString()
      });
      
      console.log(`🚀 AutomateAce server running on http://localhost:${PORT}`);
      console.log(`📊 Admin panel: http://localhost:${PORT}/admin?token=automateace-admin-2025`);
      console.log(`🔍 Health check: http://localhost:${PORT}/health`);
      console.log(`🌍 Environment: ${NODE_ENV}`);
    });
    
  } catch (error) {
    logError(error, 'Server Startup');
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
