// src/app.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import healthRouter from './routes/health.routes.js';
import authRouter from './routes/auth.routes.js';
import carsRouter from './routes/cars.routes.js';
import bookingsRouter from './routes/bookings.routes.js'; 
import adminRouter from './routes/admin.routes.js';
import paymentSettingsRoutes from './routes/paymentSettings.routes.js';


dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware พื้นฐาน
app.use(
  cors({
    origin: '*', 
  })
);
app.use(express.json());

// ให้เสิร์ฟไฟล์ในโฟลเดอร์ /uploads เป็น static
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/cars', carsRouter);
app.use('/api/bookings', bookingsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/payment-settings', paymentSettingsRoutes);

app.get('/', (req, res) => {
  res.send('DriveX API is running 🚗');
});

export default app;
