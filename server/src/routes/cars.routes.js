// src/routes/cars.routes.js
import { Router } from 'express';
import { getCars, getCarById } from '../services/cars.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

const router = Router();

/**
 * GET /api/cars
 * filter: category, brand, transmission
 */
router.get('/', async (req, res) => {
  try {
    const cars = await getCars(req.query);
    return sendSuccess(res, { cars }, 'ดึงข้อมูลรถสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงข้อมูลรถได้');
  }
});

/**
 * GET /api/cars/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const car = await getCarById(req.params.id);
    return sendSuccess(res, { car }, 'ดึงรายละเอียดรถสำเร็จ');
  } catch (err) {
    console.error(err);
    return sendError(res, err.message || 'ไม่สามารถดึงข้อมูลรถได้', 404);
  }
});

export default router;
