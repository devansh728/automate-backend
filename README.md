# AutomateAce - AI-Powered Business Automation Platform

A production-ready Node.js backend with React frontend for AI-powered business automation solutions.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL database (Supabase recommended)
- npm or yarn

### Backend Setup

1. **Clone and install dependencies**
```bash
cd automateace-main
npm install
```

2. **Environment Configuration**
```bash
cp .env.example .env
# Edit .env with your production values
```

3. **Database Setup**
- Create a Supabase PostgreSQL database
- Update `DATABASE_URL` in `.env`
- Run the database schema (see Database section below)

4. **Start Development Server**
```bash
npm run dev
```

### Frontend Setup

1. **Navigate to React app**
```bash
cd ../automate-react-main
npm install
```

2. **Start React Development Server**
```bash
npm start
```

## 🏗️ Production Deployment

### Backend Deployment

1. **Environment Setup**
```bash
# Create production .env
cp .env.example .env
# Edit with production values
```

2. **Install Production Dependencies**
```bash
npm install --production
```

3. **Database Migration**
```bash
# Ensure your database is properly configured
node -e "require('./database').testConnection().then(console.log)"
```

4. **Start Production Server**
```bash
# Using PM2 (recommended)
npm install -g pm2
pm2 start server.js --name "automateace"

# Or using node directly
NODE_ENV=production node server.js
```

### Frontend Deployment

1. **Build for Production**
```bash
cd automate-react-main
npm run build
```

2. **Deploy to Static Hosting**
- Upload `build/` folder to your hosting provider
- Configure environment variables for API endpoints

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Server
NODE_ENV=production
PORT=3001

# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# Security
ADMIN_TOKEN=your-secure-token
JWT_SECRET=your-jwt-secret

# CORS
ALLOWED_ORIGINS=https://yourdomain.com

# Rate Limiting
RATE_LIMIT_MAX_REQUESTS=100
FORM_SUBMISSION_LIMIT=3
```

#### Frontend (.env)
```env
REACT_APP_API_BASE_URL=https://your-api-domain.com
REACT_APP_ENVIRONMENT=production
```

## 🗄️ Database Schema

### Required Tables

```sql
-- Contacts table
CREATE TABLE contacts (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    company VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Service inquiries table
CREATE TABLE service_inquiries (
    id SERIAL PRIMARY KEY,
    contact_id INTEGER REFERENCES contacts(id),
    service_type VARCHAR(100) NOT NULL,
    message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Portfolio projects table
CREATE TABLE portfolio_projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    video_url VARCHAR(500),
    outcomes TEXT,
    client_name VARCHAR(255),
    featured BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Services table
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    features JSONB,
    category VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔒 Security Features

### Implemented Security Measures
- ✅ Helmet.js for security headers
- ✅ CORS configuration with origin validation
- ✅ Rate limiting and request throttling
- ✅ Input validation and sanitization
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ CSRF protection (via validation)
- ✅ Request size limits
- ✅ Error handling without information leakage

### Additional Security Recommendations
- 🔒 Implement proper authentication system
- 🔒 Add API key management
- 🔒 Set up SSL/TLS certificates
- 🔒 Configure firewall rules
- 🔒 Regular security audits
- 🔒 Database connection encryption

## 📊 Monitoring & Logging

### Built-in Features
- ✅ Winston logging with file rotation
- ✅ Request/response logging
- ✅ Database operation monitoring
- ✅ Error tracking and reporting
- ✅ Performance metrics
- ✅ Health check endpoints

### Monitoring Setup
```bash
# View logs
tail -f logs/combined.log
tail -f logs/error.log

# Check server health
curl http://localhost:3001/health

# Monitor with PM2
pm2 monit
pm2 logs automateace
```

## 🚀 Performance Optimization

### Backend Optimizations
- ✅ Compression middleware
- ✅ Static file caching
- ✅ Database connection pooling
- ✅ Request timeout handling
- ✅ Memory usage monitoring
- ✅ Graceful shutdown handling

### Frontend Optimizations
- ✅ Code splitting
- ✅ Lazy loading
- ✅ Image optimization
- ✅ Bundle analysis
- ✅ Service worker caching

## 🔧 API Endpoints

### Public Endpoints
- `GET /health` - Health check
- `GET /api/portfolio` - Get portfolio projects
- `GET /api/services` - Get active services
- `POST /api/submit-inquiry` - Submit contact form

### Admin Endpoints
- `GET /admin` - Admin dashboard (requires token)
- `GET /api/submissions` - Get form submissions
- `GET /api/analytics` - Get analytics data

## 🛠️ Development

### Scripts
```bash
# Backend
npm run dev          # Start development server
npm start           # Start production server
npm test           # Run tests

# Frontend
npm start          # Start development server
npm run build      # Build for production
npm test           # Run tests
```

### Code Structure
```
automateace-main/
├── server.js          # Main server file
├── database.js        # Database connection
├── routes/
│   └── api.js        # API endpoints
├── middleware/
│   └── security.js   # Security middleware
├── utils/
│   └── logger.js     # Logging utilities
└── public/           # Static files

automate-react-main/
├── src/
│   ├── components/   # React components
│   ├── pages/        # Page components
│   ├── hooks/        # Custom hooks
│   ├── config/       # Configuration
│   └── utils/        # Utilities
└── public/           # Static assets
```

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL in .env
   - Verify database is running
   - Check network connectivity

2. **CORS Errors**
   - Verify ALLOWED_ORIGINS in .env
   - Check frontend API base URL

3. **Rate Limiting**
   - Check rate limit configuration
   - Monitor request frequency

4. **Memory Issues**
   - Monitor with `pm2 monit`
   - Check for memory leaks
   - Restart server if needed

### Debug Mode
```bash
# Enable debug logging
LOG_LEVEL=debug npm start

# Check logs
tail -f logs/combined.log
```

## 📈 Scaling Considerations

### Horizontal Scaling
- Use load balancer
- Implement session management
- Database read replicas
- CDN for static assets

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching layers
- Monitor performance metrics

## 🔄 Updates & Maintenance

### Regular Tasks
- ✅ Monitor logs for errors
- ✅ Check database performance
- ✅ Update dependencies
- ✅ Backup database
- ✅ Review security logs
- ✅ Performance monitoring

### Update Process
```bash
# Pull latest changes
git pull origin main

# Install dependencies
npm install

# Restart server
pm2 restart automateace

# Check health
curl http://localhost:3001/health
```

## 📞 Support

For technical support or questions:
- Email: automateaceofficial@gmail.com
- Documentation: [Add your docs URL]
- Issues: [Add your issue tracker URL]

---

**AutomateAce** - Smarter Workflows. Automated Futures. 🚀
