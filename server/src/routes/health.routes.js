// src/routes/health.routes.js
import { Router } from 'express';
import { getDb } from '../config/db.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'DriveX API is healthy',
    time: new Date().toISOString(),
  });
});

router.get('/db', async (req, res) => {
  try {
    const db = getDb();
    // แค่ลองอ่านชื่อ collection ทั้งหมด (เฉย ๆ)
    const collections = await db.listCollections().toArray();

    res.json({
      success: true,
      message: 'MongoDB connection OK',
      database: db.databaseName,
      collections: collections.map((c) => c.name),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: 'MongoDB connection failed',
    });
  }
});

export default router;
