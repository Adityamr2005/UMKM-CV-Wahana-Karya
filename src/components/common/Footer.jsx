import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Phone,
  Clock,
  MapPin,
  Award,
  CheckCircle2,
} from 'lucide-react';
import WhatsAppButton from './WhatsAppButton';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80 mt-24">
      {/* Top Banner Layanan Pengadaan */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-950 py-8 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Layanan Pengadaan Terstandarisasi</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Siap Mengajukan Pengadaan untuk Kantor atau Instansi Anda?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Dapatkan Surat Penawaran Harga (SPH) resmi dan konsultasi spesifikasi KAK langsung dari PIC.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <WhatsAppButton size="lg" className="shadow-lg">
              Hubungi PIC Pengadaan (Pak Dwi)
            </WhatsAppButton>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Kolom 1: Profil Legal UMKM */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg">
                WK
              </div>
              <div>
                <span className="font-extrabold text-white text-lg tracking-tight">
                  CV. Wahana Karya
                </span>
                <p className="text-xs text-slate-400 font-medium">Pengadaan Barang & Jasa IT</p>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              UMKM pengadaan komputer, laptop bisnis dengan sertifikasi TKDN, server jaringan, dan perlengkapan kantor. Berpengalaman melayani instansi pemerintah daerah, BUMN, dan korporasi swasta.
            </p>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>KBLI 47411 Terdaftar Resmi</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Perdagangan Eceran Komputer dan Perlengkapannya
              </p>
            </div>
          </div>

          {/* Kolom 2: Kontak Resmi PIC */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider text-slate-400">
              Kontak PIC Resmi Pengadaan
            </h4>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block font-bold text-white text-sm">Pak Dwi</span>
                  <span className="text-slate-400 text-xs">PIC Resmi CV Wahana Karya</span>
                  <span className="block text-emerald-400 font-mono mt-0.5">+62 812-3456-7890</span>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
                <Clock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block font-semibold text-white">Jam Operasional</span>
                  <span className="text-slate-400">Senin - Jumat: 08:00 - 17:00 WIB</span>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block font-semibold text-white">Layanan Pengadaan</span>
                  <span className="text-slate-400">Instansi Pemerintah, Pendidikan, & BUMN</span>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom 3: Navigasi Cepat & Layanan */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider text-slate-400">
              Menu & Layanan Portal
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/" className="hover:text-blue-400 transition-colors flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  Katalog Perangkat Komputer
                </Link>
              </li>
              <li>
                <Link to="/chatbot" className="hover:text-blue-400 transition-colors flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Konsultasi AI (RAG Assistant)
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-blue-400 transition-colors flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Executive Dashboard Analitik
                </Link>
              </li>
              <li className="pt-2 border-t border-slate-800 text-slate-400">
                <span className="font-semibold text-slate-300 block mb-1">Dokumen Resmi:</span>
                <span className="block text-[11px] text-slate-400">• Surat Penawaran Harga (SPH)</span>
                <span className="block text-[11px] text-slate-400">• Faktur Pajak Resmi & BAST</span>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Capstone Dicoding Info Card */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider text-slate-400">
              Informasi Capstone Dicoding
            </h4>
            <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs space-y-2.5">
              <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                <Award className="w-4 h-4" />
                <span>Asah 2026 Dicoding × GoTo</span>
              </div>
              <div className="space-y-1 text-[11px] text-slate-400">
                <p>
                  <strong className="text-slate-300">ID Tim:</strong> A26-CS258
                </p>
                <p>
                  <strong className="text-slate-300">Use Case:</strong> Platform Katalog Cerdas CV Wahana Karya
                </p>
                <p>
                  <strong className="text-slate-300">Frontend Dev:</strong> Victor Kenji Santoso
                </p>
                <p>
                  <strong className="text-slate-300">Backend Dev:</strong> Muhammad Arrafi Rakka
                </p>
                <p>
                  <strong className="text-slate-300">Tech Stack:</strong> React 19 + Laravel + RAG AI
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-slate-900 bg-black/40 py-5 px-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>© 2026 CV. Wahana Karya — Catalog IQ Platform. Hak Cipta Dilindungi.</p>
          <p className="text-slate-400">
            Dibuat untuk Program Capstone Asah 2026 • Dicoding Indonesia & GoTo
          </p>
        </div>
      </div>
    </footer>
  );
}
