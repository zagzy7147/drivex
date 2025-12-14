// src/services/carsApi.js
import apiClient from './apiClient.js';

export async function getCars(params = {}) {
  const res = await apiClient.get('/cars', { params });
  return res.data.data.cars;
}

export async function getCarById(id) {
  const res = await apiClient.get(`/cars/${id}`);
  return res.data.data.car;
}
