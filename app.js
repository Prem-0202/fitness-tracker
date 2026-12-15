require('dotenv').config();
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB, checkDBHealth } = require('./config/prisma');

const startServer = async () => {
  const app = express();

  const conn = await connectDB();
  if (!conn) {
    console.error('❌ Could not connect to database via Prisma. Exiting...');
    process.exit(1);
  }

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: false, limit: '10mb' }));
  app.use(cors());

  const reactAppDir = path.join(__dirname, 'public', 'react-app');
  const reactIndexPath = path.join(reactAppDir, 'index.html');

  // API Routes
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/users', require('./routes/users'));
  app.use('/api/workouts', require('./routes/workouts'));
  app.use('/api/nutrition', require('./routes/nutrition'));
  app.use('/api/hydration', require('./routes/hydration'));
  app.use('/api/progress', require('./routes/progress'));

  app.get('/health', async (req, res) => {
    const isHealthy = await checkDBHealth();
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      message: isHealthy ? 'Server is healthy' : 'Database unavailable',
      database: isHealthy ? 'connected' : 'disconnected',
      orm: 'prisma',
      timestamp: new Date().toISOString()
    });
  });

  // Serve built React app in production (primary UI)
  if (fs.existsSync(reactAppDir)) {
    app.use(express.static(reactAppDir));
  }

  // Fallback static files from /public (excluding legacy index.html overriding React root when built)
  app.use(express.static(path.join(__dirname, 'public'), { index: false }));

  // SPA Catch-all: serve React index.html for all client-side routes
  app.use((req, res) => {
    if (req.originalUrl.startsWith('/api')) {
      return res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`
      });
    }

    if (fs.existsSync(reactIndexPath)) {
      return res.sendFile(reactIndexPath);
    }

    return res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  app.use((error, req, res, next) => {
    console.error('Server Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  });

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`✅ Health check: http://localhost:${PORT}/health`);
    console.log(`✅ API Base: http://localhost:${PORT}/api`);
  });
};

startServer().catch(err => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
