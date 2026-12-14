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
    timestamp: '2026-11-25 14:12:05',
    convertedToInquiry: true
  },
  {
    id: 2,
    query: 'printer scan wifi epson',
    categoryFilter: 'printer',
    resultsCount: 1,
    ipAddress: '36.72.84.***',
    device: 'Mobile (Android/Chrome)',
    timestamp: '2026-11-25 13:48:22',
    convertedToInquiry: false
  },
  {
    id: 3,
    query: 'pc desktop dell optiplex',
    categoryFilter: 'desktop',
    resultsCount: 1,
    ipAddress: '114.122.9.***',
    device: 'Desktop (Edge/Windows)',
    timestamp: '2026-11-25 12:20:11',
    convertedToInquiry: true
  },
  {
    id: 4,
    query: 'switch cisco 48 port',
    categoryFilter: 'networking',
    resultsCount: 0,
    ipAddress: '182.1.203.***',
    device: 'Desktop (Chrome/Windows)',
    timestamp: '2026-11-25 11:05:40',
    convertedToInquiry: false
  },
  {
    id: 5,
    query: 'synology nas ds923+',
    categoryFilter: 'server',
    resultsCount: 1,
    ipAddress: '202.67.43.***',
    device: 'Mobile (iOS/Safari)',
    timestamp: '2026-11-25 09:33:18',
    convertedToInquiry: true
  },
  {
    id: 6,
    query: 'ups apc 1200va',
    categoryFilter: 'accessories',
    resultsCount: 1,
    ipAddress: '180.244.7.***',
    device: 'Desktop (Chrome/Windows)',
    timestamp: '2026-11-24 16:50:29',
    convertedToInquiry: false
  }
];
