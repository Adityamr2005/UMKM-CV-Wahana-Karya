/**
 * Mock Data Pencatatan Search Logs
 * Diselaraskan dengan simulasi Search_Log_ResultsCount (Aturan_Pencocokan tim DS - 11 Produk V8)
 */

export const MOCK_SEARCH_LOGS = [
  {
    id: 'SRC0001',
    query: 'laptop',
    categoryFilter: 'all',
    resultsCount: 4,
    ipAddress: '180.252.12.***',
    device: 'Mobile',
    timestamp: '2026-12-01 09:00',
    convertedToInquiry: true,
  },
  {
    id: 'SRC0002',
    query: 'kamera',
    categoryFilter: 'accessories',
    resultsCount: 2,
    ipAddress: '36.72.84.***',
    device: 'Desktop',
    timestamp: '2026-12-01 11:07',
    convertedToInquiry: true,
  },
  {
    id: 'SRC0003',
    query: 'router',
    categoryFilter: 'networking',
    resultsCount: 0,
    ipAddress: '182.1.203.***',
    device: 'Tablet',
    timestamp: '2026-12-01 13:14',
    convertedToInquiry: false,
  },
  {
    id: 'SRC0005',
    query: 'desktop',
    categoryFilter: 'desktop',
    resultsCount: 3,
    ipAddress: '114.122.9.***',
    device: 'Desktop',
    timestamp: '2026-12-01 17:28',
    convertedToInquiry: true,
  },
  {
    id: 'SRC0011',
    query: 'lensa sony',
    categoryFilter: 'accessories',
    resultsCount: 1,
    ipAddress: '202.67.43.***',
    device: 'Desktop',
    timestamp: '2026-12-03 09:10',
    convertedToInquiry: false,
  },
  {
    id: 'SRC0012',
    query: 'printer',
    categoryFilter: 'printer',
    resultsCount: 2,
    ipAddress: '180.244.7.***',
    device: 'Tablet',
    timestamp: '2026-12-03 11:17',
    convertedToInquiry: true,
  },
];
