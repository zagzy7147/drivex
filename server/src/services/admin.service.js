// src/services/admin.service.js
import { ObjectId } from 'mongodb';
import { getCollection } from '../config/db.js';

function getCarsCollection() {
  return getCollection('cars');
}

function getBookingsCollection() {
  return getCollection('bookings');
}

function getUsersCollection() {
  return getCollection('users');
}

/**
 * ------- จัดการรถ -------
 */

export async function adminGetCars() {
  const cars = getCarsCollection();
  return cars.find({}).sort({ createdAt: -1 }).toArray();
}

export async function adminCreateCar(carData) {
  const cars = getCarsCollection();
  const now = new Date();

  const doc = {
    name: carData.name,
    brand: carData.brand,
    model: carData.model,
    year: Number(carData.year) || null,
    category: carData.category || '',
    transmission: carData.transmission || '',
    seats: Number(carData.seats) || 5,
    fuelType: carData.fuelType || '',
    plateNumber: carData.plateNumber || '',
    images: carData.images || [],
    dailyRates: carData.dailyRates || {},
    isAvailable: carData.isAvailable ?? true,
    createdAt: now,
    updatedAt: now,
  };

  const result = await cars.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

export async function adminUpdateCar(carId, updateData) {
  if (!ObjectId.isValid(carId)) {
    throw new Error('Car ID ไม่ถูกต้อง');
  }

  const cars = getCarsCollection();
  const now = new Date();

  const updateDoc = {
    ...updateData,
    year: updateData.year ? Number(updateData.year) : undefined,
    seats: updateData.seats ? Number(updateData.seats) : undefined,
    updatedAt: now,
  };

  Object.keys(updateDoc).forEach((key) => {
    if (updateDoc[key] === undefined) delete updateDoc[key];
  });

  const result = await cars.findOneAndUpdate(
    { _id: new ObjectId(carId) },
    { $set: updateDoc },
    { returnDocument: 'after' },
  );

  if (!result.value) {
    throw new Error('ไม่พบรถที่ต้องการแก้ไข');
  }

  return result.value;
}

export async function adminDeleteCar(carId) {
  if (!ObjectId.isValid(carId)) {
    throw new Error('Car ID ไม่ถูกต้อง');
  }

  const cars = getCarsCollection();
  const result = await cars.deleteOne({ _id: new ObjectId(carId) });

  if (result.deletedCount === 0) {
    throw new Error('ไม่พบรถที่ต้องการลบ');
  }

  return true;
}

/**
 * ------- จัดการ booking -------
 */

export async function adminGetBookings(filter = {}) {
  const bookings = getBookingsCollection();

  const query = {};
  if (filter.status) {
    query.status = filter.status;
  }

  const list = await bookings
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();

  return list;
}

const ALLOWED_STATUSES = [
  'pending_payment',
  'pending_approval',
  'approved',
  'cancelled',
  'waiting_refund',
  'completed',
];

export async function adminUpdateBookingStatus(bookingId, status) {
  if (!ObjectId.isValid(bookingId)) {
    throw new Error('Booking ID ไม่ถูกต้อง');
  }

  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error('สถานะการจองไม่ถูกต้อง');
  }

  const bookings = getBookingsCollection();
  const now = new Date();

  const result = await bookings.findOneAndUpdate(
    { _id: new ObjectId(bookingId) },
    { $set: { status, updatedAt: now } },
    { returnDocument: 'after' },
  );

  if (!result.value) {
    throw new Error('ไม่พบการจองนี้');
  }

  return result.value;
}

/**
 * ------- สรุปยอดขาย -------
 */
export async function adminGetSalesSummary({ from, to }) {
  const bookings = getBookingsCollection();

  const match = {
    status: { $in: ['approved', 'completed'] },
  };

  if (from || to) {
    match.createdAt = {};
    if (from) {
      match.createdAt.$gte = new Date(from);
    }
    if (to) {
      match.createdAt.$lte = new Date(to);
    }
  }

  const pipeline = [
    { $match: match },
    {
      $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        totalBasePrice: { $sum: '$basePrice' },
        totalDeposit: { $sum: '$depositAmount' },
        totalBookingFee: { $sum: '$bookingFee' },
        totalAmount: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$amountPaid' },
      },
    },
  ];

  const [result] = await bookings.aggregate(pipeline).toArray();

  return (
    result || {
      totalBookings: 0,
      totalBasePrice: 0,
      totalDeposit: 0,
      totalBookingFee: 0,
      totalAmount: 0,
      totalPaid: 0,
    }
  );
}

/**
 * ------- Ban User (กรณี slip ปลอม) -------
 */
export async function adminBanUser(userId) {
  if (!ObjectId.isValid(userId)) {
    throw new Error('User ID ไม่ถูกต้อง');
  }

  const users = getUsersCollection();
  const now = new Date();

  const result = await users.findOneAndUpdate(
    { _id: new ObjectId(userId) },
    {
      $set: {
        isBanned: true,
        updatedAt: now,
      },
    },
    { returnDocument: 'after' },
  );

  if (!result.value) {
    throw new Error('ไม่พบผู้ใช้ที่ต้องการแบน');
  }

  return result.value;
}
