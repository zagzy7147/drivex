// src/services/auth.service.js
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { getCollection } from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_EXPIRES_IN = '7d'; // อยู่ได้ 7 วัน

function getUsersCollection() {
  return getCollection('users');
}

/**
 * สร้าง JWT token จาก user
 */
function generateToken(user) {
  const payload = {
    userId: user._id.toString(),
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * สมัครสมาชิกใหม่
 */
export async function registerUser({ email, password, fullName, phone, address }) {
  const users = getUsersCollection();

  // email เป็น lowercase เสมอ
  const normalizedEmail = email.toLowerCase();

  const existing = await users.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error('Email นี้ถูกใช้ไปแล้ว');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date();

  const newUser = {
    email: normalizedEmail,
    passwordHash,
    fullName: fullName || '',
    phone: phone || '',
    address: address || '',
    role: 'user',
    idCardImageUrl: null,
    drivingLicenseImageUrl: null,
    verificationStatus: 'pending',
    isBanned: false,
    createdAt: now,
    updatedAt: now,
  };

  const result = await users.insertOne(newUser);
  const createdUser = { ...newUser, _id: result.insertedId };

  const token = generateToken(createdUser);

  // ไม่ส่ง passwordHash กลับ
  delete createdUser.passwordHash;

  return {
    user: createdUser,
    token,
  };
}

/**
 * ล็อกอิน
 */
export async function loginUser({ email, password }) {
  const users = getUsersCollection();
  const normalizedEmail = email.toLowerCase();

  const user = await users.findOne({ email: normalizedEmail });

  if (!user) {
    throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }

  if (user.isBanned) {
    throw new Error('บัญชีนี้ถูกระงับการใช้งาน');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  }

  const token = generateToken(user);

  const safeUser = { ...user };
  delete safeUser.passwordHash;

  return {
    user: safeUser,
    token,
  };
}

/**
 * ดึงข้อมูล user จาก id (ใช้กับ /me)
 */
export async function getUserById(userId) {
  const users = getUsersCollection();

  const user = await users.findOne({ _id: new ObjectId(userId) }, { projection: { passwordHash: 0 } });

  if (!user) {
    throw new Error('ไม่พบผู้ใช้');
  }

  return user;
}
