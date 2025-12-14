// src/config/db.js
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || 'drivex';

if (!uri) {
  throw new Error('❌ MONGODB_URI is not defined in .env');
}

// ตัวแปรสำหรับเก็บ client/db ไว้ใช้ซ้ำ (singleton pattern)
let client;
let db;

/**
 * ใช้ฟังก์ชันนี้ตอนเริ่ม server
 * จะ connect แค่ครั้งเดียว แล้ว reuse connection เดิม
 */
export async function connectDB() {
  if (db) {
    // ถ้าเชื่อมแล้ว ก็คืน db เดิม
    return db;
  }

  client = new MongoClient(uri);

  try {
    await client.connect();
    db = client.db(dbName);
    console.log(`✅ Connected to MongoDB database: ${dbName}`);
    return db;
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB:', err);
    throw err;
  }
}

/**
 * ใช้ใน service/route ต่าง ๆ เพื่อเอา db มาใช้
 */
export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call connectDB() first.');
  }
  return db;
}

/**
 * helper ให้สะดวกขึ้น: getCollection('users') อะไรแบบนี้
 */
export function getCollection(name) {
  return getDb().collection(name);
}

/**
 * ถ้าวันหนึ่งอยากปิด connection (เช่น ตอนเขียน test) ก็เรียกได้
 */
export async function closeDB() {
  if (client) {
    await client.close();
    console.log('🔌 MongoDB connection closed');
  }
}
