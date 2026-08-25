import express from 'express';
import cors from 'cors';
import path from 'path';
import { config } from './config/index.js';
import apiRoutes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

// Middlewares
// Allow requests from: Electron file:// protocol (origin: null), local dev (localhost:5173)
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (Electron app loads via file://, sending null origin)
    // Also allow localhost:5173 for development
    if (!origin || origin === 'null' || origin === config.corsOrigin || origin === 'http://localhost:5173') {
      callback(null, true);
    } else {
      callback(null, true); // In production offline app, allow all origins since it's local-only
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static assets (measurement images, receipts, shop assets)
app.use('/assets', express.static(path.join(process.cwd(), 'assets')));

// Mount API routes under /api
app.use('/api', apiRoutes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);
