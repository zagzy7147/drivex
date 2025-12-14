// client/src/services/authApi.js
import apiClient from './apiClient.js';

export async function loginApi({ email, password }) {
  const res = await apiClient.post('/auth/login', {
    email,
    password,
  });

  return res.data.data; // { user, token }
}

export async function registerApi(payload) {
  const res = await apiClient.post('/auth/register', payload);
  return res.data.data;
}
