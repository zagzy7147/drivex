// src/routes/bookings.routes.js
import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getBookedRangesForCar } from '../services/bookings.service.js';

import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';
import {
  createBooking,
  getBookingsForUser,
  getBookingByIdForUser,
  updateBookingSlip,
  cancelBookingForUser,
} from '../services/bookings.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

const router = Router();

// ตั้งค่า path สำหรับเก็บ slip
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'slips');

// ให้แน่ใจว่าโฟลเดอร์มีจริง
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    const safeName = baseName.replace(/\s+/g, '-');
    cb(null, `${Date.now()}-${safeName}${ext}`);
  },
});

const upload = multer({ storage });

router.post(
  '/',
  requireAuth,
  upload.single('slip'),
  async (req, res) => {
    try {
      const { carId, startDate, endDate, paymentMethod, startTime, endTime } = req.body;

      if (!carId || !startDate || !endDate || !paymentMethod) {
        return sendError(res, 'กรุณากรอกข้อมูลให้ครบ', 400);
      }

      let slipImageUrl = null;
      if (req.file) {
        // path สำหรับให้ frontend โหลด: /uploads/slips/xxxx.jpg
        slipImageUrl = `/uploads/slips/${req.file.filename}`;
      }

      const booking = await createBooking({
        userId: req.user.id,
        carId,
        startDate,
        endDate,
        paymentMethod,
        slipImageUrl,
        startTime,
        endTime,
      });

      return sendSuccess(
        res,
        { booking },
        'สร้างการจองสำเร็จ',
        201
      );
    } catch (err) {
      console.error(err);
      return sendError(res, err.message || 'ไม่สามารถสร้างการจองได้', 400);
    }
  }
);

/**
 * GET /api/bookings/me
 * ดู booking ของตัวเองทั้งหมด
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const bookings = await getBookingsForUser(req.user.id);
    return sendSuccess(res, { bookings }, 'ดึงรายการจองสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงรายการจองได้');
  }
});
router.patch('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const booking = await cancelBookingForUser({
      bookingId: req.params.id,
      userId: req.user.id,
    });

    return sendSuccess(res, { booking }, 'ยกเลิกการจองสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถยกเลิกการจองได้', 400);
  }
});

/**
 * GET /api/bookings/:id
 * ดูรายละเอียด booking ของตัวเอง
 */
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const booking = await getBookingByIdForUser(
      req.params.id,
      req.user.id
    );
    return sendSuccess(res, { booking }, 'ดึงรายละเอียดการจองสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงข้อมูลการจองได้', 404);
  }
});

router.get('/car/:carId/booked-ranges', async (req, res) => {
  try {
    const { carId } = req.params;
    const ranges = await getBookedRangesForCar(carId);
    return sendSuccess(res, { ranges });
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'โหลดช่วงวันที่ถูกจองไม่สำเร็จ', 400);
  }
});


/**
 * PATCH /api/bookings/:id/slip
 * อัปโหลดสลิปหลังจากจองเสร็จแล้ว
 */
router.patch(
  '/:id/slip',
  requireAuth,
  upload.single('slip'),
  async (req, res) => {
    try {
      if (!req.file) {
        return sendError(res, 'กรุณาแนบไฟล์สลิป', 400);
      }

      const slipImageUrl = `/uploads/slips/${req.file.filename}`;

      const booking = await updateBookingSlip({
        bookingId: req.params.id,
        userId: req.user.id,
        slipImageUrl,
      });

      return sendSuccess(res, { booking }, 'อัปโหลดสลิปสำเร็จ');
    } catch (err) {
      console.error(err);
      return sendError(res, err.message || 'ไม่สามารถอัปโหลดสลิปได้', 400);
    }
  }
);


export default router;
