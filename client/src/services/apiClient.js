// client/src/services/apiClient.js
import axios from 'axios';

// base URL ของ backend
const API_BASE_URL =
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

// ดึง token จาก localStorage ทุกครั้งก่อนยิง request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('drivex_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default apiClient;
