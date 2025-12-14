// src/seed/seedAdmin.js
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { connectDB, getCollection, closeDB } from '../config/db.js';

dotenv.config();

async function seedAdmin() {
  try {
    await connectDB();
    const usersCollection = getCollection('users');

    const adminEmail = 'admin@drivex.com';
    const existingAdmin = await usersCollection.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log('ℹ️ Admin user already exists:', adminEmail);
      return;
    }

    const password = 'admin123'; // ไว้เปลี่ยนทีหลัง หรือบอกใน README
    const passwordHash = await bcrypt.hash(password, 10);

    const now = new Date();

    const adminUser = {
      email: adminEmail,
      passwordHash,
      fullName: 'DriveX Admin',
      phone: '0800000000',
      address: 'Bangkok, Thailand',
      role: 'admin',
      idCardImageUrl: null,
      drivingLicenseImageUrl: null,
      verificationStatus: 'verified',
      isBanned: false,
      createdAt: now,
      updatedAt: now,
    };

    const result = await usersCollection.insertOne(adminUser);
    console.log('✅ Admin user created with _id:', result.insertedId);
    console.log('   Login with:', adminEmail, '/', password);
  } catch (err) {
    console.error('❌ Error while seeding admin:', err);
  } finally {
    await closeDB();
  }
}

seedAdmin();
