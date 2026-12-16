import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Bot,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Building2,
  FileText,
  BadgeCheck,
  PackageCheck,
  Plus,
  Minus,
} from 'lucide-react';
import productService from '../services/productService';
import { formatRupiah, getProductStatusStyle } from '../services/normalizers';
import { useAppState } from '../context/appState';
import WhatsAppButton from '../components/common/WhatsAppButton';
import ProductCard from '../components/catalog/ProductCard';
import { LoadingState, EmptyState, ErrorState } from '../components/common/StateFeedback';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { qaViewMode, setQaViewMode } = useAppState();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setQuantity(1);

    try {
      const res = await productService.getProductById(id);
      setProduct(res.data);

      const allRes = await productService.getProducts({
        category: res.data.category,
      });
      const others = (allRes.data || []).filter((p) => String(p.id) === String(id) ? false : true);
      setRelatedProducts(others.slice(0, 3));
    } catch (err) {
      if (err.code === 'NOT_FOUND') {
        setNotFound(true);
      } else {
        setError(err.message || 'Gagal memuat detail produk dari server Laravel.');
      }
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    productService
      .getProductById(id)
      .then(async (res) => {
        if (!active) return;
        setProduct(res.data);
        setError(null);
        setNotFound(false);
        setQuantity(1);

        const allRes = await productService.getProducts({
          category: res.data.category,
        });
        if (active) {
          const others = (allRes.data || []).filter((p) => String(p.id) !== String(id));
          setRelatedProducts(others.slice(0, 3));
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.code === 'NOT_FOUND') {
          setNotFound(true);
        } else {
          setError(err.message || 'Gagal memuat detail produk dari server Laravel.');
        }
        setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading || qaViewMode === 'loading') {
    return <LoadingState variant="detail" />;
  }

  if (qaViewMode === 'error' || error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <ErrorState
          title="Gagal Memuat Detail Produk"
          message={
            error ||
            'Tidak dapat mengambil detail spesifikasi produk dari server Backend Laravel.'
          }
          endpointHint={`GET /api/products/${id}`}
          onRetry={() => {
            if (qaViewMode === 'error') setQaViewMode('normal');
            fetchProduct();
          }}
          secondaryAction={
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Katalog
            </Link>
          }
        />
      </div>
    );
  }

  if (qaViewMode === 'empty' || notFound || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <EmptyState
          icon={HelpCircle}
          title="Produk Tidak Ditemukan"
          description="Perangkat yang Anda tuju belum terdaftar pada katalog pengadaan atau kode produk telah berubah."
          actionLabel="Kembali ke Katalog Utama"
          onAction={() => {
            if (qaViewMode === 'empty') setQaViewMode('normal');
            window.location.href = '/';
          }}
          secondaryAction={
            <WhatsAppButton size="sm">Tanya Ketersediaan ke PIC</WhatsAppButton>
          }
        />
      </div>
    );
  }

  const totalEstimate = formatRupiah((product.price || 0) * quantity);
  const statusStyle = getProductStatusStyle(product);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center text-xs text-slate-500 gap-2 flex-wrap">
        <Link to="/" className="hover:text-blue-600 transition-colors">
          Katalog Pengadaan
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-600">{product.categoryName}</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-bold text-slate-900 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Showcase Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Product Image & Procurement Credential (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="relative aspect-4/3 rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-md">
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
            {product.tkdnStatus && (
              <div className="absolute top-4 left-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-700/95 text-white backdrop-blur-md shadow-lg border border-emerald-500/40">
                  <ShieldCheck className="w-4 h-4" />
                  {product.tkdnStatus}
                </span>
              </div>
            )}
            <div className="absolute top-4 right-4">
              <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold bg-white/95 text-slate-900 shadow-sm border border-slate-200">
                {product.brand}
              </span>
            </div>
          </div>

          {/* Legalitas Pengadaan Card */}
          <div className="p-5 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 rounded-2xl border border-blue-200/60 space-y-3">
            <div className="flex items-center gap-2 text-blue-900 font-bold text-sm">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Jaminan Kualifikasi CV. Wahana Karya</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Terdaftar KBLI 47411 (Perdagangan Eceran Komputer)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Penerbitan SPH, Faktur Pajak Resmi & BAST Instansi</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Garansi Resmi Distributor & Layanan Servis Onsite</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Title, Specs Teaser & CTAs (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-lg">
                {product.categoryName}
              </span>
              <span className="text-xs font-mono text-slate-400">SKU: {product.sku}</span>
              <span className="text-xs text-slate-300">•</span>
              <span className="text-xs font-bold text-slate-700">{product.brand}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Price & Stock Status */}
            <div className="pt-2 flex flex-wrap items-baseline gap-4">
              <div>
                <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Harga Katalog ({product.tax || 'PPN 12%'})
                </span>
                <span className="text-2xl sm:text-3xl font-black text-blue-600">
                  {product.priceFormatted}
                </span>
                <span className="text-xs text-slate-400 ml-1">/ unit</span>
              </div>

              <div className="self-end pb-1">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border ${statusStyle.badgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${statusStyle.dotClass}`}></span>
                  {product.stockStatus} ({product.stock} Unit)
                </span>
              </div>
            </div>
            {product.statusNote && (
              <p className="text-xs text-slate-600 bg-slate-100 px-3.5 py-2.5 rounded-xl border border-slate-200 mt-2">
                <strong className="text-slate-800">Keterangan Status: </strong>
                {product.statusNote}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Deskripsi Pengadaan
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              {product.description}
            </p>
          </div>

          {/* Features Checklist */}
          {product.features && product.features.length > 0 && (
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Keunggulan Spesifikasi
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Box: Direct WhatsApp Order to Pak Dwi + Quantity Calculator */}
          <div className="p-6 rounded-3xl bg-slate-950 text-white space-y-4 shadow-xl border border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold mb-1">
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Konsultasi Cepat Langsung ke PIC</span>
                </div>
                <h4 className="font-bold text-lg text-white">
                  Ajukan Pengadaan / Permintaan SPH Resmi
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Tentukan jumlah unit untuk melihat estimasi anggaran dan kirim detailnya langsung ke Pak Dwi.
                </p>
              </div>

              {/* Unit Quantity Control */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 shrink-0 space-y-1">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Jumlah Unit
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                    aria-label="Kurangi unit"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-12 text-center text-sm font-bold bg-slate-950 border border-slate-700 rounded-lg py-1 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                    aria-label="Tambah unit"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="block text-[11px] text-emerald-400 font-bold pt-0.5">
                  Total: {totalEstimate}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <WhatsAppButton
                product={product}
                quantity={quantity}
                size="lg"
                className="flex-1 justify-center rounded-xl font-bold shadow-md shadow-emerald-700/30"
              >
                Chat WhatsApp Pak Dwi ({quantity} Unit)
              </WhatsAppButton>

              <Link
                to={`/chatbot?product=${product.id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all text-center"
              >
                <Bot className="w-4 h-4 text-blue-400" />
                <span>Tanya Spek ke AI</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications Sheet Table (Format KAK) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
              <FileText className="w-3.5 h-3.5" />
              <span>Kerangka Acuan Kerja (KAK)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-950">
              Spesifikasi Teknis Detail
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Spesifikasi standar pabrikan untuk bahan penyusunan dokumen pengadaan dan tender.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 self-start sm:self-auto">
            <BadgeCheck className="w-4 h-4 text-blue-600" />
            Verified Datasheet
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <tbody className="divide-y divide-slate-100">
              {Object.entries(product.specifications || {}).map(([key, value], idx) => (
                <tr key={key} className={idx % 2 === 0 ? 'bg-slate-50/50' : 'bg-white'}>
                  <td className="py-3.5 px-5 font-bold text-slate-800 w-1/3 sm:w-1/4">
                    {key}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 font-normal">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-5 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-950">
                Pilihan Produk Serupa
              </h3>
              <p className="text-xs text-slate-500">
                Alternatif perangkat dalam kategori {product.categoryName}.
              </p>
            </div>
            <Link to="/" className="text-xs font-bold text-blue-600 hover:underline">
              Lihat Semua →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
