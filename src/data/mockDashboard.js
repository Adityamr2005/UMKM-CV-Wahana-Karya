/**
 * Mock Data Dashboard Analitik CV Wahana Karya
 * Sesuai Dokumen Project Plan & penyelarasan tim DS:
 * - Kategori 'networking' dan 'server' saat ini 0 produk terdaftar di katalog (ditampilkan di filter untuk kebutuhan indent & Black-Box Testing F.5).
 * - Video Conference & Lensa Kamera tergabung ke kategori 'accessories' (Aksesoris, Kamera & Periferal).
 * - Menampilkan 2 riwayat transaksi aktual + data simulasi yang dilabeli jelas.
 */

export const MOCK_DASHBOARD_STATS = {
  totalProducts: 8,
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
    itemSummary: 'Pengadaan 4 Unit Dell OptiPlex 7010 + 1 Unit Logitech Rally Bar Mini',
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
    clientName: 'Bagian Humas & Protokol Daerah [Simulasi]',
    clientType: 'Instansi Pemerintah',
    orderDate: '2026-11-22',
    itemSummary: '1 Unit Lensa Canon RF 24-105mm L-Series + 1 Unit Video Conference Logitech',
    totalAmount: 35300000,
    status: 'Tahap Verifikasi BAST',
    isSimulation: true,
    label: 'Data Simulasi (Sintetis)',
  },
];

export const MOCK_CATEGORY_DISTRIBUTION = [
  { name: 'Aksesoris, Kamera & Periferal', count: 3, percentage: 38, color: '#0891b2' },
  { name: 'Laptop & Notebook', count: 2, percentage: 25, color: '#2563eb' },
  { name: 'PC Desktop & AIO', count: 2, percentage: 25, color: '#4f46e5' },
  { name: 'Printer & Scanner', count: 1, percentage: 12, color: '#059669' },
  { name: 'Jaringan & Networking', count: 0, percentage: 0, color: '#d97706' },
  { name: 'Server & Storage', count: 0, percentage: 0, color: '#64748b' },
];

export const MOCK_TRENDING_SEARCHES = [
  { keyword: 'laptop i5 tkdn', count: 87, trend: '+24%' },
  { keyword: 'video conference ruang rapat', count: 68, trend: '+21%' },
  { keyword: 'pc all in one kantor', count: 64, trend: '+18%' },
  { keyword: 'printer epson ecotank', count: 52, trend: '+12%' },
  { keyword: 'lensa kamera dokumentasi', count: 44, trend: '+16%' },
  { keyword: 'switch mikrotik / server nas', count: 29, trend: '+9%' },
];
