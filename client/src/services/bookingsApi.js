// src/services/bookingsApi.js
import apiClient from './apiClient.js';

/** ดึง booking ของ user ที่ login อยู่ */
export async function getMyBookings() {
  const res = await apiClient.get('/bookings/me');
  return res.data.data.bookings;
}

/** สร้าง booking ใหม่ (จากหน้า CarDetail) */
export async function createBooking({
  carId,
  startDate,
  endDate,
  paymentMethod,
  startTime,
  endTime,
  slipFile,
}) {
  const formData = new FormData();
  formData.append('carId', carId);
  formData.append('startDate', startDate);
  formData.append('endDate', endDate);
  formData.append('paymentMethod', paymentMethod);
  if (startTime) formData.append('startTime', startTime);
  if (endTime) formData.append('endTime', endTime);
  if (slipFile) {
    formData.append('slip', slipFile);
  }

  const res = await apiClient.post('/bookings', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return res.data.data.booking;
}

export async function uploadBookingSlip(bookingId, file) {
  const formData = new FormData();
  formData.append('slip', file);

  const res = await apiClient.patch(
    `/bookings/${bookingId}/slip`,
    formData,
  );

  // พยายามอ่าน booking กลับให้ได้
  return (
    res.data?.data?.booking ||
    res.data?.booking ||
    res.data
  );
}

export async function getCarBookedRanges(carId) {
  const res = await apiClient.get(`/bookings/car/${carId}/booked-ranges`);
  return res.data?.data?.ranges || [];
}


export async function cancelBooking(bookingId) {
  const res = await apiClient.patch(`/bookings/${bookingId}/cancel`);
  return res.data.data.booking;
}
