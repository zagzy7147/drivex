// src/services/bookings.service.js
import { ObjectId } from 'mongodb';
import { getCollection } from '../config/db.js';

const ACTIVE_BOOKING_STATUSES = [
  'pending_payment',
  'pending_approval',
  'approved',
  'completed',
  'waiting_refund',
];

function getBookingsCollection() {
  return getCollection('bookings');
}

function getCarsCollection() {
  return getCollection('cars');
}

/**
 * คำนวณจำนวนวัน (อย่างน้อย 1 วัน)
 */
function calculateTotalDays(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error('รูปแบบวันที่ไม่ถูกต้อง');
  }

  const diffMs = end.getTime() - start.getTime();
  let days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (days < 1) days = 1;

  return { start, end, totalDays: days };
}

/**
 * คำนวณราคา ตาม dailyRates และ paymentMethod
 */
function calculatePricing(dailyRates = {}, totalDays, paymentMethod) {
  // แปลง key เป็น string
  const rates = dailyRates || {};

  let basePrice = 0;

  if (rates[String(totalDays)]) {
    basePrice = rates[String(totalDays)];
  } else if (rates['1']) {
    basePrice = rates['1'] * totalDays;
  } else {
    throw new Error('ยังไม่ตั้งค่า dailyRates สำหรับรถคันนี้');
  }

  const depositAmount = 3000;
  const bookingFee = paymentMethod === 'pay_on_pickup' ? 1000 : 0;

  const totalAmount = basePrice + depositAmount;
  
  const amountToPayNow =
    paymentMethod === 'pay_full_now'
      ? totalAmount
      : depositAmount + bookingFee;

  return {
    basePrice,
    depositAmount,
    bookingFee,
    totalAmount,
    amountToPayNow,
  };
}

/**
 * สร้าง booking ใหม่
 */
export async function createBooking({
  userId,
  carId,
  startDate,
  endDate,
  paymentMethod,
  slipImageUrl,
  startTime,
  endTime,
}) {
  if (!ObjectId.isValid(carId)) {
    throw new Error('Car ID ไม่ถูกต้อง');
  }

  if (!['pay_on_pickup', 'pay_full_now'].includes(paymentMethod)) {
    throw new Error('วิธีชำระเงินไม่ถูกต้อง');
  }

  const { start, end, totalDays } = calculateTotalDays(startDate, endDate);

  const cars = getCarsCollection();
  const car = await cars.findOne({ _id: new ObjectId(carId) });

  if (!car) {
    throw new Error('ไม่พบรถที่ต้องการจอง');
  }

  const pricing = calculatePricing(car.dailyRates, totalDays, paymentMethod);

  const now = new Date();

  const bookings = getBookingsCollection();

  // ✅ เช็กชนวันของรถคันนี้ก่อน
  const conflict = await bookings.findOne({
    carId: car._id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    // ช่วงวันซ้อน: existing.start <= end && existing.end >= start
    startDate: { $lte: end },
    endDate: { $gte: start },
  });

  if (conflict) {
    throw new Error('ช่วงวันที่ที่เลือกถูกจองแล้วสำหรับรถคันนี้');
  }

  const hasSlip = !!slipImageUrl;

  const bookingDoc = {
    userId: new ObjectId(userId),
    carId: car._id,
    startDate: start,
    endDate: end,
    totalDays,

    startTime: startTime || null,
    endTime: endTime || null,

    paymentMethod, // pay_on_pickup / pay_full_now
    paymentStatus: hasSlip ? 'paid' : 'pending',
    status: hasSlip ? 'pending_approval' : 'pending_payment',

    slipImageUrl: hasSlip ? slipImageUrl : null,

    basePrice: pricing.basePrice,
    depositAmount: pricing.depositAmount,
    bookingFee: pricing.bookingFee,
    totalAmount: pricing.totalAmount,
    amountToPayNow: pricing.amountToPayNow,
    amountPaid: hasSlip ? pricing.amountToPayNow : 0,
    cancellationFee: 0,

    createdAt: now,
    updatedAt: now,
  };

  const result = await bookings.insertOne(bookingDoc);
  return { ...bookingDoc, _id: result.insertedId };
}


/**
 * ดึง booking ของ user ที่ login อยู่
 */
export async function getBookingsForUser(userId) {
  const bookings = getBookingsCollection();

  const list = await bookings
    .find({ userId: new ObjectId(userId) })
    .sort({ createdAt: -1 })
    .toArray();

  return list;
}

