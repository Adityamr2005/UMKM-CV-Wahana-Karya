# Catalog IQ - CV. Wahana Karya 🚀
> **Platform Katalog Cerdas dan Responsif untuk Mempermudah Akses Informasi serta Konsultasi Pengadaan Barang pada CV Wahana Karya.**
> 
> *Program Capstone Asah 2026 led by Dicoding supported by GoTo*  
> **ID Tim Capstone:** `A26-CS258`  
> **UMKM:** CV. Wahana Karya (KBLI 47411 - Perdagangan Eceran Komputer dan Perlengkapannya)  
> **Penanggung Jawab Frontend:** Victor Kenji Santoso (`fs239b6y1753`)  
> **Penanggung Jawab Backend:** Muhammad Arrafi Rakka (`fs006b6y1921`)  

---

## 📋 Ringkasan Checklist Tugas Kenji (Frontend)

Seluruh checklist tugas Kenji (Tahap 1 & Tahap 2) telah selesai diimplementasikan secara komprehensif:

### Tahap 1 — Setup & Fondasi
- [x] **Setup project React + Vite dan repository GitHub**
- [x] **Setup struktur folder, routing, dan styling frontend (Tailwind CSS v4 + Lucide Icons)**
- [x] **Buat layout utama website, navbar responsif, dan footer resmi UMKM**
- [x] **Buat rancangan halaman katalog, detail produk, chatbot AI (RAG), dan dashboard analitik**
- [x] **Buat komponen dasar seperti product card, search bar debounced, category filter, badge, dan modal chat**
- [x] **Siapkan API client (Axios) serta konfigurasi URL Backend Laravel dengan intelligent fallback**

### Tahap 2 — Integrasi API, Grafik, & UI States
- [x] **Bangun halaman katalog responsif** (`HomePage` + grid 1-4 kolom + brand showcase)
- [x] **Integrasikan daftar dan detail produk dengan API Laravel** (`productService` + normalizer `snake_case`/`camelCase`)
- [x] **Implementasi search bar dan filter kategori** (`SearchBar`, `CategoryFilter`, pengurutan, & pencatatan Search Logs)
- [x] **Implementasi halaman atau komponen detail produk** (`ProductDetailPage` lembar KAK + `ProductQuickViewModal` + kalkulator unit)
- [x] **Tambahkan tombol WhatsApp PIC pada alur katalog** (`WhatsAppButton` dengan pre-filled jumlah unit & estimasi harga ke Pak Dwi)
- [x] **Bangun tampilan chatbot menggunakan response sementara** (`ChatbotPage` & `ChatWidget` dengan simulasi RAG, Guardrails, & kartu rekomendasi)
- [x] **Bangun dashboard awal dengan grafik dan kartu statistik dari API** (`WeeklyTrendsChart` + `CategoryDonutChart` + kartu metrik + tabel Aktual vs Simulasi)
- [x] **Tambahkan loading state, empty state, dan error state** (`StateFeedback.jsx` + QA State Preview Switcher pada topbar Navbar)

---

## 💻 Tech Stack Frontend

