// src/pages/CarDetailPage.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCarById } from '../services/carsApi.js';
import { createBooking } from '../services/bookingsApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getPaymentSettings } from '../services/paymentSettingsApi.js';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { getCarBookedRanges } from "../services/bookingsApi.js";
const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';

function formatDateForApi(date) {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function CarDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [car, setCar] = useState(null);
  const [loadingCar, setLoadingCar] = useState(true);
  const [errorCar, setErrorCar] = useState('');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [paymentMethod, setPaymentMethod] = useState('pay_full_now');

  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookedRanges, setBookedRanges] = useState([]);

  const [paymentSettings, setPaymentSettings] = useState(null);

  // ห้ามเลือกย้อนหลัง
  const todayStr = useMemo(
    () => new Date().toISOString().split('T')[0],
    []
  );

  useEffect(() => {
  getPaymentSettings()
    .then(setPaymentSettings)
    .catch(() => {});
  }, []);

  useEffect(() => {
    setLoadingCar(true);
    getCarById(id)
      .then((c) => setCar(c))
      .catch((err) => {
        console.error(err);
        setErrorCar('ไม่สามารถโหลดข้อมูลรถได้');
      })
      .finally(() => setLoadingCar(false));
  }, [id]);
  
  useEffect(() => {
    if (!car?._id) return;

    getCarBookedRanges(car._id)
      .then((ranges) => {
        setBookedRanges(ranges || []);
      })
      .catch((err) => {
        console.error('load booked ranges error:', err);
      });
  }, [car?._id]);

    function isDateBlocked(date) {
    const dStr = formatDateForApi(date); // 'YYYY-MM-DD'
    if (!dStr) return false;

    return bookedRanges.some((r) => {
      const start = r.startDate.slice(0, 10);
      const end = r.endDate.slice(0, 10);
      // ✅ block ทั้งวันเริ่ม และวันสิ้นสุด (ช่วง [start, end])
      return dStr >= start && dStr <= end;
    });
  }

  const dailyRates = car?.dailyRates || {};
  const displayRate = (days) =>
    dailyRates[String(days)] ? `${dailyRates[String(days)]} ฿` : '-';

  // preview ราคาตามวันที่ + วิธีชำระ (ไม่รวมเวลา, ใช้วันอย่างเดียว)
  const pricingPreview = useMemo(() => {
    if (!car || !startDate || !endDate) return null;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;

    const diffMs = end.getTime() - start.getTime();
    let totalDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (totalDays < 1) totalDays = 1;

    const rates = car.dailyRates || {};
    let basePrice = 0;

    if (rates[String(totalDays)]) {
      basePrice = Number(rates[String(totalDays)]);
    } else if (rates['1']) {
      basePrice = Number(rates['1']) * totalDays;
    } else {
      return {
        totalDays,
        error: 'ยังไม่ตั้งค่าเรตราคาสำหรับรถคันนี้',
      };
    }

    const depositAmount = 3000;
    const bookingFee = paymentMethod === 'pay_on_pickup' ? 1000 : 0;
    const totalAmount = basePrice + depositAmount;
    const amountToPayNow =
      paymentMethod === 'pay_full_now'
        ? totalAmount
        : depositAmount + bookingFee;

    return {
      totalDays,
      basePrice,
      depositAmount,
      bookingFee,
      totalAmount,
      amountToPayNow,
    };
  }, [car, startDate, endDate, paymentMethod]);

  const validateTime = () => {
    if (!startTime || !endTime) {
      setBookingError('กรุณาเลือกเวลาในการรับและคืนรถ');
      return false;
    }

    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);

    const isOutOfRange = (h) => h < 6 || h > 20;

    if (isOutOfRange(sh) || isOutOfRange(eh)) {
      setBookingError('สามารถเลือกเวลาได้ระหว่าง 06:00 - 20:00 เท่านั้น');
      return false;
    }

    // ถ้าวันเดียวกัน ตรวจ endTime ต้องหลัง startTime
    if (startDate && endDate && startDate === endDate) {
      if (eh < sh || (eh === sh && em <= sm)) {
        setBookingError('เวลา “คืนรถ” ต้องหลังเวลา “รับรถ” เมื่อเป็นวันเดียวกัน');
        return false;
      }
    }

    return true;
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    if (!user) {
      navigate('/login');
      return;
    }

    if (!startDate || !endDate) {
      setBookingError('กรุณาเลือกวันรับและวันคืนรถ');
      return;
    }

    const s = new Date(startDate);
    const eDate = new Date(endDate);
    const today = new Date(todayStr);

    if (s < today) {
      setBookingError('วันรับรถต้องไม่น้อยกว่าวันปัจจุบัน');
      return;
    }
    if (eDate < s) {
      setBookingError('วันคืนรถต้องไม่น้อยกว่าวันรับรถ');
      return;
    }

    if (!validateTime()) return;

    try {
      setBookingLoading(true);

      const booking = await createBooking({
        carId: car._id,
        startDate,
        endDate,
        startTime,
        endTime,
        paymentMethod,
        slipFile: undefined, // แนบทีหลังใน Dashboard
      });

      setBookingSuccess(
        'สร้างคำสั่งจองสำเร็จ! กรุณาชำระเงินตามยอด และอัปโหลดสลิปในหน้าประวัติการจอง'
      );
      console.log('booking created:', booking);
    } catch (err) {
      console.error(err);
      setBookingError(
        err.response?.data?.message || 'ไม่สามารถสร้างการจองได้'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  if (loadingCar) {
    return <div className="page-container">กำลังโหลดข้อมูลรถ...</div>;
  }

  if (errorCar || !car) {
    return (
      <div className="page-container">
        <p className="error-text">{errorCar || 'ไม่พบรถคันนี้'}</p>
      </div>
    );
  }

  return (
    <div className="page-container car-detail-page">
      <div className="car-detail-layout">
        {/* ข้อมูลรถ */}
        <section className="car-detail-info">
          <h1>{car.name}</h1>
          <p className="text-muted">
            {car.brand} • {car.model} • {car.year || 'ไม่ระบุปี'}
          </p>

          <div className="car-detail-tags">
            {car.category && <span className="car-chip">{car.category}</span>}
            {car.transmission && (
              <span className="car-chip subtle">{car.transmission}</span>
            )}
            {car.fuelType && (
              <span className="car-chip subtle">{car.fuelType}</span>
            )}
            {car.seats && (
              <span className="car-chip subtle">{car.seats} ที่นั่ง</span>
            )}
          </div>

          <div className="car-detail-rates-card">
            <h3>เรตราคาเช่า</h3>
            <div className="car-detail-rates-grid">
              <div className="rate-item">
                <span className="rate-label">1 วัน</span>
                <span className="rate-value">{displayRate(1)}</span>
              </div>
              <div className="rate-item">
                <span className="rate-label">3 วัน</span>
                <span className="rate-value">{displayRate(3)}</span>
              </div>
              <div className="rate-item">
                <span className="rate-label">5 วัน</span>
                <span className="rate-value">{displayRate(5)}</span>
              </div>
              <div className="rate-item">
                <span className="rate-label">30 วัน</span>
                <span className="rate-value">{displayRate(30)}</span>
              </div>
            </div>
            <p className="text-muted small">
              * ใช้คำนวณตามจำนวนวันเช่า ยังไม่รวมรายละเอียดเวลา (ใช้สำหรับจัดตารางรับ–คืนรถ)
            </p>
          </div>

          <div className="car-detail-note">
            <h4>เงื่อนไขการชำระเงิน</h4>
            <ul>
              <li>ทุกการจองต้องชำระมัดจำ 3,000 บาท</li>
              <li>ชำระตอนรับรถ: มีค่าจองเพิ่ม 1,000 บาท</li>
              <li>
                ชำระเต็มตอนนี้: ไม่มีค่าจอง แต่หากยกเลิกหลัง 1 วันจะหัก 1,000 บาท
              </li>
              <li>เวลาให้บริการสำหรับรับ–คืนรถ: 06:00 - 20:00 น.</li>
            </ul>
          </div>
        </section>

        {/* ฟอร์มจอง */}
        <section className="car-detail-booking">
          <div className="booking-card">
            <h3>จองรถคันนี้</h3>
            {!user && (
              <p className="text-muted small">
                * กรุณาเข้าสู่ระบบก่อนเพื่อดำเนินการจอง
              </p>
            )}

            <form onSubmit={handleSubmitBooking} className="booking-form">
              <div className="booking-datetime-grid">
                <label>
                  วันรับรถ *
                  <DatePicker
                    selected={startDate ? new Date(startDate) : null}
                    onChange={(date) => {
                      const iso = formatDateForApi(date);
                      setStartDate(iso);
                      // ถ้า endDate ก่อน startDate ให้เคลียร์ endDate ทิ้ง
                      if (endDate && endDate < iso) {
                        setEndDate('');
                      }
                    }}
                    minDate={new Date()}
                    filterDate={(date) => !isDateBlocked(date)}
                    dateFormat="yyyy-MM-dd"
                    className="date-input"
                    placeholderText="เลือกวันรับรถ"
                  />
                </label>
                <label>
                  เวลา *
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    min="06:00"
                    max="20:00"
                    required
                  />
                </label>
              </div>

              <div className="booking-datetime-grid">
                <label>
                  วันคืนรถ *
                  <DatePicker
                    selected={endDate ? new Date(endDate) : null}
                    onChange={(date) => {
                      const iso = formatDateForApi(date);
                      setEndDate(iso);
                    }}
                    minDate={startDate ? new Date(startDate) : new Date()}
                    filterDate={(date) => !isDateBlocked(date)}
                    dateFormat="yyyy-MM-dd"
                    className="date-input"
                    placeholderText="เลือกวันคืนรถ"
                  />
                </label>
                <label>
                  เวลา *
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    min="06:00"
                    max="20:00"
                    required
                  />
                </label>
              </div>

              <div className="booking-payment-method">
                <p>วิธีชำระเงิน *</p>
                <label className="radio-row">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="pay_full_now"
                    checked={paymentMethod === 'pay_full_now'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div>
                    <strong>ชำระเต็มตอนนี้</strong>
                    <p className="text-muted small">
                      ไม่มีค่าจองเพิ่ม แต่หากยกเลิกหลัง 1 วันจะหัก 1,000 บาท
                    </p>
                  </div>
                </label>
                <label className="radio-row">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="pay_on_pickup"
                    checked={paymentMethod === 'pay_on_pickup'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div>
                    <strong>ชำระตอนรับรถ</strong>
                    <p className="text-muted small">
                      ต้องชำระมัดจำ + ค่าจอง 1,000 บาทล่วงหน้า
                    </p>
                  </div>
                </label>
              </div>

              <div className="booking-summary-box">
                <h4>สรุปยอดชำระ</h4>
                {!pricingPreview ? (
                  <p className="text-muted small">
                    เลือกวันรับรถและวันคืนรถ เพื่อคำนวณยอดชำระ
                  </p>
                ) : pricingPreview.error ? (
                  <p className="error-text small">{pricingPreview.error}</p>
                ) : (
                  <ul>
                    <li>
                      จำนวนวันเช่า:{' '}
                      <strong>{pricingPreview.totalDays} วัน</strong>
                    </li>
                    <li>
                      ค่าเช่ารถ:{' '}
                      <strong>
                        {pricingPreview.basePrice.toLocaleString()} ฿
                      </strong>
                    </li>
                    <li>มัดจำ: 3,000 ฿</li>
                    <li>
                      ค่าจอง:{' '}
                      <strong>
                        {pricingPreview.bookingFee.toLocaleString()} ฿
                      </strong>
                    </li>
                    <li>
                      ยอดรวมทั้งหมด:{' '}
                      <strong>
                        {pricingPreview.totalAmount.toLocaleString()} ฿
                      </strong>
                    </li>
                    <li>
                      <span className="text-muted small">
                        ยอดที่ต้องชำระในขั้นตอนนี้:{' '}
                      </span>
                      <strong>
                        {pricingPreview.amountToPayNow.toLocaleString()} ฿
                      </strong>
                    </li>
                  </ul>
                )}
              </div>
              {paymentSettings && (
                <div className="qr-payment-box">
                  <h4>ชำระเงินผ่าน QR Payment</h4>

                  {paymentSettings.qrImageUrl && (
                    <img
                      src={`${API_ORIGIN}${paymentSettings.qrImageUrl}`}
                      alt="QR Payment"
                      className="qr-image"
                    />
                  )}

                  <div className="qr-bank-info">
                    <div className="bank-name">{paymentSettings.bankName}</div>
                    <div className="account-name">
                      {paymentSettings.accountName}
                    </div>
                  </div>
                </div>
              )}

              {bookingError && (
                <p className="error-text" style={{ marginTop: '0.25rem' }}>
                  {bookingError}
                </p>
              )}
              {bookingSuccess && (
                <p
                  style={{
                    color: '#16a34a',
                    fontSize: '0.85rem',
                    marginTop: '0.25rem',
                  }}
                >
                  {bookingSuccess}
                </p>
              )}

              <button
                className="btn btn-primary"
                type="submit"
                disabled={bookingLoading}
              >
                {bookingLoading ? 'กำลังสร้างการจอง...' : 'ยืนยันการจอง'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

export default CarDetailPage;
