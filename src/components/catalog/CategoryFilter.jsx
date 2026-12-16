import React from 'react';
import { Filter, ArrowUpDown } from 'lucide-react';

export default function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  totalResults,
}) {
  return (
    <div className="space-y-4">
      {/* Category Pills & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        {/* Categories Horizontal Scroll */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1 uppercase tracking-wider shrink-0">
            <Filter className="w-3.5 h-3.5" /> Kategori:
          </span>
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const hasCount = typeof cat.count === 'number';
            const isZeroCount = hasCount && cat.count === 0;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/30'
                    : isZeroCount
                      ? 'bg-slate-50 text-slate-500 border border-dashed border-slate-300 hover:bg-slate-100 hover:text-slate-800'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
                title={
                  isZeroCount
                    ? `${cat.name} (0 produk terdaftar — tersedia opsi indent via PIC)`
                    : cat.name
                }
              >
                <span>{cat.name}</span>
                {hasCount && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : isZeroCount
                          ? 'bg-slate-200/80 text-slate-500'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {cat.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sort & Count */}
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            Menampilkan <strong className="text-slate-800">{totalResults}</strong> produk
          </span>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="default">Urutan Standar</option>
              <option value="price_asc">Harga: Termurah</option>
              <option value="price_desc">Harga: Tertinggi</option>
              <option value="name_asc">Nama (A - Z)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
