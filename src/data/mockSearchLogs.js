/**
 * Mock Data Pencatatan Search Logs
 * Berfungsi untuk analisis pencarian pengguna di katalog CV Wahana Karya
 */

export const MOCK_SEARCH_LOGS = [
  {
    id: 1,
    query: 'laptop lenovo tkdn i5',
    categoryFilter: 'laptop',
    resultsCount: 1,
    ipAddress: '180.252.12.***',
    device: 'Desktop (Chrome/Windows)',
    timestamp: '2026-12-16 11:12:05',
    convertedToInquiry: true,
  },
  {
    id: 2,
    query: 'video conference logitech rally',
    categoryFilter: 'accessories',
    resultsCount: 1,
    ipAddress: '36.72.84.***',
    device: 'Desktop (Chrome/Windows)',
    timestamp: '2026-12-16 10:48:22',
    convertedToInquiry: true,
  },
  {
    id: 3,
    query: 'lensa kamera canon 24-105mm',
    categoryFilter: 'accessories',
    resultsCount: 1,
    ipAddress: '114.122.9.***',
    device: 'Mobile (Android/Chrome)',
    timestamp: '2026-12-16 10:15:11',
    convertedToInquiry: false,
  },
  {
    id: 4,
    query: 'switch mikrotik 24 port',
    categoryFilter: 'networking',
    resultsCount: 0,
    ipAddress: '182.1.203.***',
    device: 'Desktop (Edge/Windows)',
    timestamp: '2026-12-16 09:42:40',
    convertedToInquiry: false,
  },
  {
    id: 5,
    query: 'nas server synology',
    categoryFilter: 'server',
    resultsCount: 0,
    ipAddress: '202.67.43.***',
    device: 'Mobile (iOS/Safari)',
    timestamp: '2026-12-16 09:10:18',
    convertedToInquiry: false,
  },
  {
    id: 6,
    query: 'printer scan wifi epson',
    categoryFilter: 'printer',
    resultsCount: 1,
    ipAddress: '180.244.7.***',
    device: 'Desktop (Chrome/Windows)',
    timestamp: '2026-12-15 16:50:29',
    convertedToInquiry: true,
  },
];
