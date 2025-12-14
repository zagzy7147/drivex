// client/src/pages/AdminPaymentSettingsPage.jsx
import React, { useEffect, useState } from 'react';
import {
  getPaymentSettings,
  updatePaymentSettings,
} from '../services/paymentSettingsApi.js';
import { useAuth } from '../context/AuthContext.jsx';

const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';

function AdminPaymentSettingsPage() {
  const { user } = useAuth();

  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [qrPreview, setQrPreview] = useState(null);
  const [qrFile, setQrFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getPaymentSettings()
      .then((settings) => {
        if (settings) {
          setBankName(settings.bankName || '');
          setAccountName(settings.accountName || '');
          setQrPreview(
            settings.qrImageUrl
              ? `${API_ORIGIN}${settings.qrImageUrl}`
              : null,
          );
        }
      })
      .catch(() => setError('โหลดข้อมูลการชำระเงินไม่สำเร็จ'))
      .finally(() => setLoading(false));
  }, []);

  const handleQrChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setQrFile(file);
      setQrPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      setSaving(true);

      await updatePaymentSettings({
        bankName,
        accountName,
        qrFile,
      });

      setMessage('บันทึกข้อมูลสำเร็จ!');
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || 'บันทึกข้อมูลไม่สำเร็จ',
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="page-container">
        <p className="error-text">เฉพาะผู้ดูแลระบบเท่านั้น</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page-container admin-payment-page">
        <h1>ตั้งค่าการชำระเงิน</h1>
        <p>กำลังโหลด...</p>
      </div>
    );
  }

  return (
    <div className="page-container admin-payment-page">
      <h1>ตั้งค่าการชำระเงิน (QR Payment)</h1>
      <p className="text-muted">
        แก้ไขชื่อธนาคาร บัญชี และรูป QR สำหรับการชำระเงิน
      </p>

      <form onSubmit={handleSave} className="admin-payment-form">
        <label>
          ชื่อธนาคาร *
          <input
            type="text"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            required
          />
        </label>

        <label>
          ชื่อบัญชี *
          <input
            type="text"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            required
          />
        </label>

        <label>
          อัปโหลด QR Payment (ถ้าต้องการเปลี่ยน)
          <input type="file" accept="image/*" onChange={handleQrChange} />
        </label>

        {qrPreview && (
          <div className="qr-preview-box">
            <img src={qrPreview} alt="QR Preview" />
            <p className="text-muted small">ตัวอย่าง QR Code</p>
          </div>
        )}

        {error && <p className="error-text">{error}</p>}
        {message && <p className="success-text">{message}</p>}

        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
        </button>
      </form>
    </div>
  );
}

export default AdminPaymentSettingsPage;
