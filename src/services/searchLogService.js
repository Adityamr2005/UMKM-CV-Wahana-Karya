import apiClient, { USE_MOCK_FALLBACK } from './api';
import { MOCK_SEARCH_LOGS } from '../data/mockSearchLogs';
import { normalizeSearchLog } from './normalizers';

export const searchLogService = {
  /**
   * Mencatat aktivitas pencarian pengguna (Search Logs) ke Backend Laravel
   * Endpoint: POST /api/analytics/search-logs
   */
  async recordSearch({ query, categoryFilter = 'all', resultsCount = 0 }) {
    if (!query || query.trim() === '') return { logged: false };

    try {
      await apiClient.post('/analytics/search-logs', {
        query: query.trim(),
        category_filter: categoryFilter,
        results_count: resultsCount,
        timestamp: new Date().toISOString(),
      });
      return { logged: true, isMock: false };
    } catch {
      if (USE_MOCK_FALLBACK) {
        return { logged: true, isMock: true };
      }
      return { logged: false };
    }
  },

  /**
   * Mengambil daftar riwayat search logs dari API Laravel
   * Endpoint: GET /api/analytics/search-logs
   */
  async getSearchLogs() {
    try {
      const response = await apiClient.get('/analytics/search-logs');
      const rawLogs = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];

      return {
        success: true,
        data: rawLogs.map(normalizeSearchLog).filter(Boolean),
        isMock: false,
      };
    } catch (error) {
      if (USE_MOCK_FALLBACK) {
        return { success: true, data: MOCK_SEARCH_LOGS, isMock: true };
      }
      throw new Error(error?.response?.data?.message || 'Gagal memuat riwayat search logs.');
    }
  },
};

export default searchLogService;
