/**
 * Mock Data Dashboard Analitik CV Wahana Karya
 * Sesuai Dokumen Project Plan:
 * Menampilkan ringkasan katalog, grafik tren aktivitas mingguan,
 * pesanan (2 riwayat aktual + data simulasi yang dilabeli jelas),
 * dan tren aktivitas pencarian (search logs).
 */

export const MOCK_DASHBOARD_STATS = {
  totalProducts: 48,
  activeCategories: 6,
  totalInquiriesThisMonth: 126,
  totalSearchQueries: 412,
  actualOrdersCount: 2,
  simulatedOrdersCount: 3,
  conversionRate: '30.5%',
};

export const MOCK_WEEKLY_TRENDS = [
  {
    period: 'Minggu 1',
    dateRange: '20 - 26 Nov',
    searches: 74,
    inquiries: 19,
    chatbotSessions: 28,
  },
  {
    period: 'Minggu 2',
    dateRange: '27 Nov - 3 Des',
    searches: 98,
    inquiries: 27,
    chatbotSessions: 42,
  },
  {
    period: 'Minggu 3',
    dateRange: '4 - 10 Des',
    searches: 118,
    inquiries: 36,
    chatbotSessions: 55,
  },
  {
    period: 'Minggu 4',
    dateRange: '11 - 17 Des',
    searches: 122,
    inquiries: 44,
    chatbotSessions: 68,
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
    itemSummary: 'Pengadaan 10 Unit Lenovo ThinkPad L14 + 2 Unit Printer Epson EcoTank',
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
    itemSummary: 'Pengadaan 4 Unit Dell OptiPlex 7010 + 1 Unit Switch MikroTik CRS326',
    totalAmount: 73850000,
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
    itemSummary: 'Pengadaan Laboratorium 15 Unit ASUS ExpertBook B1400',
    totalAmount: 168000000,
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
    itemSummary: '2 Unit HP ProOne 240 G10 AIO + 2 Unit UPS APC 1200VA',
    totalAmount: 29500000,
    status: 'Siap Dikirim',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
  {
    id: 'SIM-003',
    orderNumber: 'SIM/PO/2026/11-042',
    clientName: 'Bappeda Wilayah Timur [Simulasi]',
    clientType: 'Instansi Pemerintah',
    orderDate: '2026-11-22',
    itemSummary: '1 Unit Synology DS923+ NAS Server + 4 HDD 4TB Enterprise',
    totalAmount: 24700000,
    status: 'Tahap Verifikasi BAST',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
];

export const MOCK_CATEGORY_DISTRIBUTION = [
  { name: 'Laptop & Notebook', count: 16, percentage: 33, color: '#2563eb' },
  { name: 'PC Desktop & AIO', count: 12, percentage: 25, color: '#4f46e5' },
  { name: 'Jaringan & Networking', count: 8, percentage: 17, color: '#0891b2' },
  { name: 'Printer & Scanner', count: 6, percentage: 12, color: '#059669' },
  { name: 'Server & Storage', count: 4, percentage: 8, color: '#d97706' },
  { name: 'Aksesoris & Periferal', count: 2, percentage: 5, color: '#64748b' },
];

export const MOCK_TRENDING_SEARCHES = [
  { keyword: 'laptop i5 tkdn', count: 87, trend: '+24%' },
  { keyword: 'pc all in one kantor', count: 64, trend: '+18%' },
  { keyword: 'printer epson ecotank', count: 52, trend: '+12%' },
  { keyword: 'switch mikrotik 24 port', count: 41, trend: '+9%' },
  { keyword: 'nas synology backup data', count: 35, trend: '+15%' },
  { keyword: 'ups komputer kantor', count: 29, trend: '+4%' },
];
