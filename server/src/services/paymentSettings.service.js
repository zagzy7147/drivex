import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';

export function getPaymentSettingsCollection() {
  return getDb().collection('payment_settings');
}

export async function getPaymentSettings() {
  const col = getPaymentSettingsCollection();
  return await col.findOne({});
}

export async function upsertPaymentSettings({
  bankName,
  accountName,
  qrImageUrl,
}) {
  const col = getPaymentSettingsCollection();

  const result = await col.findOneAndUpdate(
    {},
    {
      $set: {
        bankName,
        accountName,
        qrImageUrl,
        updatedAt: new Date(),
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
    }
  );

  return result.value;
}
