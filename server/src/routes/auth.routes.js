// src/routes/auth.routes.js
import { Router } from 'express';
import { registerUser, loginUser, getUserById } from '../services/auth.service.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';
import { sendSuccess, sendError } from '../utils/response.js';


const router = Router();

/**
 * สมัครสมาชิก
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password, fullName, phone, address } = req.body;

    if (!email || !password) {
      return sendError(res, 'กรุณากรอกอีเมลและรหัสผ่าน', 400);
    }

    const result = await registerUser({ email, password, fullName, phone, address });

    return sendSuccess(
      res,
      {
        user: result.user,
        token: result.token,
      },
      'สมัครสมาชิกสำเร็จ',
      201
    );
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'สมัครสมาชิกไม่สำเร็จ', 400);
  }
});

/**
 * ล็อกอิน
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 'กรุณากรอกอีเมลและรหัสผ่าน', 400);
    }

    const result = await loginUser({ email, password });

    return sendSuccess(
      res,
      {
        user: result.user,
        token: result.token,
      },
      'เข้าสู่ระบบสำเร็จ'
    );
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'เข้าสู่ระบบไม่สำเร็จ', 400);
  }
});

/**
 * ดึงข้อมูล user ที่ login อยู่ (/me)
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await getUserById(userId);

    return sendSuccess(res, { user }, 'ดึงข้อมูลผู้ใช้สำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงข้อมูลผู้ใช้ได้', 400);
  }
});

export default router;
