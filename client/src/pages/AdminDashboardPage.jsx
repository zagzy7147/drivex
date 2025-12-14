// src/pages/AdminDashboardPage.jsx
import React, { useEffect, useState } from 'react';
import {
  getAdminCars,
  createAdminCar,
  updateAdminCar,
  deleteAdminCar,
  getAdminBookings,
  updateAdminBookingStatus,
} from '../services/adminApi.js';

const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';

const STATUS_LABEL = {
  pending_payment: 'รอชำระเงิน',
  pending_approval: 'รออนุมัติ',
  approved: 'อนุมัติแล้ว',
  completed: 'สำเร็จ',
  cancelled: 'ยกเลิก',
  waiting_refund: 'รอคืนเงิน',
};

const PAYMENT_STATUS_LABEL = {
  pending: 'ยังไม่ชำระ',
  paid: 'ชำระแล้ว',
  refunded: 'คืนเงินแล้ว',
};

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMoney(v) {
  if (v === null || v === undefined) return '-';
  const n = Number(v);
  if (Number.isNaN(n)) return '-';
  return `${n.toLocaleString()} ฿`;
}
function computeSalesSummary(bookings) {
  if (!Array.isArray(bookings) || bookings.length === 0) {
    return null;
  }

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();

  let totalBookings = bookings.length;
  let totalCompleted = 0;
  let totalCancelled = 0;
  let paidCount = 0;
  let totalRevenue = 0;
  let revenueToday = 0;
  let revenueThisMonth = 0;

  const byStatus = {};
  const byPaymentMethod = {
    pay_full_now: 0,
    pay_on_pickup: 0,
  };

  for (const b of bookings) {
    if (!b) continue;

    // -------- สถานะการจอง --------
    const status = b.status || 'unknown';
    byStatus[status] = (byStatus[status] || 0) + 1;

    if (status === 'completed') totalCompleted += 1;
    if (status === 'cancelled') totalCancelled += 1;

    // -------- วิธีชำระเงิน --------
    const pm = b.paymentMethod;
    if (pm === 'pay_full_now') byPaymentMethod.pay_full_now += 1;
    if (pm === 'pay_on_pickup') byPaymentMethod.pay_on_pickup += 1;

    // -------- รายได้ (นับเฉพาะที่จ่ายแล้ว / คืนเงินแล้ว) --------
    if (b.paymentStatus !== 'paid' && b.paymentStatus !== 'refunded') {
      continue;
    }

    const amount = Number(b.amountPaid || b.totalAmount || 0) || 0;
    paidCount += 1;
    totalRevenue += amount;

    const paidAtStr = b.paidAt || b.updatedAt || b.createdAt;
    if (!paidAtStr) continue;

    const paidAt = new Date(paidAtStr);
    if (Number.isNaN(paidAt.getTime())) continue;

    // วันนี้
    if (paidAt >= startOfToday) {
      revenueToday += amount;
    }

    // เดือนนี้
    if (
      paidAt.getMonth() === thisMonth &&
      paidAt.getFullYear() === thisYear
    ) {
      revenueThisMonth += amount;
    }
  }

  return {
    totalBookings,
    totalCompleted,
    totalCancelled,
    paidCount,
    totalRevenue,
    revenueToday,
    revenueThisMonth,
    byStatus,
    byPaymentMethod,
  };
}

function initCarForm() {
  return {
    name: '',
    brand: '',
    model: '',
    year: '',
    category: '',
    transmission: '',
    seats: 5,
    fuelType: '',
    plateNumber: '',
    imageUrl: '',
    rate1: '',
    rate3: '',
    rate5: '',
    rate30: '',
  };
}

// ตัวเลขวิ่งแบบนุ่ม ๆ ใช้ requestAnimationFrame
function AnimatedNumber({ value, prefix = '', suffix = '', duration = 800 }) {
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    const target = Number(value) || 0;
    let start = 0;
    let frameId;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3); // ease-out

      const current = Math.round(start + (target - start) * easeOut);
      setDisplay(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [value, duration]);

  const formatted = Number.isFinite(display)
    ? display.toLocaleString()
    : '-';

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

