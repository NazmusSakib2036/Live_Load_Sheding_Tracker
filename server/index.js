require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');

const { sequelize } = require('./src/config/database');
const reportRoutes = require('./src/routes/reports');
const adminRoutes = require('./src/routes/admin');
const { initSocket } = require('./src/socket/socketHandler');
const { cleanupExpiredReports } = require('./src/utils/cleanup');

const app = express();
const httpServer = http.createServer(app);

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.set('trust proxy', 1);

// Global rate limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});
app.use(globalLimiter);

// Socket.io
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'] }
});

initSocket(io);
app.set('io', io);

// Routes
app.use('/api', reportRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connected');

    // sync: { alter: true } in dev to update columns automatically
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced');

    // Cleanup cron: every 5 minutes — expire old reports
    cron.schedule('*/5 * * * *', async () => {
      const count = await cleanupExpiredReports();
      if (count > 0) {
        console.log(`🧹 Cleaned ${count} expired reports`);
        // Emit updated stats after cleanup
        const { getActiveStats } = require('./src/utils/cleanup');
        const stats = await getActiveStats();
        io.emit('stats_update', stats);
      }
    });

    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Socket.io ready`);
      console.log(`🛡  Admin: POST /api/admin/login`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
