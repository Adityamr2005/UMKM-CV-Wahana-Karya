import React from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  HardDrive,
  ShieldCheck,
  ArrowRight,
  Eye,
} from 'lucide-react';
import WhatsAppButton from '../common/WhatsAppButton';
import { getProductStatusStyle } from '../../services/normalizers';

export default function ProductCard({ product, onQuickView = null }) {
  const statusStyle = getProductStatusStyle(product);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-500/60 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden">
      {/* Gambar & Overlay Badges */}
      <div className="relative aspect-16/10 bg-slate-100 overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Badge TKDN & Kualifikasi Resmi */}
        {product.tkdnStatus && (
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-700/90 text-white backdrop-blur-md shadow-md border border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              {product.tkdnStatus}
            </span>
          </div>
        )}

        {/* Brand Badge */}
        <div className="absolute top-3 right-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white/95 text-slate-900 backdrop-blur-md shadow-xs border border-slate-200">
            {product.brand}
          </span>
        </div>

        {/* Quick View Trigger */}
        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/95 hover:bg-blue-600 text-slate-800 hover:text-white shadow-md border border-slate-200 transition-colors"
            title="Pratinjau cepat spesifikasi produk"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau</span>
          </button>
        )}

        {/* Stock Status Indicator Pill */}
        <div className="absolute bottom-3 left-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold backdrop-blur-md border ${statusStyle.pillClass}`}
            title={product.stockStatus}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dotClass}`}></span>
            {statusStyle.shortLabel}
          </span>
        </div>
      </div>

      {/* Konten Kartu */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          {/* Kategori & SKU */}
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
              {product.categoryName}
            </span>
            <span className="font-mono text-slate-400">{product.sku}</span>
          </div>

          {/* Nama Produk */}
          <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
            <Link to={`/product/${product.id}`} className="hover:underline">
              {product.name}
            </Link>
          </h3>

          {/* Deskripsi Singkat */}
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {product.shortDesc}
          </p>

          {/* Micro Specs Card */}
          <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-600">
            {product.specifications['Prosesor'] && (
              <div className="flex items-center gap-2 truncate">
                <Cpu className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate font-medium">{product.specifications['Prosesor']}</span>
              </div>
            )}
            {product.specifications['RAM'] && (
              <div className="flex items-center gap-2 truncate">
                <HardDrive className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">
                  {product.specifications['RAM']} | {product.specifications['Penyimpanan'] || ''}
                </span>
              </div>
            )}
            {product.specifications['Garansi'] && (
              <div className="flex items-center gap-2 truncate text-[11px] text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{product.specifications['Garansi']}</span>
              </div>
            )}
          </div>
        </div>

        {/* Harga & Tombol Tindakan */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div>
            <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Harga Katalog ({product.tax || 'PPN 12%'})
            </span>
            <div className="flex items-baseline justify-between mt-0.5">
              <span className="text-lg font-black text-slate-950">
                {product.priceFormatted}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Stok: {product.stock} unit
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/product/${product.id}`}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold px-3 py-2.5 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-100 hover:border-blue-400 hover:text-blue-700 transition-all text-center"
            >
              <span>Detail</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <WhatsAppButton product={product} size="sm" className="rounded-xl font-bold py-2.5">
              Chat PIC
            </WhatsAppButton>
          </div>
        </div>
      </div>
    </div>
  );
}
