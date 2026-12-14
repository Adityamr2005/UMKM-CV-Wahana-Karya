import React from 'react';
import { AlertTriangle, RefreshCw, Inbox, Loader2, ServerOff } from 'lucide-react';

/**
 * Komponen Loading State yang konsisten dan responsif
 */
export function LoadingState({ message = 'Memuat data dari sistem...', variant = 'spinner' }) {
  if (variant === 'catalog') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" aria-busy="true">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <div
            key={n}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 animate-pulse"
          >
            <div className="aspect-16/10 bg-slate-200 rounded-xl"></div>
            <div className="flex justify-between">
              <div className="h-3 bg-slate-200 rounded w-1/3"></div>
              <div className="h-3 bg-slate-200 rounded w-1/4"></div>
            </div>
            <div className="h-5 bg-slate-200 rounded w-4/5"></div>
            <div className="h-3 bg-slate-200 rounded w-full"></div>
            <div className="h-16 bg-slate-100 rounded-xl"></div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="h-9 bg-slate-200 rounded-xl"></div>
              <div className="h-9 bg-slate-200 rounded-xl"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-8" aria-busy="true">
        <div className="h-5 bg-slate-200 rounded w-1/3"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <div className="aspect-4/3 bg-slate-200 rounded-3xl"></div>
            <div className="h-28 bg-slate-200 rounded-2xl"></div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4"></div>
            <div className="h-10 bg-slate-200 rounded w-1/3"></div>
            <div className="h-24 bg-slate-200 rounded-2xl"></div>
            <div className="h-36 bg-slate-200 rounded-3xl"></div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6" aria-busy="true">
        <div className="h-10 bg-slate-200 rounded-xl w-1/3"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-3xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 bg-slate-200 rounded-3xl"></div>
          <div className="lg:col-span-5 h-72 bg-slate-200 rounded-3xl"></div>
        </div>
        <div className="h-64 bg-slate-200 rounded-3xl"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center bg-white rounded-3xl border border-slate-200" aria-busy="true">
      <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
      <p className="text-sm font-semibold text-slate-700">{message}</p>
      <p className="text-xs text-slate-400 mt-1">Mohon tunggu sebentar...</p>
    </div>
  );
}

/**
 * Komponen Empty State ketika pencarian/filter atau data API kosong
 */
export function EmptyState({
  icon: CustomIcon = Inbox,
  title = 'Data Belum Tersedia',
  description = 'Tidak ada data yang cocok dengan kriteria atau filter saat ini.',
  actionLabel = null,
  onAction = null,
  secondaryAction = null,
}) {
  return (
    <div className="text-center py-14 px-6 bg-white rounded-3xl border border-dashed border-slate-300 shadow-2xs">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
        <CustomIcon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
      <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              onClick={onAction}
              className="px-4 py-2.5 text-xs font-bold rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-xs"
            >
              {actionLabel}
            </button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

/**
 * Komponen Error State ketika API Laravel gagal atau terjadi gangguan jaringan
 */
export function ErrorState({
  title = 'Gagal Memuat Data dari Server',
  message = 'Terjadi gangguan koneksi saat mengambil data dari API Laravel. Pastikan server backend berjalan atau coba muat ulang.',
  endpointHint = null,
  onRetry = null,
  secondaryAction = null,
}) {
  return (
    <div
      role="alert"
      className="text-center py-14 px-6 bg-rose-50/60 rounded-3xl border border-rose-200 shadow-xs"
    >
      <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
        <ServerOff className="w-8 h-8" />
      </div>
      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold mb-2">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>Gangguan Koneksi / Error State</span>
      </div>
      <h3 className="text-lg font-extrabold text-slate-950">{title}</h3>
      <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto mt-1.5 leading-relaxed">
        {message}
      </p>
      {endpointHint && (
        <p className="mt-2 text-[11px] font-mono text-rose-700 bg-white/80 inline-block px-3 py-1 rounded-lg border border-rose-200">
          Endpoint: {endpointHint}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Muat Ulang</span>
          </button>
        )}
        {secondaryAction}
      </div>
    </div>
  );
}
