// src/services/cars.service.js
import { ObjectId } from 'mongodb';
import { getCollection } from '../config/db.js';

function getCarsCollection() {
  return getCollection('cars');
}

/**
 * ดึงรถทั้งหมด + filter
 */
export async function getCars(filters = {}) {
  const cars = getCarsCollection();

  const query = {};

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.brand) {
    query.brand = filters.brand;
  }

  if (filters.transmission) {
    query.transmission = filters.transmission;
  }

  if (filters.isAvailable !== undefined) {
    query.isAvailable = filters.isAvailable === 'true';
  }

  return cars.find(query).toArray();
}

/**
 * ดึงรถตาม id
 */
export async function getCarById(carId) {
  const cars = getCarsCollection();

  if (!ObjectId.isValid(carId)) {
    throw new Error('Car ID ไม่ถูกต้อง');
  }

  const car = await cars.findOne({ _id: new ObjectId(carId) });

  if (!car) {
    throw new Error('ไม่พบรถ');
  }

  return car;
}
