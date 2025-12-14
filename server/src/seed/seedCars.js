// src/seed/seedCars.js
import dotenv from 'dotenv';
import { connectDB, getCollection, closeDB } from '../config/db.js';

dotenv.config();

async function seedCars() {
  try {
    await connectDB();
    const carsCollection = getCollection('cars');

    const count = await carsCollection.countDocuments();
    if (count > 0) {
      console.log(`ℹ️ Cars collection already has ${count} documents. Skipping seeding.`);
      return;
    }

    const now = new Date();

    const cars = [
      {
        name: 'Toyota Yaris ATIV',
        brand: 'Toyota',
        model: 'Yaris ATIV',
        year: 2022,
        category: 'Sedan',
        transmission: 'Automatic',
        seats: 5,
        fuelType: 'Gasoline',
        plateNumber: 'กข-1234',
        images: [
          '/images/cars/yaris-ativ-1.jpg',
          '/images/cars/yaris-ativ-2.jpg',
        ],
        dailyRates: {
          '1': 1200,
          '3': 3300,
          '5': 5200,
          '30': 25000,
        },
        isAvailable: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Honda Civic 1.8 EL',
        brand: 'Honda',
        model: 'Civic',
        year: 2021,
        category: 'Sedan',
        transmission: 'Automatic',
        seats: 5,
        fuelType: 'Gasoline',
        plateNumber: 'ขก-5678',
        images: [
          '/images/cars/civic-1.jpg',
          '/images/cars/civic-2.jpg',
        ],
        dailyRates: {
          '1': 1500,
          '3': 4200,
          '5': 6500,
          '30': 30000,
        },
        isAvailable: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Mazda 2 Skyactiv',
        brand: 'Mazda',
        model: '2',
        year: 2020,
        category: 'Hatchback',
        transmission: 'Automatic',
        seats: 5,
        fuelType: 'Gasoline',
        plateNumber: 'งง-2468',
        images: [
          '/images/cars/mazda2-1.jpg',
        ],
        dailyRates: {
          '1': 1300,
          '3': 3600,
          '5': 5500,
          '30': 27000,
        },
        isAvailable: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Toyota Fortuner 2.4V',
        brand: 'Toyota',
        model: 'Fortuner',
        year: 2021,
        category: 'SUV',
        transmission: 'Automatic',
        seats: 7,
        fuelType: 'Diesel',
        plateNumber: 'ขฉ-7777',
        images: [
          '/images/cars/fortuner-1.jpg',
        ],
        dailyRates: {
          '1': 2500,
          '3': 7200,
          '5': 11000,
          '30': 45000,
        },
        isAvailable: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Isuzu D-Max Hi-Lander',
        brand: 'Isuzu',
        model: 'D-Max',
        year: 2019,
        category: 'Pickup',
        transmission: 'Manual',
        seats: 5,
        fuelType: 'Diesel',
        plateNumber: 'ผต-9999',
        images: [
          '/images/cars/dmax-1.jpg',
        ],
        dailyRates: {
          '1': 1800,
          '3': 5100,
          '5': 8000,
          '30': 38000,
        },
        isAvailable: true,
        createdAt: now,
        updatedAt: now,
      },
    ];

    const result = await carsCollection.insertMany(cars);
    console.log(`✅ Inserted ${result.insertedCount ?? cars.length} cars into collection.`);
  } catch (err) {
    console.error('❌ Error while seeding cars:', err);
  } finally {
    await closeDB();
  }
}

seedCars();
