// client/src/services/paymentSettingsApi.js
import apiClient from './apiClient.js';

export async function getPaymentSettings() {
  const res = await apiClient.get('/payment-settings');
  return res.data.data.settings;
}

export async function updatePaymentSettings({ bankName, accountName, qrFile }) {
  const formData = new FormData();
  formData.append('bankName', bankName);
  formData.append('accountName', accountName);
  if (qrFile) formData.append('qr', qrFile);

  const res = await apiClient.put('/payment-settings', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return res.data.data.settings;
}
