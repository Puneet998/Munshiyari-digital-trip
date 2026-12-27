import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/authRoutes.js';
import participantRoutes from './routes/participantRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import itineraryRoutes from './routes/itineraryRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import touristRoutes from './routes/touristRoutes.js';
import responsibilityRoutes from './routes/responsibilityRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: [
      'https://munshiyari-digital-trip-cmhe.vercel.app',
      'https://munshiyari-digital-trip-rmhe.vercel.app',
      'https://munshiyari-digital-trip-3zmy.vercel.app',
      'http://localhost:5173',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-participant-mobile'],
  })
);
app.use(express.json({ limit: '2mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Munsiyari Retreat Connect 2026 API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/participants', participantRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/itinerary', itineraryRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/tourist-places', touristRoutes);
app.use('/api/responsibilities', responsibilityRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/vehicle', vehicleRoutes);

export default app;