/**
 * ดึง booking รายตัว (เฉพาะของ user นั้น ๆ)
 */
export async function getBookingByIdForUser(bookingId, userId) {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error('Booking ID ไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();

  const booking = await bookings.findOne({
    _id: new ObjectId(bookingId),
    userId: new ObjectId(userId),
  });

  if (!booking) {
    throw new Error('ไม่พบการจองนี้');
  }

  return booking;
}

export async function updateBookingSlip({ bookingId, userId, slipImageUrl }) {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error('Booking ID ไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();
  const now = new Date();

  // 1) หา booking ของ user คนนั้นก่อน
  const existing = await bookings.findOne({
    _id: new ObjectId(bookingId),
    userId: new ObjectId(userId),
  });

  if (!existing) {
    throw new Error('ไม่พบการจองนี้');
  }

  // 2) เช็กสถานะ ว่าอนุญาตให้อัปโหลดสลิปไหม
  if (
    ['approved', 'completed', 'cancelled', 'waiting_refund'].includes(
      existing.status
    )
  ) {
    throw new Error('ไม่สามารถอัปโหลดสลิปในสถานะนี้ได้');
  }

  // 3) อัปเดต slip + สถานะ + amountPaid
  const result = await bookings.findOneAndUpdate(
    { _id: existing._id },
    {
      $set: {
        slipImageUrl,
        paymentStatus: 'paid',
        status: 'pending_approval',
        amountPaid: existing.amountToPayNow || 0,
        updatedAt: now,
      },
    },
    { returnDocument: 'after' }
  );

  return result.value;
}

export async function cancelBookingForUser({ bookingId, userId }) {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error('Booking ID ไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();
  const existing = await bookings.findOne({
    _id: new ObjectId(bookingId),
    userId: new ObjectId(userId),
  });

  if (!existing) {
    throw new Error('ไม่พบการจองนี้');
  }

  // ถ้าจบไปแล้ว / ยกเลิกไปแล้ว ยกเลิกซ้ำไม่ได้
  if (['completed', 'cancelled', 'waiting_refund'].includes(existing.status)) {
    throw new Error('ไม่สามารถยกเลิกการจองนี้ได้');
  }

  let newStatus = existing.status;

  if (existing.paymentStatus === 'pending') {
    // ยังไม่จ่าย → ยกเลิกตรง ๆ
    newStatus = 'cancelled';
  } else {
    // จ่ายแล้ว → รอคืนเงิน
    newStatus = 'waiting_refund';
  }

  const result = await bookings.findOneAndUpdate(
    { _id: existing._id },
    {
      $set: {
        status: newStatus,
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  return result.value;
}

// ดึง booking ทั้งหมด สำหรับ admin
export async function getAllBookingsForAdmin() {
  const bookings = getBookingsCollection();

  // join กับ user + car ให้ดูง่าย
  const pipeline = [
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'cars',
        localField: 'carId',
        foreignField: '_id',
        as: 'car',
      },
    },
    { $unwind: { path: '$car', preserveNullAndEmptyArrays: true } },
    {
      $sort: {
        createdAt: -1,
      },
    },
  ];

  const list = await bookings.aggregate(pipeline).toArray();
  return list;
}

// admin เปลี่ยนสถานะ booking + (option) paymentStatus
export async function updateBookingStatusAdmin({
  bookingId,
  status,
  paymentStatus,
}) {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error('Booking ID ไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();

  const update = {
    status,
    updatedAt: new Date(),
  };

  if (paymentStatus) {
    update.paymentStatus = paymentStatus;
  }

  const result = await bookings.findOneAndUpdate(
    { _id: new ObjectId(bookingId) },
    { $set: update },
    { returnDocument: 'after' }
  );

  if (!result.value) {
    throw new Error('ไม่พบการจองนี้');
  }

  return result.value;
}

export async function getBookedRangesForCar(carId) {
  if (!ObjectId.isValid(carId)) {
    throw new Error('Car ID ไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();

  // สถานะที่ถือว่ากินวันจริง
  const ACTIVE = [
    'pending_payment',
    'pending_approval',
    'approved',
    'completed',
    'waiting_refund'
  ];

  const results = await bookings
    .find({
      carId: new ObjectId(carId),
      status: { $in: ACTIVE }
    })
    .project({ startDate: 1, endDate: 1, _id: 0 })
    .toArray();

  return results.map((b) => ({
    startDate: b.startDate,
    endDate: b.endDate
  }));
}
