import express from 'express';
import multer from 'multer';
import path from 'path';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';
import {
  getPaymentSettings,
  upsertPaymentSettings,
} from '../services/paymentSettings.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/payments',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `qr-${Date.now()}${ext}`);
  },
});

const upload = multer({ storage });

/** GET: ดึงข้อมูล QR payment */
router.get('/', async (req, res) => {
  try {
    const settings = await getPaymentSettings();
    return sendSuccess(res, { settings });
  } catch (err) {
    return sendError(res, 'โหลดข้อมูลการชำระเงินไม่สำเร็จ');
  }
});

/** POST/PUT: admin อัปเดต QR payment */
router.put(
  '/',
  requireAuth,
  requireAdmin,
  upload.single('qr'),
  async (req, res) => {
    try {
      const { bankName, accountName } = req.body;

      if (!bankName || !accountName) {
        return sendError(res, 'กรุณากรอกชื่อธนาคารและชื่อบัญชี', 400);
      }

      const qrImageUrl = req.file
        ? `/uploads/payments/${req.file.filename}`
        : undefined;

      const updated = await upsertPaymentSettings({
        bankName,
        accountName,
        qrImageUrl,
      });

      return sendSuccess(res, { settings: updated }, 'อัปเดตข้อมูลการชำระเงินสำเร็จ');
    } catch (err) {
      console.error(err);
      return sendError(res, 'อัปเดตข้อมูลไม่สำเร็จ');
    }
  }
);

export default router;
