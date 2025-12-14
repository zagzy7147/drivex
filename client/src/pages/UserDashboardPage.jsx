// client/src/pages/UserDashboardPage.jsx
import React, { useEffect, useState } from 'react';
import {
  getMyBookings,
  uploadBookingSlip,
  cancelBooking,
} from '../services/bookingsApi.js';
import { getPaymentSettings } from '../services/paymentSettingsApi.js';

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
  return d.toLocaleDateString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(value) {
  if (value === null || value === undefined) return '-';
  const num = Number(value);
  if (Number.isNaN(num)) return '-';
  return `${num.toLocaleString()} ฿`;
}

function UserDashboardPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploadingId, setUploadingId] = useState(null);
  const [uploadError, setUploadError] = useState('');
   const [slipError, setSlipError] = useState('');

  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const [paymentSettings, setPaymentSettings] = useState(null);

  useEffect(() => {
    setLoading(true);
    getMyBookings()
      .then((list) => setBookings(list || []))
      .catch((err) => {
        console.error(err);
        setError('ไม่สามารถดึงรายการจองได้');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    getPaymentSettings()
      .then((settings) => setPaymentSettings(settings || null))
      .catch(() => {});
  }, []);

  const handleSlipChange = async (bookingId, file) => {
    if (!file) return;

    setSlipError('');
    setUploadingId(bookingId);

    try {
      // 1) อัปโหลดสลิปไป backend
      await uploadBookingSlip(bookingId, file);

      // 2) ดึงรายการจองใหม่ทั้งหมดจาก backend
      const fresh = await getMyBookings();
      setBookings(fresh || []);
    } catch (err) {
      console.error('upload slip error:', err);
      setSlipError(
        err?.response?.data?.message || 'อัปโหลดสลิปไม่สำเร็จ',
      );
    } finally {
      setUploadingId(null);
    }
  };


  const handleCancelBooking = async (booking) => {
    setCancelError('');

    const isPaid = booking.paymentStatus === 'paid';
    const confirmText = isPaid
      ? 'การจองนี้มีการชำระเงินแล้ว การยกเลิกจะเปลี่ยนสถานะเป็น "รอคืนเงิน" ต้องการยกเลิกหรือไม่?'
      : 'ต้องการยกเลิกการจองนี้หรือไม่?';

    if (!window.confirm(confirmText)) return;

    setCancellingId(booking._id);
    try {
      // 1) เรียก API ยกเลิก
      await cancelBooking(booking._id);

      // 2) ดึงรายการจองใหม่ทั้งหมดจาก backend
      const fresh = await getMyBookings();
      setBookings(fresh || []);
    } catch (err) {
      console.error(err);
      setCancelError(
        err?.response?.data?.message || 'ไม่สามารถยกเลิกการจองได้'
      );
    } finally {
      setCancellingId(null);
    }
  };

  const renderStatusPill = (booking) => {
    const status = booking.status;
    let className = 'status-pill';
    if (status === 'pending_payment') className += ' status-pending';
    else if (status === 'pending_approval')
      className += ' status-review';
    else if (status === 'approved') className += ' status-approved';
    else if (status === 'completed') className += ' status-completed';
    else if (status === 'cancelled') className += ' status-cancelled';
    else if (status === 'waiting_refund')
      className += ' status-waiting-refund';

    return (
      <span className={className}>
        {STATUS_LABEL[status] || status}
      </span>
    );
  };

  const renderPaymentStatus = (paymentStatus) => {
    let className = 'payment-pill';
    if (paymentStatus === 'pending') className += ' payment-pending';
    else if (paymentStatus === 'paid') className += ' payment-paid';
    else if (paymentStatus === 'refunded')
      className += ' payment-refunded';
    return (
      <span className={className}>
        {PAYMENT_STATUS_LABEL[paymentStatus] || paymentStatus}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="page-container user-dashboard">
        <h1>การจองของฉัน</h1>
        <p>กำลังโหลดรายการจอง...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container user-dashboard">
        <h1>การจองของฉัน</h1>
        <p className="error-text">{error}</p>
      </div>
    );
  }

  const hasBookings = bookings.length > 0;

  return (
    <div className="page-container user-dashboard">
      <div className="user-dashboard-header">
        <div>
          <h1>การจองของฉัน</h1>
          <p>ตรวจสอบสถานะการจองรถและการชำระเงินของคุณ</p>
        </div>
      </div>

      {paymentSettings && (
        <div className="qr-payment-box" style={{ marginBottom: '0.8rem' }}>
          <h4>ช่องทางการชำระเงิน (QR Payment)</h4>

          {paymentSettings.qrImageUrl && (
            <img
              src={`${API_ORIGIN}${paymentSettings.qrImageUrl}`}
              alt="QR Payment"
              className="qr-image"
            />
          )}

          <div className="qr-bank-info">
            <div className="bank-name">
              {paymentSettings.bankName}
            </div>
            <div className="account-name">
              {paymentSettings.accountName}
            </div>
          </div>

          <p className="text-muted small">
            * ใช้ QR นี้ในการชำระเงิน แล้วอัปโหลดสลิป *
          </p>
        </div>
      )}

      {!hasBookings && (
        <p className="text-muted">
          ยังไม่มีการจองในระบบ ลองไปเลือกจองรถจากหน้า Home ดูนะครับ
        </p>
      )}

      {hasBookings && (
        <>
          <div className="booking-card-grid">
            {bookings.map((b) => {
              if (!b) return null;
              const code = b._id?.slice(-6) || '';
              const createdStr = formatDate(b.createdAt);
              const startStr = formatDate(b.startDate);
              const endStr = formatDate(b.endDate);
              const slipExists = !!b.slipImageUrl;

              const canCancel = !['completed', 'cancelled', 'waiting_refund'].includes(
                b.status,
              );
              const canUploadSlip = ['pending_payment', 'pending_approval'].includes(
                b.status,
              );

              return (
                <div className="booking-card" key={b._id}>
                  <div className="booking-card-header">
                    <div>
                      <span className="booking-code">
                        Booking #{code}
                      </span>
                      <div className="booking-meta">
                        <span>สร้างเมื่อ: {createdStr}</span>
                      </div>
                    </div>
                    <div className="booking-header-status">
                      {renderStatusPill(b)}
                      {renderPaymentStatus(b.paymentStatus)}
                    </div>
                  </div>

                  <div className="booking-card-body">
                    <div className="booking-row">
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

                    <div className="booking-row">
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

                    <div className="booking-slip-section">
                      <div>
                        <div className="booking-label">
                          สลิปการชำระเงิน
                        </div>
                        {slipExists ? (
                          <div className="booking-value booking-slip-preview">
                            <span className="slip-tag">
                              ✔ แนบสลิปแล้ว รอตรวจสอบ
                            </span>
                            {b.slipImageUrl && (
                              <img
                                src={`${API_ORIGIN}${b.slipImageUrl}`}
                                alt="สลิปการชำระเงิน"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="booking-value text-muted small">
                            ยังไม่ได้แนบสลิป
                          </div>
                        )}
                      </div>

                      <div className="booking-actions">
                        {canUploadSlip && (
                          <div className="slip-upload-area">
                            <label className="slip-upload-label">
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingId === b._id}
                                onChange={(e) =>
                                  handleSlipChange(
                                    b._id,
                                    e.target.files?.[0],
                                  )
                                }
                              />
                              <span>
                                {uploadingId === b._id
                                  ? 'กำลังอัปโหลด...'
                                  : slipExists
                                  ? 'เปลี่ยนสลิป'
                                  : 'อัปโหลดสลิป'}
                              </span>
                            </label>
                          </div>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-outline btn-danger booking-cancel-btn"
                            disabled={cancellingId === b._id}
                            onClick={() => handleCancelBooking(b)}
                          >
                            {cancellingId === b._id
                              ? 'กำลังยกเลิก...'
                              : 'ยกเลิกการจอง'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {(uploadError || cancelError) && (
            <p className="error-text" style={{ marginTop: '0.5rem' }}>
              {uploadError || cancelError}
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default UserDashboardPage;
