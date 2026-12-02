import fs from 'fs';
import path from 'path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { checkDatabaseConnection } from './config/prisma';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { apiRateLimiter } from './middleware/rateLimit.middleware';
import { adminRouter, settingsRouter } from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import cmsRoutes from './routes/cms.routes';
import donorRoutes from './routes/donor.routes';
import { analyticsRouter, notificationRouter, reportRouter, supportRouter } from './routes/engagement.routes';
import hospitalRoutes from './routes/hospital.routes';
import {
  appointmentRouter,
  caseRouter,
  documentRouter,
  referralRouter,
  simulationRouter,
} from './routes/operations.routes';
import recipientRoutes from './routes/recipient.routes';
import { coordinatorRouter, doctorRouter, organCategoryRouter } from './routes/staff.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: [env.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use('/api', apiRateLimiter);

app.get('/api/v1/health', async (_req, res) => {
  const dbOk = await checkDatabaseConnection();
  return res.status(dbOk ? 200 : 503).json({
    success: dbOk,
    service: 'LifeBridge Organ Donor Management API',
    version: '1.0.0',
    database: dbOk ? 'connected' : 'disconnected',
    demoMode: env.DEMO_MODE,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/donors', donorRoutes);
app.use('/api/v1/recipients', recipientRoutes);
app.use('/api/v1/hospitals', hospitalRoutes);
app.use('/api/v1/doctors', doctorRouter);
app.use('/api/v1/coordinators', coordinatorRouter);
app.use('/api/v1/organ-categories', organCategoryRouter);
app.use('/api/v1/cases', caseRouter);
app.use('/api/v1/appointments', appointmentRouter);
app.use('/api/v1/referrals', referralRouter);
app.use('/api/v1/simulations', simulationRouter);
app.use('/api/v1/documents', documentRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/cms', cmsRoutes);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/reports', reportRouter);
app.use('/api/v1/support', supportRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/settings', settingsRouter);

// Serve built React SPA when running standalone Node server outside Vercel
const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
