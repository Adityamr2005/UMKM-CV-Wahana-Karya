import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const USE_MOCK_FALLBACK = import.meta.env.VITE_USE_MOCK_FALLBACK !== 'false';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 7000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor response untuk menangani koneksi backend
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Memberikan warning konsol informatif tanpa membuat aplikasi crash
    if (error.code === 'ERR_NETWORK' || error.message.includes('Network Error')) {
      console.info(
        `[Catalog IQ] Backend Laravel di ${API_BASE_URL} belum tersambung. Mengaktifkan fallback data frontend.`
      );
    }
    return Promise.reject(error);
  }
);

/**
 * Cek status kesehatan koneksi ke Backend Laravel
 */
export async function checkBackendConnection() {
  try {
    const res = await apiClient.get('/health', { timeout: 3000 });
    return { connected: true, data: res.data };
  } catch {
    return { connected: false, message: 'Backend Laravel belum berjalan di ' + API_BASE_URL };
  }
}

export { API_BASE_URL, USE_MOCK_FALLBACK };
export default apiClient;
