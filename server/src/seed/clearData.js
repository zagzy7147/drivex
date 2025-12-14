// src/seed/clearData.js
import dotenv from 'dotenv';
import { connectDB, getCollection, closeDB } from '../config/db.js';

dotenv.config();

async function clearData() {
  try {
    await connectDB();

    const bookings = getCollection('bookings');
    const users = getCollection('users');
    const cars = getCollection('cars');
    const paymentSettings = getCollection('paymentSettings');

    // ลบ booking ทั้งหมด
    await bookings.deleteMany({});
    console.log('🧹 Cleared bookings collection');

    // ลบ user ที่ไม่ใช่ admin
    await users.deleteMany({ role: { $ne: 'admin' } });
    console.log('🧹 Cleared non-admin users');

    // ลบรถทั้งหมด (เดี๋ยวค่อย seed ใหม่)
    await cars.deleteMany({});
    console.log('🧹 Cleared cars collection');

    // ลบ setting การชำระเงิน (ถ้าอยากเริ่มใหม่)
    await paymentSettings.deleteMany({});
    console.log('🧹 Cleared paymentSettings collection');

    console.log('✅ Clear data completed.');
  } catch (err) {
    console.error('❌ Error while clearing data:', err);
  } finally {
    await closeDB();
  }
}

clearData();
