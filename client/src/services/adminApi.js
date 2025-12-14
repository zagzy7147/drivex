// client/src/services/adminApi.js
import apiClient from './apiClient.js';

// ---------------- CAR MANAGEMENT ----------------

export async function getAdminCars() {
  const res = await apiClient.get('/admin/cars');
  // รองรับหลายรูปแบบ response เผื่อ backend คืนไม่เหมือนกันเป๊ะ
  return res.data?.cars || res.data?.data?.cars || res.data || [];
}

export async function createAdminCar(payload) {
  const res = await apiClient.post('/admin/cars', payload);
  // พยายามดึง car จากหลาย ๆ key ถ้าไม่มีก็คืนทั้ง data ไปเลย
  return res.data?.car || res.data?.data?.car || res.data;
}

export async function updateAdminCar(id, payload) {
  const res = await apiClient.put(`/admin/cars/${id}`, payload);
  return res.data?.car || res.data?.data?.car || res.data;
}

export async function deleteAdminCar(id) {
  await apiClient.delete(`/admin/cars/${id}`);
  return true;
}

// ---------------- BOOKINGS (ใช้ใน tab การจองทั้งหมด) ----------------

export async function getAdminBookings() {
  const res = await apiClient.get('/admin/bookings');
  return res.data?.bookings || res.data?.data?.bookings || res.data || [];
}

export async function updateAdminBookingStatus(bookingId, payload) {
  const res = await apiClient.patch(`/admin/bookings/${bookingId}/status`, payload);
  return res.data?.booking || res.data?.data?.booking || res.data;
}

// ---------------- SALES SUMMARY (ใช้ใน tab สรุปยอดขาย) ----------------

export async function getSalesSummary() {
  const res = await apiClient.get('/admin/sales-summary');
  return res.data?.summary || res.data?.data?.summary || res.data || null;
}
