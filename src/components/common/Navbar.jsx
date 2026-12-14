import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Layers,
  Bot,
  BarChart3,
  Menu,
  X,
  Server,
  ShieldCheck,
  Building2,
  SlidersHorizontal,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';
import WhatsAppButton from './WhatsAppButton';
import { API_BASE_URL } from '../../services/api';
import { useAppState } from '../../context/appState';

export default function Navbar() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [qaPanelOpen, setQaPanelOpen] = useState(false);
  const qaPanelRef = useRef(null);

  const { backendStatus, recheckConnection, qaViewMode, setQaViewMode } = useAppState();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (qaPanelRef.current && !qaPanelRef.current.contains(e.target)) {
        setQaPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { to: '/', label: 'Katalog Pengadaan', icon: Layers },
    { to: '/chatbot', label: 'AI Consultant (RAG)', icon: Bot, isAi: true },
    { to: '/dashboard', label: 'Executive Dashboard', icon: BarChart3 },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const qaModes = [
    { id: 'normal', label: 'Normal (API / Mock)' },
    { id: 'loading', label: 'Simulasi Loading State' },
    { id: 'empty', label: 'Simulasi Empty State' },
    { id: 'error', label: 'Simulasi Error State' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top Enterprise Information Bar */}
      <div className="bg-slate-950 text-slate-300 text-[11px] py-1.5 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 overflow-hidden text-ellipsis whitespace-nowrap">
            <span className="flex items-center gap-1.5 text-blue-400 font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              <span>CV. WAHANA KARYA</span>
            </span>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-slate-400 hidden sm:inline">
              Mitra Resmi Pengadaan Komputer & IT (KBLI 47411)
            </span>
            <span className="text-slate-600 hidden md:inline">•</span>
            <span className="text-emerald-400 hidden md:inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Kualifikasi TKDN & Standar KAK
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Status Backend Laravel & QA State Switcher Popover */}
            <div className="relative" ref={qaPanelRef}>
              <button
                type="button"
                onClick={() => setQaPanelOpen((prev) => !prev)}
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700/80 transition-colors cursor-pointer"
                title="Klik untuk cek koneksi Laravel API atau uji Loading/Empty/Error State"
              >
                <span className="text-slate-400 text-[10px]">API:</span>
                {backendStatus.checking ? (
                  <span className="text-amber-400 text-[10px]">Checking...</span>
                ) : backendStatus.connected ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Laravel Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sky-400 text-[10px] font-semibold">
                    <Server className="w-2.5 h-2.5" />
                    Mock Ready
                  </span>
                )}
                {qaViewMode !== 'normal' && (
                  <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-bold text-[9px] uppercase">
                    QA: {qaViewMode}
                  </span>
                )}
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {qaPanelOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-900 text-slate-200 rounded-2xl shadow-2xl border border-slate-700 p-4 z-50 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-blue-400" />
                      Integrasi Backend Laravel
                    </span>
                    <button
                      type="button"
                      onClick={recheckConnection}
                      className="inline-flex items-center gap-1 text-[10px] text-blue-400 hover:text-blue-300 font-semibold"
                    >
                      <RefreshCw className={`w-3 h-3 ${backendStatus.checking ? 'animate-spin' : ''}`} />
                      Tes Ulang
                    </button>
                  </div>

                  <div className="text-[11px] space-y-1 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                    <div className="text-slate-400">Base URL:</div>
                    <div className="font-mono text-sky-300 break-all">{API_BASE_URL}</div>
                    <div className="pt-1 text-slate-300">
                      Status:{' '}
                      <strong className={backendStatus.connected ? 'text-emerald-400' : 'text-amber-300'}>
                        {backendStatus.connected ? 'Tersambung' : 'Fallback Mock Aktif'}
                      </strong>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-1.5 font-bold text-white text-[11px]">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                      <span>Pengujian UI State (Black-Box QA):</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {qaModes.map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setQaViewMode(mode.id);
                            setQaPanelOpen(false);
                          }}
                          className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                            qaViewMode === mode.id
                              ? 'bg-blue-600 text-white font-bold'
                              : 'bg-slate-800/70 hover:bg-slate-800 text-slate-300'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* PIC Status */}
            <div className="hidden lg:flex items-center gap-1.5 text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>PIC: <strong className="text-white">Pak Dwi</strong> (Online)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar with Glassmorphism */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18">
            {/* Logo Brand */}
            <Link to="/" className="flex items-center gap-3.5 group">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 flex items-center justify-center text-white shadow-md shadow-blue-600/20 group-hover:shadow-blue-600/40 transition-all duration-300 group-hover:scale-105">
                  <span className="font-extrabold text-base tracking-wider font-mono">WK</span>
                </div>
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-xl text-slate-950 tracking-tight">
                    Catalog<span className="text-blue-600">IQ</span>
                  </span>
                  <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                    Enterprise
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 -mt-0.5 font-medium tracking-tight">
                  CV. Wahana Karya • Procurement Portal
                </p>
              </div>
            </Link>

            {/* Center Navigation Links */}
            <nav className="hidden md:flex items-center gap-1.5">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                    <span>{link.label}</span>
                    {link.isAi && (
                      <span
                        className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs'
                        }`}
                      >
                        AI
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Action CTA: WhatsApp PIC Pak Dwi */}
            <div className="hidden lg:flex items-center gap-3">
              <WhatsAppButton size="md" className="shadow-xs hover:shadow-emerald-600/20">
                Hubungi Pak Dwi (PIC)
              </WhatsAppButton>
            </div>

            {/* Mobile Menu Trigger */}
            <div className="flex md:hidden items-center gap-2">
              <WhatsAppButton size="sm" showIcon={false}>
                WhatsApp
              </WhatsAppButton>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* QA Alert Strip when QA mode is active */}
      {qaViewMode !== 'normal' && (
        <div className="bg-amber-400 text-slate-950 text-xs font-bold py-1.5 px-4 text-center flex items-center justify-center gap-3">
          <span>Mode Pengujian UI Aktif: Menampilkan tampilan &quot;{qaViewMode.toUpperCase()} STATE&quot;</span>
          <button
            type="button"
            onClick={() => setQaViewMode('normal')}
            className="underline bg-slate-950 text-white px-2.5 py-0.5 rounded-md text-[11px]"
          >
            Kembali ke Normal
          </button>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white/98 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2 shadow-xl">
          <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            Menu Navigasi
          </div>
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{link.label}</span>
                </div>
                {link.isAi && (
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-full font-bold">
                    RAG Assistant
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-3 border-t border-slate-100">
            <WhatsAppButton size="md" className="w-full justify-center">
              Chat Pak Dwi (PIC CV Wahana Karya)
            </WhatsAppButton>
          </div>
        </div>
      )}
    </header>
  );
}
