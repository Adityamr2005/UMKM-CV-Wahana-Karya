import React, { useState } from 'react';
import { BarChart3, PieChart, Inbox } from 'lucide-react';

/**
 * Grafik Batang & Tren Aktivitas Mingguan (Search Queries, Chatbot RAG, & Inquiry SPH)
 * Mengonsumsi data dari API Laravel / Mock Dashboard tanpa dependency eksternal berat.
 */
export function WeeklyTrendsChart({ data = [] }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col items-center justify-center min-h-[300px] text-center">
        <Inbox className="w-8 h-8 text-slate-300 mb-2" />
        <p className="text-sm font-bold text-slate-700">Data Grafik Belum Tersedia</p>
        <p className="text-xs text-slate-400 mt-1">Belum ada catatan aktivitas mingguan dari API.</p>
      </div>
    );
  }

  const maxValue = Math.max(
    ...data.flatMap((d) => [d.searches || 0, d.chatbotSessions || 0, d.inquiries || 0]),
    20
  );
  // Bulatkan ke atas kelipatan 20 agar grid rapi
  const scaleMax = Math.ceil(maxValue / 20) * 20;
  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
      {/* Header Grafik */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <h3 className="font-black text-slate-950 text-base">
              Grafik Tren Pencarian & Konsultasi Mingguan
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Perbandingan aktivitas pencarian katalog, sesi AI Chatbot, dan pengajuan SPH.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600"></span>
            Pencarian
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500"></span>
            AI Chatbot
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
            Inquiry/SPH
          </span>
        </div>
      </div>

      {/* Area Chart Interaktif */}
      <div className="relative pt-4">
        <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-6 pl-9 pr-2 pb-2 border-b border-slate-200">
          {/* Y-Axis Gridlines */}
          {gridSteps.map((ratio) => {
            const val = Math.round(scaleMax * ratio);
            return (
              <div
                key={ratio}
                className="absolute left-0 right-0 flex items-center pointer-events-none"
                style={{ bottom: `${ratio * 100}%` }}
              >
                <span className="w-8 text-right pr-2 text-[10px] font-mono text-slate-400">
                  {val}
                </span>
                <div className="flex-1 border-t border-dashed border-slate-200/80"></div>
              </div>
            );
          })}

          {/* Bar Groups */}
          {data.map((item, idx) => {
            const searchPct = ((item.searches || 0) / scaleMax) * 100;
            const chatPct = ((item.chatbotSessions || 0) / scaleMax) * 100;
            const inquiryPct = ((item.inquiries || 0) / scaleMax) * 100;
            const isHovered = hoveredIndex === idx;

            return (
              <div
                key={item.period}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="relative z-10 flex-1 h-full flex items-end justify-center gap-1.5 sm:gap-2 group cursor-pointer"
              >
                {/* Hover Tooltip */}
                {isHovered && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-30 w-44 bg-slate-950 text-white rounded-xl p-2.5 shadow-xl text-[11px] pointer-events-none border border-slate-800">
                    <div className="font-bold text-white border-b border-slate-800 pb-1 mb-1">
                      {item.period} ({item.dateRange})
                    </div>
                    <div className="flex justify-between text-blue-300">
                      <span>Pencarian:</span>
                      <span className="font-bold font-mono">{item.searches}</span>
                    </div>
                    <div className="flex justify-between text-indigo-300">
                      <span>AI Chatbot:</span>
                      <span className="font-bold font-mono">{item.chatbotSessions}</span>
                    </div>
                    <div className="flex justify-between text-emerald-300">
                      <span>Inquiry SPH:</span>
                      <span className="font-bold font-mono">{item.inquiries}</span>
                    </div>
                  </div>
                )}

                {/* Highlight background */}
                <div
                  className={`absolute inset-y-0 -inset-x-1 rounded-xl transition-colors ${
                    isHovered ? 'bg-slate-100/70' : 'bg-transparent'
                  }`}
                ></div>

                {/* Bar 1: Searches */}
                <div
                  className="relative z-10 w-3 sm:w-5 bg-blue-600 hover:bg-blue-500 rounded-t-md transition-all duration-500"
                  style={{ height: `${Math.max(searchPct, 4)}%` }}
                  title={`Pencarian: ${item.searches}`}
                ></div>

                {/* Bar 2: AI Chatbot */}
                <div
                  className="relative z-10 w-3 sm:w-5 bg-indigo-500 hover:bg-indigo-400 rounded-t-md transition-all duration-500"
                  style={{ height: `${Math.max(chatPct, 4)}%` }}
                  title={`AI Chatbot: ${item.chatbotSessions}`}
                ></div>

                {/* Bar 3: Inquiries */}
                <div
                  className="relative z-10 w-3 sm:w-5 bg-emerald-500 hover:bg-emerald-400 rounded-t-md transition-all duration-500"
                  style={{ height: `${Math.max(inquiryPct, 4)}%` }}
                  title={`Inquiry SPH: ${item.inquiries}`}
                ></div>
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex justify-between gap-2 sm:gap-6 pl-9 pr-2 pt-2.5">
          {data.map((item, idx) => (
            <div key={item.period} className="flex-1 text-center">
              <span
                className={`block text-xs font-bold ${
                  hoveredIndex === idx ? 'text-blue-600' : 'text-slate-800'
                }`}
              >
                {item.period}
              </span>
              <span className="block text-[10px] text-slate-400">{item.dateRange}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Grafik Donat (SVG Donut Chart) Distribusi Kategori Katalog
 */
export function CategoryDonutChart({ data = [] }) {
  const [activeIdx, setActiveIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col items-center justify-center min-h-[300px] text-center">
        <Inbox className="w-8 h-8 text-slate-300 mb-2" />
        <p className="text-sm font-bold text-slate-700">Distribusi Kategori Kosong</p>
      </div>
    );
  }

  const totalCount = data.reduce((acc, item) => acc + (Number(item.count) || 0), 0);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  // Hitung offset setiap segmen secara murni (immutable)
  const segments = data.reduce(
    (acc, item, idx) => {
      const pct = totalCount > 0 ? ((item.count || 0) / totalCount) * 100 : item.percentage || 0;
      const strokeLength = (pct / 100) * circumference;
      const strokeOffset = -((acc.cumulativePct / 100) * circumference);
      return {
        cumulativePct: acc.cumulativePct + pct,
        items: [
          ...acc.items,
          {
            ...item,
            idx,
            computedPct: Math.round(pct),
            strokeLength,
            strokeOffset,
            color: item.color || '#2563eb',
          },
        ],
      };
    },
    { cumulativePct: 0, items: [] }
  ).items;

  const activeItem = activeIdx !== null ? segments[activeIdx] : null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-indigo-600" />
            <h3 className="font-black text-slate-950 text-base">
              Proporsi Kategori Katalog
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Distribusi inventaris perangkat IT CV Wahana Karya.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* SVG Donut */}
        <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="transparent"
              stroke="#f1f5f9"
              strokeWidth="22"
            />
            {segments.map((seg) => {
              const isSelected = activeIdx === seg.idx;
              return (
                <circle
                  key={seg.name}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={isSelected ? '26' : '22'}
                  strokeDasharray={`${seg.strokeLength} ${circumference}`}
                  strokeDashoffset={seg.strokeOffset}
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setActiveIdx(seg.idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                />
              );
            })}
          </svg>

          {/* Center Summary */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
            <span className="text-2xl font-black text-slate-950 leading-none">
              {activeItem ? `${activeItem.computedPct}%` : totalCount}
            </span>
            <span className="text-[10px] font-bold text-slate-500 mt-1 line-clamp-2 max-w-[90px]">
              {activeItem ? activeItem.name : 'Total Unit Katalog'}
            </span>
          </div>
        </div>

        {/* Interactive Legend */}
        <div className="flex-1 w-full space-y-2">
          {segments.map((seg) => {
            const isSelected = activeIdx === seg.idx;
            return (
              <div
                key={seg.name}
                onMouseEnter={() => setActiveIdx(seg.idx)}
                onMouseLeave={() => setActiveIdx(null)}
                className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${
                  isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  ></span>
                  <span className="font-semibold text-slate-800 truncate">{seg.name}</span>
                </div>
                <span className="font-mono font-bold text-slate-600 shrink-0 ml-2">
                  {seg.count} ({seg.computedPct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
