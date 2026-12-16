/**
 * Mock Data Dashboard Analitik CV Wahana Karya
 * Diselaraskan dengan Product Master V8 (11 Produk) & aturan DS:
 * - laptop (4), desktop (3), printer (2), accessories (2), networking (0), server (0)
 * - Menampilkan 2 riwayat transaksi aktual + data simulasi yang dilabeli jelas.
 */

export const MOCK_DASHBOARD_STATS = {
  totalProducts: 11,
  activeCategories: 6,
  totalInquiriesThisMonth: 126,
  totalSearchQueries: 50,
  actualOrdersCount: 2,
  simulatedOrdersCount: 3,
  conversionRate: '30.5%',
};

export const MOCK_WEEKLY_TRENDS = [
  {
    period: 'Minggu 1',
    dateRange: '20 - 26 Nov',
    searches: 10,
    inquiries: 4,
    chatbotSessions: 8,
  },
  {
    period: 'Minggu 2',
    dateRange: '27 Nov - 3 Des',
    searches: 14,
    inquiries: 6,
    chatbotSessions: 12,
  },
  {
    period: 'Minggu 3',
    dateRange: '4 - 10 Des',
    searches: 16,
    inquiries: 8,
    chatbotSessions: 15,
  },
  {
    period: 'Minggu 4',
    dateRange: '11 - 17 Des',
    searches: 10,
    inquiries: 5,
    chatbotSessions: 11,
  },
];

export const MOCK_ORDERS = [
  // 2 RIWAYAT TRANSAKSI AKTUAL DARI CV WAHANA KARYA
  {
    id: 'ACT-001',
    orderNumber: 'WK/PO/2026/01-004',
    clientName: 'Dinas Kominfo & Persandian Daerah',
    clientType: 'Instansi Pemerintah',
    orderDate: '2026-10-14',
    itemSummary: 'Pengadaan Laptop Lenovo IdeaPad Slim 5 + Printer Epson EcoTank L6290',
    totalAmount: 154800000,
    status: 'Selesai (Terkirim & BAST)',
    isSimulation: false,
    label: 'Data Riwayat Aktual',
  },
  {
    id: 'ACT-002',
    orderNumber: 'WK/PO/2026/02-019',
    clientName: 'PT. Sarana Mandiri Logistik',
    clientType: 'Swasta / Korporasi',
    orderDate: '2026-11-03',
    itemSummary: 'Pengadaan PC Lenovo AIO + Video Conference Camera Logitech GROUP',
    totalAmount: 86400000,
    status: 'Selesai (Lunas)',
    isSimulation: false,
    label: 'Data Riwayat Aktual',
  },

  // DATA PESANAN SIMULASI (SESUAI MAIN QUEST: PELABELAN DATA SIMULASI HARUS JELAS)
  {
    id: 'SIM-001',
    orderNumber: 'SIM/PO/2026/11-031',
    clientName: 'SMK Negeri 1 Bidang Teknologi [Simulasi]',
    clientType: 'Pendidikan',
    orderDate: '2026-11-12',
    itemSummary: 'Pengadaan Laboratorium 4 Unit ASUS Vivobook 14 A1404VA (WK-007)',
    totalAmount: 70152000,
    status: 'Dalam Proses Penawaran',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
  {
    id: 'SIM-002',
    orderNumber: 'SIM/PO/2026/11-038',
    clientName: 'Kantor Notaris & PPAT Hendra, S.H. [Simulasi]',
    clientType: 'Perkantoran Swasta',
    orderDate: '2026-11-18',
    itemSummary: '2 Unit PC Lenovo AIO A100 (WK-009) + 1 Unit Epson EcoTank L5290 (WK-011)',
    totalAmount: 33645210,
    status: 'Siap Dikirim',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
  {
    id: 'SIM-003',
    orderNumber: 'SIM/PO/2026/11-042',
    clientName: 'Bagian Humas & Protokol Daerah [Simulasi]',
    clientType: 'Instansi Pemerintah',
    orderDate: '2026-11-22',
    itemSummary: '1 Unit Video Conference Camera Logitech GROUP (WK-003)',
    totalAmount: 21295350,
    status: 'Tahap Verifikasi BAST',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
];

export const MOCK_CATEGORY_DISTRIBUTION = [
  { name: 'Laptop & Notebook', count: 4, percentage: 36, color: '#2563eb' },
  { name: 'PC Desktop & AIO', count: 3, percentage: 27, color: '#4f46e5' },
  { name: 'Printer & Scanner', count: 2, percentage: 18, color: '#059669' },
  { name: 'Aksesoris & Periferal', count: 2, percentage: 18, color: '#0891b2' },
  { name: 'Jaringan & Networking', count: 0, percentage: 0, color: '#d97706' },
  { name: 'Server & Storage', count: 0, percentage: 0, color: '#64748b' },
];

export const MOCK_TRENDING_SEARCHES = [
  { keyword: 'laptop / notebook', count: 8, trend: '4 hasil/cari' },
  { keyword: 'desktop / komputer', count: 6, trend: '3 hasil/cari' },
  { keyword: 'kamera', count: 4, trend: '2 hasil/cari' },
  { keyword: 'printer', count: 4, trend: '2 hasil/cari' },
  { keyword: 'router / switch (networking)', count: 4, trend: '0 hasil (indent)' },
  { keyword: 'server / server rack', count: 4, trend: '0 hasil (indent)' },
];
