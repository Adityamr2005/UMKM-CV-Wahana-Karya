import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  PackageCheck,
  Search,
  ShoppingCart,
  Layers,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Database,
  Inbox,
} from 'lucide-react';
import analyticsService from '../services/analyticsService';
import searchLogService from '../services/searchLogService';
import { useAppState } from '../context/appState';
import { WeeklyTrendsChart, CategoryDonutChart } from '../components/dashboard/DashboardCharts';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateFeedback';

export default function DashboardPage() {
  const { qaViewMode, setQaViewMode, localSearchLogs, backendStatus } = useAppState();

  const [summaryData, setSummaryData] = useState(null);
  const [apiSearchLogs, setApiSearchLogs] = useState([]);
  const [isMock, setIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderFilter, setOrderFilter] = useState('all');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, logsRes] = await Promise.all([
        analyticsService.getDashboardSummary(),
        searchLogService.getSearchLogs(),
      ]);

      setSummaryData(dashRes.data || null);
      setApiSearchLogs(logsRes.data || []);
      setIsMock(Boolean(dashRes.isMock));
    } catch (err) {
      setError(err.message || 'Gagal memuat data analitik dashboard dari API Laravel.');
      setSummaryData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      analyticsService.getDashboardSummary(),
      searchLogService.getSearchLogs(),
    ])
      .then(([dashRes, logsRes]) => {
        if (active) {
          setSummaryData(dashRes.data || null);
          setApiSearchLogs(logsRes.data || []);
          setIsMock(Boolean(dashRes.isMock));
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Gagal memuat data analitik dashboard dari API Laravel.');
          setSummaryData(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Gabungkan search logs lokal dengan mock/API jika menggunakan mock mode
  const combinedSearchLogs = useMemo(() => {
    if (qaViewMode === 'empty') return [];
    if (!isMock) return apiSearchLogs;
    // Gabungkan entri terbaru dari sesi pengguna tanpa duplikasi id
    const seenIds = new Set(localSearchLogs.map((l) => l.id));
    const merged = [...localSearchLogs, ...apiSearchLogs.filter((l) => !seenIds.has(l.id))];
    return merged.slice(0, 12);
  }, [isMock, apiSearchLogs, localSearchLogs, qaViewMode]);

  const filteredOrders = useMemo(() => {
    if (qaViewMode === 'empty' || !summaryData?.orders) return [];
    if (orderFilter === 'actual') {
      return summaryData.orders.filter((o) => !o.isSimulation);
    }
    if (orderFilter === 'simulation') {
      return summaryData.orders.filter((o) => o.isSimulation);
    }
    return summaryData.orders;
  }, [summaryData, orderFilter, qaViewMode]);

  if (loading || qaViewMode === 'loading') {
    return <LoadingState variant="dashboard" />;
  }

  if (qaViewMode === 'error' || error || !summaryData) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <ErrorState
          title="Gagal Memuat Dashboard Analitik"
          message={
            error ||
            'Tidak dapat mengambil statistik dan grafik dari endpoint API Laravel (/api/analytics/summary).'
          }
          endpointHint="GET /api/analytics/summary"
          onRetry={() => {
            if (qaViewMode === 'error') setQaViewMode('normal');
            loadDashboard();
          }}
        />
      </div>
    );
  }

  const isEmptyQa = qaViewMode === 'empty';
  const { stats, categoryDistribution, weeklyTrends, trendingSearches } = summaryData;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Executive Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Monitoring Kinerja & Wawasan Data Pengadaan • CV Wahana Karya</span>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  backendStatus.connected && !isMock
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                <Database className="w-3 h-3" />
                {backendStatus.connected && !isMock ? 'Sumber: API Laravel' : 'Sumber: API Mock Ready'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-tight">
              Executive Dashboard Analitik
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Ringkasan kartu statistik, grafik tren aktivitas, riwayat pengadaan, dan log pencarian calon klien.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto bg-white border border-slate-200 px-3.5 py-2 rounded-2xl text-xs font-semibold text-slate-700 shadow-2xs">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Capstone Asah 2026 • Dicoding</span>
          </div>
        </div>

        {/* Notice Pelabelan Data Simulasi Wajib (Main Quest Capstone) */}
        <div className="mt-5 p-5 rounded-3xl bg-amber-50/90 border border-amber-300/80 flex items-start gap-4 text-xs text-amber-950 shadow-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <span className="font-extrabold text-sm block text-amber-950">
              Validasi & Pelabelan Data Pesanan (Main Quest Dicoding Capstone):
            </span>
            <p className="leading-relaxed">
              Sesuai ketentuan pengujian proyek, sistem ini membedakan secara tegas antara{' '}
              <strong className="text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md font-bold">
                ✓ 2 Riwayat Transaksi Aktual
              </strong>{' '}
              resmi dari CV Wahana Karya dengan{' '}
              <strong className="text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-md font-bold">
                Data Pesanan Simulasi (Sintetis)
              </strong>{' '}
              untuk menjaga kerahasiaan data riil pelanggan dan memvalidasi tampilan analitik dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* 4 Kartu Statistik Utama dari API */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Produk Katalog
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-950 mt-2">
            {isEmptyQa ? 0 : stats.totalProducts}
          </p>
          <span className="inline-block text-[11px] font-semibold text-emerald-600 mt-1">
            ✓ Ready Stock KBLI 47411
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Kategori Aktif
            </span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-950 mt-2">
            {isEmptyQa ? 0 : stats.activeCategories}
          </p>
          <span className="inline-block text-[11px] font-semibold text-indigo-600 mt-1">
            Laptop, Desktop, Jaringan, Server
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Konsultasi AI & SPH
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-950 mt-2">
            {isEmptyQa ? 0 : stats.totalInquiriesThisMonth}
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {isEmptyQa ? '0% bulan ini' : `+18.4% • Konversi ${stats.conversionRate || '30%'}`}
          </span>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Search Logs Terekam
            </span>
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-950 mt-2">
            {isEmptyQa ? 0 : stats.totalSearchQueries}
          </p>
          <span className="inline-block text-[11px] font-semibold text-purple-600 mt-1">
            Pencatatan Query Calon Klien
          </span>
        </div>
      </div>

      {/* Section Grafik Analitik (Weekly Trends Bar Chart & Category Donut Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7">
          <WeeklyTrendsChart data={isEmptyQa ? [] : weeklyTrends} />
        </div>
        <div className="lg:col-span-5">
          <CategoryDonutChart data={isEmptyQa ? [] : categoryDistribution} />
        </div>
      </div>

      {/* Tabel Pesanan (Aktual vs Simulasi) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-black text-slate-950">
              Riwayat Pengadaan & Pesanan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar transaksi aktual dan simulasi untuk pemantauan pengadaan CV Wahana Karya.
            </p>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-2xl text-xs font-bold">
            <button
              onClick={() => setOrderFilter('all')}
              className={`px-3.5 py-2 rounded-xl transition-all ${
                orderFilter === 'all'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({isEmptyQa ? 0 : summaryData.orders.length})
            </button>
            <button
              onClick={() => setOrderFilter('actual')}
              className={`px-3.5 py-2 rounded-xl transition-all ${
                orderFilter === 'actual'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aktual UMKM ({isEmptyQa ? 0 : stats.actualOrdersCount})
            </button>
            <button
              onClick={() => setOrderFilter('simulation')}
              className={`px-3.5 py-2 rounded-xl transition-all ${
                orderFilter === 'simulation'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Simulasi Sintetis ({isEmptyQa ? 0 : summaryData.orders.filter((o) => o.isSimulation).length})
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Belum Ada Data Pesanan"
            description="Tidak ditemukan riwayat transaksi untuk filter yang dipilih."
            actionLabel={orderFilter !== 'all' || isEmptyQa ? 'Tampilkan Semua Data' : null}
            onAction={() => {
              setOrderFilter('all');
              if (isEmptyQa) setQaViewMode('normal');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[11px] font-bold border-b border-slate-200">
                  <th className="py-3.5 px-4">No. Berkas PO</th>
                  <th className="py-3.5 px-4">Instansi / Klien</th>
                  <th className="py-3.5 px-4">Ringkasan Item</th>
                  <th className="py-3.5 px-4">Nilai Kontrak</th>
                  <th className="py-3.5 px-4">Pelabelan Data</th>
                  <th className="py-3.5 px-4">Status Pengadaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-4 font-mono font-bold text-slate-800">
                      {order.orderNumber}
                      <span className="block text-[11px] text-slate-400 font-sans font-normal mt-0.5">
                        {order.orderDate}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 block">{order.clientName}</span>
                      <span className="text-[11px] text-slate-500">{order.clientType}</span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 max-w-xs truncate font-normal">
                      {order.itemSummary}
                    </td>
                    <td className="py-4 px-4 font-extrabold text-slate-950 font-mono">
                      Rp {order.totalAmount.toLocaleString('id-ID')}
                    </td>
                    <td className="py-4 px-4">
                      {order.isSimulation ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          Simulasi (Sintetis)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-950 border border-emerald-300">
                          ✓ Data Aktual UMKM
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Grid Bawah: Kata Kunci Populer & Live Search Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-3.5">
          <h3 className="font-black text-slate-950 text-base flex items-center justify-between">
            <span>Kata Kunci Populer</span>
            <span className="text-xs font-bold text-blue-600">Search Trends</span>
          </h3>
          {isEmptyQa || !trendingSearches?.length ? (
            <EmptyState
              icon={Search}
              title="Belum Ada Tren Pencarian"
              description="Kata kunci pencarian teratas akan muncul setelah klien menelusuri katalog."
            />
          ) : (
            <div className="space-y-2">
              {trendingSearches.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs font-medium"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-slate-400">{idx + 1}.</span>
                    <span className="text-slate-900 font-semibold">{item.keyword}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">{item.count} dicari</span>
                    <span className="text-emerald-600 font-bold">{item.trend}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Search Logs Activity (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 className="font-black text-slate-950 text-base">
                Aktivitas Search Logs Pengguna
              </h3>
              <p className="text-xs text-slate-500">
                Pencatatan real-time pencarian klien untuk analisis tren pengadaan.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
              Live Feed
            </span>
          </div>

          {combinedSearchLogs.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Search Logs Masih Kosong"
              description="Belum ada catatan kata kunci pencarian yang masuk."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                    <th className="py-3 px-3">Kata Kunci</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Hasil</th>
                    <th className="py-3 px-3">Perangkat</th>
                    <th className="py-3 px-3">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {combinedSearchLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-bold text-slate-900">
                        &quot;{log.query}&quot;
                      </td>
                      <td className="py-3 px-3 text-slate-600 capitalize">
                        {log.categoryFilter}
                      </td>
                      <td className="py-3 px-3">
                        {log.resultsCount > 0 ? (
                          <span className="text-emerald-700 font-bold">{log.resultsCount} Ditemukan</span>
                        ) : (
                          <span className="text-rose-600 font-bold">0 Ditemukan</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 truncate max-w-[130px]">
                        {log.device}
                      </td>
                      <td className="py-3 px-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                        {log.timestamp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
