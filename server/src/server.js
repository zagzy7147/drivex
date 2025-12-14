// src/server.js
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // 1) ต่อ MongoDB ก่อน
    await connectDB();

    // 2) แล้วค่อยเริ่มฟัง port
    app.listen(PORT, () => {
      console.log(`🚗 DriveX backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