function MiniBarChart({ data }) {
  if (!Array.isArray(data) || data.length === 0) return null;

  const max = data.reduce(
    (m, item) => (item.value > m ? item.value : m),
    0
  );
  if (max <= 0) {
    return <p className="text-muted">ยังไม่มียอดขายเพียงพอสำหรับกราฟ</p>;
  }

  return (
    <div className="mini-chart">
      {data.map((item) => {
        const height = (item.value / max) * 100;
        return (
          <div key={item.label} className="mini-chart-bar-wrap">
            <div
              className="mini-chart-bar"
              style={{ height: `${height}%` }}
              title={`${item.label}: ${item.value.toLocaleString()} ฿`}
            >
              <span className="mini-chart-bar-value">
                {item.value.toLocaleString()}
              </span>
            </div>
            <div className="mini-chart-bar-label">{item.label}</div>
          </div>
        );
      })}
    </div>
  );
}


function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === 'undefined') return 'cars';
    return localStorage.getItem('adminActiveTab') || 'cars';
  });
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      localStorage.setItem('adminActiveTab', tab);
    }
  };

  // cars
  const [cars, setCars] = useState([]);
  const [carsLoading, setCarsLoading] = useState(true);
  const [carsError, setCarsError] = useState('');
  const [editingCar, setEditingCar] = useState(null);
  const [carForm, setCarForm] = useState(initCarForm());
  const [savingCar, setSavingCar] = useState(false);

  // bookings
  const [bookings, setBookings] = useState([]);
  const [bookingsError, setBookingsError] = useState('');
  const [bookingActionId, setBookingActionId] = useState(null);

  // summary
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    if (activeTab === 'summary') {
      setSummary(computeSalesSummary(bookings));
    }
  }, [activeTab, bookings]);

  useEffect(() => {
    if (activeTab === 'cars') {
      loadCars();
    } else if (activeTab === 'bookings' || activeTab === 'summary') {
      // สรุปยอดขายก็ต้องใช้ข้อมูลการจองเหมือนกัน
      loadBookings();
    }
  }, [activeTab]);


  async function loadCars() {
    setCarsLoading(true);
    setCarsError('');
    try {
      const data = await getAdminCars();
      setCars(data || []);
    } catch (err) {
      console.error(err);
      setCarsError('โหลดรายการรถไม่สำเร็จ');
    } finally {
      setCarsLoading(false);
    }
  }

  async function loadBookings() {
    try {
      setBookingsError('');
      const data = await getAdminBookings();
      setBookings(data || []);
    } catch (err) {
      console.error(err);
      setBookingsError('โหลดรายการจองไม่สำเร็จ');
    }
  }

  const handleCarFormChange = (e) => {
    const { name, value } = e.target;
    setCarForm((f) => ({ ...f, [name]: value }));
  };

  const onCreateCarClick = () => {
    setEditingCar(null);
    setCarForm(initCarForm());
  };

  const onEditCarClick = (car) => {
    setEditingCar(car);
    setCarForm({
      name: car.name || '',
      brand: car.brand || '',
      model: car.model || '',
      year: car.year || '',
      category: car.category || '',
      transmission: car.transmission || '',
      seats: car.seats || 5,
      fuelType: car.fuelType || '',
      plateNumber: car.plateNumber || '',
      imageUrl: car.images?.[0] || '',
      rate1: car.dailyRates?.['1'] || '',
      rate3: car.dailyRates?.['3'] || '',
      rate5: car.dailyRates?.['5'] || '',
      rate30: car.dailyRates?.['30'] || '',
    });
  };

  const onDeleteCarClick = async (car) => {
    if (!window.confirm(`ต้องการลบรถคันนี้จริงหรือไม่?\n${car.name}`)) return;
    try {
      await deleteAdminCar(car._id);
      setCars((prev) => prev.filter((c) => c._id !== car._id));
    } catch (err) {
      console.error(err);
      alert('ลบรถไม่สำเร็จ');
    }
  };

  const handleCarFormSubmit = async (e) => {
    e.preventDefault();
    setSavingCar(true);

    const payload = {
      name: carForm.name,
      brand: carForm.brand,
      model: carForm.model,
      year: carForm.year ? Number(carForm.year) : undefined,
      category: carForm.category,
      transmission: carForm.transmission,
      seats: carForm.seats ? Number(carForm.seats) : 5,
      fuelType: carForm.fuelType,
      plateNumber: carForm.plateNumber,
      images: carForm.imageUrl ? [carForm.imageUrl] : [],
      dailyRates: {
        ...(carForm.rate1 && { '1': Number(carForm.rate1) }),
        ...(carForm.rate3 && { '3': Number(carForm.rate3) }),
        ...(carForm.rate5 && { '5': Number(carForm.rate5) }),
        ...(carForm.rate30 && { '30': Number(carForm.rate30) }),
      },
    };

    try {
      if (editingCar) {
        const updated = await updateAdminCar(editingCar._id, payload);

        const safeUpdated =
          updated && updated._id ? updated : { ...editingCar, ...payload };

        setCars((prev) =>
          prev.map((c) => (c._id === editingCar._id ? safeUpdated : c)),
        );
      } else {
        const created = await createAdminCar(payload);
        setCars((prev) => [created, ...prev]);
      }

      setEditingCar(null);
      setCarForm(initCarForm());
    } catch (err) {
      console.error('save car error:', err);
      const msg = err?.response?.data?.message;

      if (msg && msg.includes('ไม่พบรถที่ต้องการแก้ไข')) {
        // แค่ log ไว้ใน console เฉย ๆ
        console.warn('Backend ตอบว่าไม่พบรถ แต่ UI อาจอัปเดตแล้ว:', msg);
        return;
      }

      alert(msg || 'บันทึกข้อมูลรถไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSavingCar(false);
    }
  };

  const handleAdminBookingAction = async (booking, action) => {
    setBookingsError('');

    const payload = {};
    let confirmText = '';

    if (action === 'approve') {
      payload.status = 'approved';
      confirmText = 'ยืนยันการอนุมัติการจองนี้หรือไม่?';
    } else if (action === 'complete') {
      payload.status = 'completed';
      confirmText = 'ยืนยันว่าการเช่านี้เสร็จสิ้นแล้วหรือไม่?';
    } else if (action === 'refund_done') {
      payload.status = 'cancelled';
      payload.paymentStatus = 'refunded';
      confirmText =
        'ยืนยันว่าคืนเงินให้ลูกค้าเรียบร้อยแล้ว และปิดการจองนี้หรือไม่?';
    } else if (action === 'cancel_fake') {
      payload.status = 'cancelled';
      payload.paymentStatus = 'pending';
      confirmText =
        'พบสลิปไม่ถูกต้อง ยืนยันการยกเลิกการจองนี้หรือไม่?';
    } else {
      return;
    }

    if (!window.confirm(confirmText)) return;

    setBookingActionId(booking._id);

    try {
      // 1) ยิง API ไปอัปเดตใน DB
      await updateAdminBookingStatus(booking._id, payload);

      // 2) ถ้า success → โหลดรายการจองใหม่
      await loadBookings();
    } catch (err) {
      console.error('admin update booking error:', err);
      const msg = err?.response?.data?.message;

      // ไม่ว่าจะ error อะไร เราจะดึงรายการจองล่าสุดมาเช็คอีกที
      try {
        await loadBookings();
      } catch (e) {
        console.error('reload bookings after error failed:', e);
      }

      // ถ้าเป็นข้อความ "ไม่พบการจองนี้" ที่เคยโผล่ แต่จริง ๆ ทำงานได้
      // เราเลือกไม่โชว์ error นี้ให้ admin งง
      if (msg && msg.includes('ไม่พบการจองนี้')) {
        console.warn('Ignore not-found message, UI synced from reload.');
      } else {
        setBookingsError(msg || 'ไม่สามารถอัปเดตสถานะการจองได้');
      }
    } finally {
      setBookingActionId(null);
    }
  };

  return (
    <div className="page-container admin-page">
      <div className="admin-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>จัดการรถ, ตรวจสอบการจอง และดูสรุปยอดขาย</p>
        </div>
      </div>

      {/* TAB */}
      <div className="admin-tabs">
        <button
          className={`admin-tab ${activeTab === 'cars' ? 'active' : ''}`}
          onClick={() => handleTabChange('cars')}
        >
          รถให้เช่า
        </button>
        <button
          className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => handleTabChange('bookings')}
        >
          การจองทั้งหมด
        </button>
        <button
          className={`admin-tab ${activeTab === 'summary' ? 'active' : ''}`}
          onClick={() => handleTabChange('summary')}
        >
          สรุปยอดขาย
        </button>
      </div>

      {/* TAB: CARS */}
      {activeTab === 'cars' && (
        <section className="admin-section">
          <div className="admin-section-header">
            <h2>รถให้เช่า</h2>
            <button className="btn btn-primary" onClick={onCreateCarClick}>
              + เพิ่มรถใหม่
            </button>
          </div>

          <div className="admin-layout">
            <div className="admin-cars-list">
              {carsLoading && <p>กำลังโหลดรายการรถ...</p>}
              {carsError && <p className="error-text">{carsError}</p>}

              {!carsLoading && !carsError && cars.length === 0 && (
                <p className="text-muted">ยังไม่มีรถในระบบ</p>
              )}

              {!carsLoading && !carsError && cars.length > 0 && (
                <div className="admin-cars-table">
                  <div className="admin-cars-table-head">
                    <span>ชื่อรถ</span>
                    <span>ประเภท</span>
                    <span>เกียร์</span>
                    <span>ราคาเริ่มต้น</span>
                    <span>จัดการ</span>
                  </div>
                  {cars.map((car) => (
                    <div key={car._id} className="admin-cars-table-row">
                      <span>
                        <strong>{car.name}</strong>
                        <br />
                        <small className="text-muted">
                          {car.brand} • {car.model} • {car.year || 'ไม่ระบุปี'}
                        </small>
                      </span>
                      <span>{car.category || '-'}</span>
                      <span>{car.transmission || '-'}</span>
                      <span>
                        {car.dailyRates?.['1']
                          ? `${car.dailyRates['1']} ฿ / วัน`
                          : '-'}
                      </span>
                      <span className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => onEditCarClick(car)}
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-danger"
                          onClick={() => onDeleteCarClick(car)}
                        >
                          ลบ
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-car-form-card">
              <h3>{editingCar ? 'แก้ไขข้อมูลรถ' : 'เพิ่มรถใหม่'}</h3>
              <form onSubmit={handleCarFormSubmit} className="admin-car-form">
                <div className="form-grid-2">
                  <label>
                    ชื่อรถ *
                    <input
                      name="name"
                      value={carForm.name}
                      onChange={handleCarFormChange}
                      required
                    />
                  </label>
                  <label>
                    ยี่ห้อ *
                    <input
                      name="brand"
                      value={carForm.brand}
                      onChange={handleCarFormChange}
                      required
                    />
                  </label>
                  <label>
                    รุ่น
                    <input
                      name="model"
                      value={carForm.model}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    ปี
                    <input
                      name="year"
                      type="number"
                      value={carForm.year}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    ประเภท (Sedan, SUV, ฯลฯ)
                    <input
                      name="category"
                      value={carForm.category}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    เกียร์
                    <select
                      name="transmission"
                      value={carForm.transmission}
                      onChange={handleCarFormChange}
                      required
                    >
                      <option value="">-- เลือกประเภทเกียร์ --</option>
                      <option value="Automatic">Automatic</option>
                      <option value="Manual">Manual</option>
                    </select>
                  </label>
                  <label>
                    จำนวนที่นั่ง
                    <input
                      name="seats"
                      type="number"
                      value={carForm.seats}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    เชื้อเพลิง
                    <input
                      name="fuelType"
                      value={carForm.fuelType}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    ทะเบียนรถ
                    <input
                      name="plateNumber"
                      value={carForm.plateNumber}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    รูป (URL ชั่วคราว)
                    <input
                      name="imageUrl"
                      value={carForm.imageUrl}
                      onChange={handleCarFormChange}
                      placeholder="https://..."
                    />
                  </label>
                </div>

                <hr className="divider" />

                <p
                  className="text-muted"
                  style={{ marginBottom: '0.4rem' }}
                >
                  ราคาต่อช่วงวัน (บาท)
                </p>
                <div className="form-grid-4">
                  <label>
                    1 วัน
                    <input
                      name="rate1"
                      type="number"
                      value={carForm.rate1}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    3 วัน
                    <input
                      name="rate3"
                      type="number"
                      value={carForm.rate3}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    5 วัน
                    <input
                      name="rate5"
                      type="number"
                      value={carForm.rate5}
                      onChange={handleCarFormChange}
                    />
                  </label>
                  <label>
                    30 วัน
                    <input
                      name="rate30"
                      type="number"
                      value={carForm.rate30}
                      onChange={handleCarFormChange}
                    />
                  </label>
                </div>

                <div className="admin-car-form-actions">
                  {editingCar && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => {
                        setEditingCar(null);
                        setCarForm(initCarForm());
                      }}
                    >
                      ยกเลิกแก้ไข
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={savingCar}
                  >
                    {savingCar
                      ? 'กำลังบันทึก...'
                      : editingCar
                      ? 'บันทึกการแก้ไข'
                      : 'เพิ่มรถ'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* TAB: BOOKINGS */}
      {activeTab === 'bookings' && (
        <section className="admin-section">
          <div className="admin-section-header">
            <h2>การจองทั้งหมด</h2>
            <button
              type="button"
              className="btn btn-outline"
              onClick={loadBookings}
            >
              รีเฟรช
            </button>
          </div>

          {bookingsError && (
            <p className="error-text" style={{ marginBottom: '0.5rem' }}>
              {bookingsError}
            </p>
          )}

          {bookings.length === 0 && !bookingsError && (
            <p className="text-muted">ยังไม่มีการจองในระบบ</p>
          )}

          {bookings.length > 0 && (
            <div className="admin-bookings-grid">
              {bookings.map((b) => {
                if (!b) return null;

                const code = b._id?.slice(-6) || '';
                const createdStr = formatDate(b.createdAt);
                const startStr = formatDate(b.startDate);
                const endStr = formatDate(b.endDate);

                const userName =
                  b.user?.fullName || b.user?.name || '-';
                const userEmail = b.user?.email || '-';
                const userPhone = b.user?.phone || '-';

                const carName =
                  b.car?.name ||
                  [b.car?.brand, b.car?.model]
                    .filter(Boolean)
                    .join(' ') ||
                  '-';

                const slipUrl = b.slipImageUrl
                  ? `${API_ORIGIN}${b.slipImageUrl}`
                  : null;

                const canApprove =
                  b.status === 'pending_approval' &&
                  b.paymentStatus === 'paid';
                const canComplete = b.status === 'approved';
                const canRefundDone =
                  b.status === 'waiting_refund' &&
                  b.paymentStatus === 'paid';
                const canCancelFake =
                  b.paymentStatus === 'paid' &&
                  ['pending_approval', 'approved'].includes(
                    b.status,
                  );

                return (
                  <div className="admin-booking-card" key={b._id}>
                    <div className="admin-booking-header">
                      <div>
                        <span className="booking-code">
                          Booking #{code}
                        </span>
                        <div className="booking-meta">
                          <span>สร้างเมื่อ: {createdStr}</span>
                        </div>
                      </div>
                      <div className="booking-header-status">
                        <span className="status-pill">
                          {STATUS_LABEL[b.status] || b.status}
                        </span>
                        <span className="payment-pill">
                          {PAYMENT_STATUS_LABEL[b.paymentStatus] ||
                            b.paymentStatus}
                        </span>
                      </div>
                    </div>

                    <div className="admin-booking-body">
                      <div className="admin-booking-row">
                        <div>
                          <div className="booking-label">ลูกค้า</div>
                          <div className="booking-value">
                            {userName}
                            <div className="booking-subvalue">
                              {userEmail}
                              {userPhone !== '-' && ` • ${userPhone}`}
                            </div>
                          </div>
                        </div>
                        <div>
                          <div className="booking-label">รถ</div>
                          <div className="booking-value">{carName}</div>
                        </div>
                      </div>

                      <div className="admin-booking-row">
                        <div>
                          <div className="booking-label">
                            ช่วงเวลาเช่า
                          </div>
                          <div className="booking-value">
                            {startStr} {b.startTime || ''} - {endStr}{' '}
                            {b.endTime || ''}
                          </div>
                        </div>
                        <div>
                          <div className="booking-label">
                            วิธีชำระเงิน
                          </div>
                          <div className="booking-value">
                            {b.paymentMethod === 'pay_full_now'
                              ? 'ชำระเต็มตอนนี้'
                              : 'ชำระตอนรับรถ'}
                          </div>
                        </div>
                      </div>

                      <div className="admin-booking-row">
                        <div>
                          <div className="booking-label">
                            ยอดรวมทั้งหมด
                          </div>
                          <div className="booking-value">
                            {formatMoney(b.totalAmount)}
                          </div>
                        </div>
                        <div>
                          <div className="booking-label">
                            ยอดที่ต้องชำระในขั้นตอนนี้
                          </div>
                          <div className="booking-value">
                            {formatMoney(b.amountToPayNow)}
                          </div>
                        </div>
                        <div>
                          <div className="booking-label">
                            ยอดที่ชำระแล้ว
                          </div>
                          <div className="booking-value">
                            {formatMoney(b.amountPaid)}
                          </div>
                        </div>
                      </div>

                      <div className="admin-booking-footer">
                        <div className="admin-slip-area">
                          <div className="booking-label">
                            สลิปการชำระเงิน
                          </div>
                          {slipUrl ? (
                            <div className="booking-slip-preview">
                              <a
                                href={slipUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <img
                                  src={slipUrl}
                                  alt="สลิปโอนเงิน"
                                />
                              </a>
                              <span className="text-muted small">
                                คลิกรูปเพื่อเปิดดูขนาดเต็ม
                              </span>
                            </div>
                          ) : (
                            <div className="booking-value text-muted small">
                              ยังไม่มีสลิป
                            </div>
                          )}
                        </div>

                        <div className="admin-booking-actions">
                          {canApprove && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              disabled={bookingActionId === b._id}
                              onClick={() =>
                                handleAdminBookingAction(
                                  b,
                                  'approve',
                                )
                              }
                            >
                              {bookingActionId === b._id
                                ? 'กำลังอนุมัติ...'
                                : 'อนุมัติ'}
                            </button>
                          )}

                          {canComplete && (
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={bookingActionId === b._id}
                              onClick={() =>
                                handleAdminBookingAction(
                                  b,
                                  'complete',
                                )
                              }
                            >
                              {bookingActionId === b._id
                                ? 'กำลังบันทึก...'
                                : 'ทำรายการเสร็จสิ้น'}
                            </button>
                          )}

                          {canRefundDone && (
                            <button
                              type="button"
                              className="btn btn-outline btn-xs"
                              disabled={bookingActionId === b._id}
                              onClick={() =>
                                handleAdminBookingAction(
                                  b,
                                  'refund_done',
                                )
                              }
                            >
                              {bookingActionId === b._id
                                ? 'กำลังบันทึก...'
                                : 'คืนเงินแล้ว'}
                            </button>
                          )}

                          {canCancelFake && (
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              disabled={bookingActionId === b._id}
                              onClick={() =>
                                handleAdminBookingAction(
                                  b,
                                  'cancel_fake',
                                )
                              }
                            >
                              {bookingActionId === b._id
                                ? 'กำลังยกเลิก...'
                                : 'ยกเลิก (สลิปไม่ถูกต้อง)'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: SUMMARY (สรุปยอดขาย) */}
      {activeTab === 'summary' && (
        <section className="admin-section">
          <div className="admin-section-header">
            <h2>สรุปยอดขาย</h2>
            <button
              type="button"
              className="btn btn-outline"
              onClick={loadBookings}
            >
              รีเฟรชข้อมูล
            </button>
          </div>

          {!summary ? (
            <p className="text-muted">
              {bookings.length === 0
                ? 'ยังไม่มีการจอง จึงยังไม่มีข้อมูลสรุปยอดขาย'
                : 'กำลังคำนวณสรุปยอดขาย...'}
            </p>
          ) : (
            <>
              {/* การ์ดยอดรวมด้านบน */}
              <div className="summary-cards-grid">
                <div className="summary-card accent-blue">
                  <p className="summary-label">การจองทั้งหมด</p>
                  <p className="summary-value">
                    <AnimatedNumber value={summary.totalBookings} /> รายการ
                  </p>
                </div>

                <div className="summary-card accent-green">
                  <p className="summary-label">ยอดชำระสะสม</p>
                  <p className="summary-value">
                    <AnimatedNumber value={summary.totalRevenue} suffix=" ฿" />
                  </p>
                  <p className="summary-sub">
                    จาก <AnimatedNumber value={summary.paidCount} /> การจองที่ชำระแล้ว
                  </p>
                </div>

                <div className="summary-card accent-purple">
                  <p className="summary-label">ยอดเดือนนี้</p>
                  <p className="summary-value">
                    <AnimatedNumber value={summary.revenueThisMonth} suffix=" ฿" />
                  </p>
                </div>

                <div className="summary-card accent-orange">
                  <p className="summary-label">ยอดวันนี้</p>
                  <p className="summary-value">
                    <AnimatedNumber value={summary.revenueToday} suffix=" ฿" />
                  </p>
                </div>
              </div>

              {/* ตาราง breakdown ด้านล่าง */}
              <div className="summary-bottom-grid">
                <div className="summary-panel">
                  <h3>สถานะการจอง</h3>
                  <ul className="summary-list">
                    {Object.entries(summary.byStatus).map(
                      ([status, count]) => (
                        <li key={status}>
                          <span>{STATUS_LABEL[status] || status}</span>
                          <span className="summary-tag">
                            {count.toLocaleString()}
                          </span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="summary-panel">
                  <h3>วิธีชำระเงิน</h3>
                  <ul className="summary-list">
                    <li>
                      <span>ชำระเต็มจำนวน</span>
                      <span className="summary-tag">
                        {(summary.byPaymentMethod.pay_full_now || 0).toLocaleString()}
                      </span>
                    </li>
                    <li>
                      <span>ชำระตอนรับรถ</span>
                      <span className="summary-tag">
                        {(summary.byPaymentMethod.pay_on_pickup || 0).toLocaleString()}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="summary-panel" style={{ marginTop: '1rem' }}>
                  <h3>กราฟยอดขาย</h3>
                  <MiniBarChart
                    data={[
                      { label: 'วันนี้', value: summary.revenueToday || 0 },
                      { label: 'เดือนนี้', value: summary.revenueThisMonth || 0 },
                      { label: 'สะสม', value: summary.totalRevenue || 0 },
                    ]}
                  />
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export default AdminDashboardPage;
