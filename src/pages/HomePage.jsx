import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Bot,
  Search,
  ArrowRight,
  ShieldCheck,
  BadgeCheck,
  Database,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import productService from '../services/productService';
import searchLogService from '../services/searchLogService';
import { useAppState } from '../context/appState';
import SearchBar from '../components/catalog/SearchBar';
import CategoryFilter from '../components/catalog/CategoryFilter';
import ProductCard from '../components/catalog/ProductCard';
import ProductQuickViewModal from '../components/catalog/ProductQuickViewModal';
import WhatsAppButton from '../components/common/WhatsAppButton';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateFeedback';

export default function HomePage() {
  const { qaViewMode, setQaViewMode, addLocalSearchLog, backendStatus } = useAppState();

  const [products, setProducts] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState(null);
  const [categories, setCategories] = useState([
    { id: 'all', name: 'Semua Kategori' },
  ]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isMockData, setIsMockData] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const isFirstRender = useRef(true);

  const fetchProducts = useCallback(
    async ({ search = '', category = 'all', sort = 'default', shouldLogSearch = false } = {}) => {
      setLoading(true);
      setError(null);
      try {
        const res = await productService.getProducts({
          search,
          category,
          sortBy: sort,
        });
        const list = res.data || [];
        setProducts(list);
        setIsMockData(Boolean(res.isMock));

        if (shouldLogSearch && search.trim().length >= 2) {
          searchLogService.recordSearch({
            query: search,
            categoryFilter: category,
            resultsCount: list.length,
          });
          addLocalSearchLog({
            query: search.trim(),
            categoryFilter: category,
            resultsCount: list.length,
          });
        }
      } catch (err) {
        setError(err.message || 'Gagal memuat katalog produk dari API Laravel.');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    },
    [addLocalSearchLog]
  );

  // Initial load categories & products (hanya sekali saat mount)
  useEffect(() => {
    let active = true;

    async function loadInitial() {
      setLoading(true);
      setError(null);
      try {
        const [catRes, prodRes] = await Promise.all([
          productService.getCategories(),
          productService.getProducts({ search: '', category: 'all', sortBy: 'default' }),
        ]);

        if (active) {
          const allList = prodRes.data || [];
          const countsMap = allList.reduce(
            (acc, item) => {
              const key = item.category;
              acc[key] = (acc[key] || 0) + 1;
              return acc;
            },
            { all: allList.length }
          );
          setCategoryCounts(countsMap);
          setCategories(catRes.data || [{ id: 'all', name: 'Semua Kategori' }]);
          setProducts(allList);
          setIsMockData(Boolean(prodRes.isMock));
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Gagal menghubungi API Laravel.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  // Re-fetch ketika filter, sort, atau search berubah (skip initial mount)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      fetchProducts({
        search: searchQuery,
        category: selectedCategory,
        sort: sortBy,
        shouldLogSearch: true,
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, sortBy, fetchProducts]);

  const categoriesWithCounts = useMemo(() => {
    return categories.map((cat) => ({
      ...cat,
      count:
        typeof cat.count === 'number'
          ? cat.count
          : categoryCounts
            ? categoryCounts[cat.id] ?? 0
            : undefined,
    }));
  }, [categories, categoryCounts]);

  const activeCategoryName = useMemo(() => {
    const found = categories.find((c) => c.id === selectedCategory);
    return found ? found.name : selectedCategory;
  }, [categories, selectedCategory]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSortBy('default');
    if (qaViewMode !== 'normal') {
      setQaViewMode('normal');
    }
  };

  const brandPartners = ['Lenovo', 'ASUS', 'Dell', 'HP', 'Epson', 'MikroTik', 'Synology', 'Schneider APC'];

  const showLoading = loading || qaViewMode === 'loading';
  const showError = !showLoading && (qaViewMode === 'error' || Boolean(error));
  const showEmpty = !showLoading && !showError && (qaViewMode === 'empty' || products.length === 0);

  return (
    <div className="space-y-16 pb-20">
      {/* Enterprise Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white pt-14 pb-20 sm:pb-24 border-b border-slate-800">
        <div className="absolute inset-0 bg-grid-dark opacity-40"></div>
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-semibold backdrop-blur-md shadow-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Mitra Resmi Pengadaan Komputer KBLI 47411 • CV Wahana Karya</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              Platform Katalog Cerdas & <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">
                Konsultasi Pengadaan IT
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
              Akses cepat spesifikasi resmi laptop ber-TKDN, PC desktop kantor, server jaringan, hingga printer multifungsi. Dilengkapi asisten <strong className="text-white">AI Chatbot (RAG)</strong> dan tombol langsung ke PIC resmi (Pak Dwi) untuk penerbitan Surat Penawaran Harga (SPH).
            </p>

            {/* Interactive Search Bar in Hero */}
            <div className="pt-2 max-w-2xl">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onClear={() => setSearchQuery('')}
                placeholder="Cari laptop TKDN, ThinkPad, Core i5, Switch 24 port, printer epson..."
              />
            </div>

            {/* Quick Metrics & Pillars */}
            <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <span className="block font-black text-lg text-emerald-400">&gt; 40%</span>
                <span className="text-slate-400 text-[11px]">Kualifikasi TKDN Resmi</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <span className="block font-black text-lg text-blue-400">100%</span>
                <span className="text-slate-400 text-[11px]">Garansi Distributor Resmi</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <span className="block font-black text-lg text-indigo-400">AI RAG</span>
                <span className="text-slate-400 text-[11px]">Konsultasi Spek 24/7</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                <span className="block font-black text-lg text-emerald-400">Pak Dwi</span>
                <span className="text-slate-400 text-[11px]">PIC WhatsApp Responsif</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Partners Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 shrink-0">
              Merek Resmi Pengadaan:
            </span>
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-6 text-slate-600 font-bold text-sm">
              {brandPartners.map((brand, i) => (
                <span key={i} className="hover:text-blue-600 transition-colors">
                  {brand}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Explorer Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Filter Controls */}
        <div className="mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                  Katalog Produk Terdaftar
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    backendStatus.connected && !isMockData
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                  }`}
                >
                  <Database className="w-3 h-3" />
                  {backendStatus.connected && !isMockData ? 'Live API Laravel' : 'Mode Mock Ready'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Pilih perangkat komputer dan perlengkapan IT untuk pengadaan kantor dan instansi.
              </p>
            </div>

            <Link
              to="/chatbot"
              className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-102"
            >
              <Bot className="w-4 h-4" />
              <span>Butuh Rekomendasi? Tanya AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <CategoryFilter
            categories={categoriesWithCounts}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            sortBy={sortBy}
            onSortChange={setSortBy}
            totalResults={showEmpty ? 0 : products.length}
          />
        </div>

        {/* Loading, Error, Empty, or Product Grid */}
        {showLoading ? (
          <LoadingState variant="catalog" />
        ) : showError ? (
          <ErrorState
            title="Gagal Mengambil Data Katalog"
            message={
              error ||
              'Koneksi ke endpoint API Laravel mengalami gangguan atau timeout. Pastikan backend Laravel aktif lalu muat ulang.'
            }
            endpointHint="GET /api/products"
            onRetry={() => {
              if (qaViewMode === 'error') setQaViewMode('normal');
              fetchProducts({ search: searchQuery, category: selectedCategory, sort: sortBy });
            }}
            secondaryAction={
              <WhatsAppButton size="sm">Hubungi Pak Dwi (PIC)</WhatsAppButton>
            }
          />
        ) : showEmpty ? (
          <EmptyState
            icon={Search}
            title={
              !searchQuery && selectedCategory !== 'all'
                ? `Belum Ada Produk di Kategori "${activeCategoryName}"`
                : 'Produk Tidak Ditemukan'
            }
            description={
              searchQuery
                ? `Tidak ada produk yang cocok dengan kata kunci "${searchQuery}" pada kategori ${activeCategoryName}.`
                : `Saat ini kategori ${activeCategoryName} masih memiliki 0 produk terdaftar di katalog. Untuk pengadaan khusus atau pemesanan indent, silakan hubungi Pak Dwi (PIC CV Wahana Karya).`
            }
            actionLabel="Lihat Semua Kategori"
            onAction={handleResetFilters}
            secondaryAction={
              <WhatsAppButton
                customText={`Halo Pak Dwi (PIC CV Wahana Karya), saya ingin menanyakan ketersediaan / indent pengadaan untuk kategori ${activeCategoryName}${searchQuery ? ` (${searchQuery})` : ''}.`}
                size="sm"
              >
                Ajukan Indent ke Pak Dwi
              </WhatsAppButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={(prod) => setQuickViewProduct(prod)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Enterprise Procurement Process */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 rounded-3xl text-white p-8 sm:p-12 shadow-xl border border-slate-800">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider mb-2">
              <BadgeCheck className="w-4 h-4 text-blue-400" />
              <span>Standar Pengadaan Barang & Jasa</span>
            </div>
            <h3 className="text-2xl sm:text-4xl font-extrabold text-white mt-1">
              Alur Pengadaan Resmi di CV Wahana Karya
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2">
              Prosedur terstruktur, transparan, dan memenuhi syarat administrasi pengadaan instansi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-lg text-white">
                1
              </div>
              <h4 className="font-bold text-white text-base">Pilih Produk</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tinjau katalog untuk melihat spesifikasi, nilai TKDN, dan estimasi harga perangkat sesuai KAK unit kerja Anda.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-lg text-white">
                2
              </div>
              <h4 className="font-bold text-white text-base">Konsultasi AI</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tanyakan perbandingan spesifikasi atau kesesuaian anggaran kantor menggunakan Asisten Cerdas RAG.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-lg text-white">
                3
              </div>
              <h4 className="font-bold text-white text-base">Terbit SPH & PO</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Hubungi Pak Dwi (PIC) via WhatsApp untuk menerbitkan Surat Penawaran Harga (SPH) resmi dan Surat Pesanan (PO).
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center font-black text-lg text-white">
                4
              </div>
              <h4 className="font-bold text-white text-base">BAST & Faktur</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Pengiriman unit, instalasi di lokasi, penerbitan Berita Acara Serah Terima (BAST), dan Faktur Pajak resmi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Komponen Modal Quick View Detail Produk */}
      <ProductQuickViewModal
        key={quickViewProduct?.id || 'closed'}
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
