// src/routes/admin.routes.js
import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middlewares/auth.middleware.js';
import {
  adminGetCars,
  adminCreateCar,
  adminUpdateCar,
  adminDeleteCar,
  adminGetBookings,
  adminUpdateBookingStatus,
  adminGetSalesSummary,
  adminBanUser,
} from '../services/admin.service.js';
import {
  getAllBookingsForAdmin,
  updateBookingStatusAdmin,
} from '../services/bookings.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

const router = Router();

// GET /api/admin/bookings  →  ดูรายการจองทั้งหมด
router.get('/bookings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const bookings = await getAllBookingsForAdmin();
    return sendSuccess(res, { bookings });
  } catch (err) {
    console.error(err);
    return sendError(res, 'ไม่สามารถดึงรายการจองได้', 500);
  }
});

// PATCH /api/admin/bookings/:id/status  → เปลี่ยนสถานะ booking
router.patch(
  '/bookings/:id/status',
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const { status, paymentStatus } = req.body;
      if (!status) {
        return sendError(res, 'กรุณาระบุสถานะ', 400);
      }

      const booking = await updateBookingStatusAdmin({
        bookingId: req.params.id,
        status,
        paymentStatus,
      });

      return sendSuccess(res, { booking }, 'อัปเดตสถานะสำเร็จ');
    } catch (err) {
      console.error(err);
      return sendError(res, err.message || 'ไม่สามารถอัปเดตสถานะได้', 400);
    }
  }
);


// Middleware: ทุก endpoint ต้องเป็น admin
router.use(requireAuth, requireAdmin);

/**
 * ------- จัดการรถ -------
 */

// GET /api/admin/cars
router.get('/cars', async (req, res) => {
  try {
    const cars = await adminGetCars();
    return sendSuccess(res, { cars }, 'ดึงรายการรถสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงรายการรถได้');
  }
});

// POST /api/admin/cars
router.post('/cars', async (req, res) => {
  try {
    const car = await adminCreateCar(req.body);
    return sendSuccess(res, { car }, 'เพิ่มรถสำเร็จ', 201);
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถเพิ่มรถได้', 400);
  }
});

// PUT /api/admin/cars/:id
router.put('/cars/:id', async (req, res) => {
  try {
    const car = await adminUpdateCar(req.params.id, req.body);
    return sendSuccess(res, { car }, 'แก้ไขรถสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถแก้ไขรถได้', 400);
  }
});

// DELETE /api/admin/cars/:id
router.delete('/cars/:id', async (req, res) => {
  try {
    await adminDeleteCar(req.params.id);
    return sendSuccess(res, {}, 'ลบรถสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถลบรถได้', 400);
  }
});

/**
 * ------- จัดการ Booking -------
 */

// GET /api/admin/bookings?status=...
router.get('/bookings', async (req, res) => {
  try {
    const { status } = req.query;
    const bookings = await adminGetBookings({ status });
    return sendSuccess(res, { bookings }, 'ดึงรายการจองสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงรายการจองได้');
  }
});

// PATCH /api/admin/bookings/:id/status
router.patch('/bookings/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return sendError(res, 'กรุณาระบุสถานะใหม่', 400);
    }

    const booking = await adminUpdateBookingStatus(req.params.id, status);
    return sendSuccess(res, { booking }, 'อัปเดตสถานะการจองสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถอัปเดตสถานะการจองได้', 400);
  }
});

/**
 * ------- สรุปยอดขาย -------
 * GET /api/admin/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
 */
router.get('/summary', async (req, res) => {
  try {
    const { from, to } = req.query;
    const summary = await adminGetSalesSummary({ from, to });
    return sendSuccess(res, { summary }, 'ดึงสรุปยอดขายสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงสรุปยอดขายได้');
  }
});

/**
 * ------- Ban User -------
 * POST /api/admin/users/:id/ban
 */
router.post('/users/:id/ban', async (req, res) => {
  try {
    const user = await adminBanUser(req.params.id);
    return sendSuccess(res, { user }, 'ระงับผู้ใช้สำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถระงับผู้ใช้ได้', 400);
  }
});

export default router;