- **Library & Framework:** [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Routing:** [React Router DOM v7](https://reactrouter.com/)
- **HTTP Client:** [Axios](https://axios-http.com/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Typography:** Font *Inter* (Sesuai panduan format Capstone Dicoding)

---

## 🗂️ Struktur Folder Proyek

```text
CAPSTONE PROJECT/
├── public/                 # Static public assets
├── src/
│   ├── assets/             # Gambar & ikon statis
│   ├── components/
│   │   ├── catalog/        # ProductCard, ProductQuickViewModal, SearchBar, CategoryFilter
│   │   ├── chatbot/        # Floating ChatWidget, Prompts
│   │   ├── common/         # Navbar, Footer, Badge, WhatsAppButton, StateFeedback
│   │   └── dashboard/      # DashboardCharts (WeeklyTrendsChart & CategoryDonutChart)
│   ├── context/
│   │   └── AppStateContext.jsx  # Status API Laravel, QA UI States, & local search logs
│   ├── data/
│   │   ├── mockProducts.js    # Data katalog perangkat IT CV Wahana Karya
│   │   ├── mockDashboard.js   # Statistik, grafik mingguan, 2 Riwayat Aktual + Simulasi
│   │   └── mockSearchLogs.js  # Riwayat pencarian query klien
│   ├── layouts/
│   │   └── MainLayout.jsx     # Master layout (Navbar + Outlet + Footer + Floating Chat)
│   ├── pages/
│   │   ├── HomePage.jsx          # Katalog utama, hero banner, search, filter & quick view
│   │   ├── ProductDetailPage.jsx # Spesifikasi KAK lengkap, kalkulator unit & WhatsApp CTA
│   │   ├── ChatbotPage.jsx       # Konsultasi AI RAG (Mode Response Sementara & Live API)
│   │   ├── DashboardPage.jsx     # Dashboard Analitik (Grafik, Kartu Statistik, & Logs)
│   │   └── NotFoundPage.jsx      # Error 404 handler
│   ├── services/
│   │   ├── api.js                # Axios client & health check Laravel
│   │   ├── normalizers.js        # Normalisasi payload JSON Laravel (snake_case/camelCase)
│   │   ├── productService.js     # Layanan katalog & detail produk API Laravel
│   │   ├── chatService.js        # Integrasi AI RAG + response sementara lokal
│   │   ├── analyticsService.js   # Metrik, grafik mingguan, & perbandingan pesanan
│   │   └── searchLogService.js   # Pencatatan search query pengguna
│   ├── App.jsx             # Konfigurasi routing
│   ├── main.jsx            # Entry point React
│   └── index.css           # Styling dasar & Tailwind CSS
├── .env                    # Variabel environment URL Backend
├── .env.example
├── LARAVEL_API_SPEC.md     # Spesifikasi kontrak API untuk rekan Backend (Arrafi)
├── package.json
└── vite.config.js
```

---

## ✨ Fitur-Fitur Utama Frontend

### 1. Katalog Produk Digital Responsif
- Menampilkan ragam komputasi: Laptop Bisnis (Lenovo ThinkPad, ASUS ExpertBook), PC Desktop & All-in-One (Dell OptiPlex, HP ProOne), Switch Jaringan (MikroTik), Server NAS (Synology), dan UPS Kantor (APC).
- Filter kategori dinamis dan pengurutan (harga termurah, tertinggi, nama A-Z).
- Fitur pencarian instan (*live search*) yang otomatis mencatat kata kunci ke *Search Logs* untuk analisis UMKM.
- Penanda status kualifikasi **TKDN + BMP** dan status stok siap kirim.

### 2. Integrasi Tombol WhatsApp PIC Resmi (Pak Dwi)
- Sesuai Use Case CV Wahana Karya, tombol WhatsApp terintegrasi pada navbar, footer, kartu produk, dan halaman detail.
- Otomatis membuat teks pra-isi (*pre-filled message*) yang menyertakan nama produk, SKU, dan estimasi harga untuk mempercepat proses penerbitan Surat Penawaran Harga (SPH).

### 3. AI Chatbot Konsultasi Pengadaan (RAG & Intent Classification)
- Hadir dalam 2 mode: **Floating Widget** di pojok kanan bawah pada seluruh halaman, dan **Halaman Interaktif Dedicated** (`/chatbot`).
- Mendukung sitasi sumber *Knowledge Base*, klasifikasi *Intent*, dan pembatasan konteks (*Guardrails*) khusus pengadaan IT UMKM.
- Otomatis mendeteksi konteks produk jika pengguna membuka chatbot dari halaman detail barang.
- * **Dokumentasi Teknis Model AI, Evaluasi 12 Intent, & Unduh Model:** 👉 **[Lihat `README_Gen_AI.md`](./README_Gen_AI.md)**

### 4. Dashboard Analitik UMKM (Pemenuhan Main Quest Capstone)
- Ringkasan metrik: Total Produk Aktif, Kategori, Konsultasi SPH, dan Total Search Logs.
- **Pelabelan Data Simulasi Wajib:** Membedakan secara tegas dan transparan antara **2 Riwayat Transaksi Aktual** CV Wahana Karya dengan **Data Pesanan Simulasi (Sintetis)** menggunakan badge khusus.
- Visualisasi persentase distribusi kategori produk dan tren kata kunci pencarian klien.
- Tabel riwayat *Search Logs* untuk mengetahui kebutuhan perangkat yang paling banyak dicari calon klien.

---

## 🔌 Mode Koneksi Backend Laravel

Frontend ini dilengkapi dengan **Smart Fallback Mechanism**:
1. **Jika Backend Laravel Aktif (`http://localhost:8000/api`):** Frontend otomatis menggunakan data riil dari database MySQL melalui API Laravel.
2. **Jika Backend Belum Dijalankan (Pengembangan Mandiri Frontend):** Frontend secara otomatis menggunakan data mock cerdas sehingga UI dapat di-demo, diuji coba, dan dinilai tanpa mengalami error `Network Failure` atau layar putih. Status koneksi ditampilkan pada topbar Navbar.

---

## 🚀 Panduan Menjalankan

### Prasyarat
- Node.js (v18 atau lebih baru)
- npm / pnpm / yarn

### Langkah Instalasi
```bash
# 1. Masuk ke direktori proyek
cd "d:\Dicoding\CAPSTONE PROJECT"

# 2. Pastikan file .env tersedia (sudah dibuat secara otomatis)
# VITE_API_BASE_URL=http://localhost:8000/api

# 3. Jalankan server development
npm run dev
```

Aplikasi dapat diakses pada browser di: `http://localhost:5173`

### Build untuk Produksi
```bash
npm run build
```
Hasil build siap dideploy ke platform hosting (seperti Vercel) yang berada di direktori `dist/`.

---

## 🤝 Kolaborasi dengan Backend Laravel
Untuk format request-response dan pembuatan endpoint di Laravel oleh rekan tim (Arrafi), silakan membaca dokumentasi panduan lengkap pada [LARAVEL_API_SPEC.md](file:///d:/Dicoding/CAPSTONE%20PROJECT/LARAVEL_API_SPEC.md).
