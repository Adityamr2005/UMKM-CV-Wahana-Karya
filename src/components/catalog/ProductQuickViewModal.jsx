import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Bot,
  ExternalLink,
  Plus,
  Minus,
  Building2,
} from 'lucide-react';
import WhatsAppButton from '../common/WhatsAppButton';
import { formatRupiah, getProductStatusStyle } from '../../services/normalizers';

/**
 * Komponen Modal Detail Produk (Quick View) pada alur katalog
 * Memungkinkan calon klien melihat spesifikasi inti, menghitung estimasi kuantitas pengadaan,
 * dan langsung menghubungi WhatsApp PIC (Pak Dwi) tanpa meninggalkan halaman katalog.
 */
export default function ProductQuickViewModal({ product, isOpen, onClose }) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const totalEstimate = formatRupiah((product.price || 0) * quantity);
  const statusStyle = getProductStatusStyle(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
    >
      <div
        className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 text-white border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold">
              {product.categoryName}
            </span>
            <span className="font-mono text-slate-400">SKU: {product.sku}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Tutup pratinjau"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Image */}
            <div className="md:col-span-5 space-y-3">
              <div className="relative aspect-4/3 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                {product.tkdnStatus && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-700/95 text-white shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {product.tkdnStatus}
                  </span>
                )}
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-[11px] text-blue-900 flex items-start gap-2">
                <Building2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>Pengadaan resmi CV Wahana Karya (KBLI 47411) disertai SPH & Faktur Pajak.</span>
              </div>
            </div>

            {/* Info & Quantity Estimator */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <h2 id="quick-view-title" className="text-xl font-black text-slate-950 leading-snug">
                  {product.name}
                </h2>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Price & Stock */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Harga Katalog ({product.tax || 'PPN 12%'})
                  </span>
                  <span className="text-xl font-black text-blue-700">{product.priceFormatted}</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${statusStyle.badgeClass}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {product.stockStatus} ({product.stock} Unit)
                </span>
              </div>
              {product.statusNote && (
                <p className="text-[11px] text-slate-600 bg-slate-100 px-3 py-2 rounded-xl border border-slate-200">
                  {product.statusNote}
                </p>
              )}

              {/* Quantity Calculator for Procurement */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white border border-slate-200">
                <div>
                  <span className="block text-xs font-bold text-slate-800">Jumlah Kebutuhan Unit</span>
                  <span className="text-[11px] text-slate-500">
                    Total Estimasi: <strong className="text-slate-900">{totalEstimate}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-12 text-center text-sm font-bold text-slate-900 border border-slate-300 rounded-lg py-1"
                  />
                  <button
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Key Specifications Preview */}
              <div className="space-y-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Spesifikasi Inti
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                  {Object.entries(product.specifications || {})
                    .slice(0, 4)
                    .map(([k, v]) => (
                      <div key={k} className="flex px-3 py-2 bg-white">
                        <span className="w-1/3 font-semibold text-slate-700">{k}</span>
                        <span className="w-2/3 text-slate-600">{v}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Link
              to={`/product/${product.id}`}
              onClick={onClose}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 transition-colors"
            >
              <span>Halaman Detail & KAK</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={`/chatbot?product=${product.id}`}
              onClick={onClose}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Tanya AI</span>
            </Link>
          </div>

          <WhatsAppButton
            product={product}
            quantity={quantity}
            size="md"
            className="w-full sm:w-auto rounded-xl font-bold"
          >
            WhatsApp Pak Dwi ({quantity} Unit)
          </WhatsAppButton>
        </div>
      </div>
    </div>
  );
}
