// src/middlewares/auth.middleware.js
import jwt from 'jsonwebtoken';
import { sendError } from '../utils/response.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

/**
 * ดึง token จาก header
 */
function getTokenFromHeader(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader) return null;

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * ใช้ใน route ที่ต้องการ login แล้ว
 */
export function requireAuth(req, res, next) {
  try {
    const token = getTokenFromHeader(req);
    if (!token) {
      return sendError(res, 'กรุณาเข้าสู่ระบบก่อน', 401);
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    req.user = {
      id: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (err) {
    console.error('Auth error:', err);
    return sendError(res, 'Token ไม่ถูกต้องหรือหมดอายุแล้ว', 401);
  }
}

/**
 * ใช้ใน route ที่เฉพาะ admin เท่านั้น
 */
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return sendError(res, 'กรุณาเข้าสู่ระบบก่อน', 401);
  }

  if (req.user.role !== 'admin') {
    return sendError(res, 'เฉพาะผู้ดูแลระบบเท่านั้น', 403);
  }

  next();
}
