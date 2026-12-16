# Catalog IQ - CV. Wahana Karya 🚀
> **Platform Katalog Cerdas dan Responsif untuk Mempermudah Akses Informasi serta Konsultasi Pengadaan Barang pada CV Wahana Karya.**
> 
> *Program Capstone Asah 2026 led by Dicoding supported by GoTo*  
> **ID Tim Capstone:** `A26-CS258`  
> **UMKM:** CV. Wahana Karya (KBLI 47411 - Perdagangan Eceran Komputer dan Perlengkapannya)  
> **Penanggung Jawab Frontend:** Victor Kenji Santoso (`fs239b6y1753`)  
> **Penanggung Jawab Backend:** Muhammad Arrafi Rakka (`fs006b6y1921`)  
>
> 📖 **Tautan Langsung Panduan Penggunaan Produk:** [Panduan Penggunaan Aplikasi (User Guideline)](#panduan-penggunaan-aplikasi) | [USER_GUIDE.md](./USER_GUIDE.md)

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
- Menampilkan seluruh **11 produk Product Master V8** CV Wahana Karya dengan mempertahankan status masing-masing (`Tayang`, `Tidak Tayang (Turun Tayang)` yang tetap bisa dipesan by request PIC, `Tidak Tayang (Sudah Tidak Diproduksi)`, dan `Tidak Tayang (Kurasi Ditolak)`):
  - **Laptop & Notebook (`laptop`, 4 produk):** `WK-001`, `WK-002` (Lenovo IdeaPad), `WK-005`, `WK-007` (ASUS).
  - **PC Desktop & AIO (`desktop`, 3 produk):** `WK-004`, `WK-006`, `WK-009` (Lenovo PC AIO).
  - **Printer & Scanner (`printer`, 2 produk):** `WK-010`, `WK-011` (Epson EcoTank L6290 & L5290).
  - **Aksesoris & Periferal (`accessories`, 2 produk):** `WK-003` (Video Conference Camera Logitech) & `WK-008` (Lensa Kamera Wide Sony FE 16-35mm).
  - **Jaringan & Networking (`networking`, 0 produk)** dan **Server & Storage (`server`, 0 produk)** tetap ditampilkan di filter katalog dengan penanda jumlah `(0)` serta opsi **Ajukan Indent ke Pak Dwi** via WhatsApp.
- Pencarian selaras aturan DS (*Aturan_Pencocokan*): mencocokkan kata kunci (AND) pada `nama_produk + merek + tipe + model` termasuk sinonim (`notebook = laptop`, `komputer/desktop = pc/aio`, `kamera = camera`), serta otomatis mencatat `results_count` ke *Search Logs*.
- Penanda pajak **PPN 12%**, stok unit, dan tombol pratinjau/detail lengkap.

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

---

## 📖 Panduan Penggunaan Aplikasi

Bagian ini merupakan **Dokumen Guideline Penggunaan Produk Catalog IQ** bagi calon pembeli, staf operasional CV Wahana Karya, dan penguji sistem mulai dari membuka aplikasi hingga memperoleh hasil. *(Versi dokumen terpisah juga tersedia di [USER_GUIDE.md](./USER_GUIDE.md)).*

### 1. Membuka Aplikasi & Memahami Indikator Status API
1. Buka aplikasi melalui tautan web yang telah dideploy, atau jalankan secara lokal menggunakan `npm run dev` dan akses `http://localhost:5173`.
2. Perhatikan **bar informasi paling atas (Topbar)** pada bagian `API:`:
   - **`API: Laravel Active` (Titik Hijau):** Aplikasi terhubung penuh dengan Backend Laravel dan database MySQL.
   - **`API: Mock Ready` (Ikon Server Biru):** Server backend belum menyala atau mode standalone aktif; aplikasi otomatis memakai data simulasi lokal agar seluruh fitur tetap dapat dijalankan tanpa error.
   - **Panel Pengujian UI (Klik tombol `API:`):** Membuka pilihan *Black-Box QA* (`Normal`, `Simulasi Loading State`, `Simulasi Empty State`, `Simulasi Error State`) untuk memeriksa ketahanan antarmuka.

### 2. Menelusuri Katalog, Pencarian & Filter Kategori
1. Pada halaman utama (`/`), ketik kata kunci perangkat pada kolom pencarian (contoh: `laptop`, `notebook`, `desktop`, `komputer`, `kamera`, `lensa sony`, atau `printer`).
2. Klik pil **Kategori** di atas daftar produk untuk menyaring kategori (`Laptop & Notebook`, `PC Desktop & AIO`, `Printer & Scanner`, `Aksesoris & Periferal`, `Jaringan & Networking`, `Server & Storage`), dan gunakan dropdown **Urutan** untuk mengurutkan berdasarkan harga termurah/tertinggi atau nama A–Z.
3. **Arti Pesan & Label pada Kartu Produk:**
   - **Pil Hijau `Tayang`:** Produk aktif tayang di etalase dan siap langsung dipesan (`WK-003`, `WK-010`, `WK-011`).
   - **Pil Kuning `Turun Tayang • Cek PIC`:** Produk berstatus *Tidak Tayang (Turun Tayang)* di etalase tetapi tetap dapat disediakan sesuai permintaan pembeli dengan konfirmasi terlebih dahulu ke Pak Dwi (PIC).
   - **Pil Merah `Kurasi Ditolak` / `Tidak Diproduksi`:** Produk berstatus kurasi ditolak atau sudah tidak diproduksi (`WK-005`, `WK-008`); silakan hubungi Pak Dwi untuk alternatif produk setara.
   - **Angka pada Pil Kategori `(0)` & Tampilan *Empty State* ("Belum Ada Produk di Kategori ..."):** Menunjukkan kategori tersebut (*Jaringan & Networking* atau *Server & Storage*) belum memiliki produk terdaftar di katalog, atau kata kunci tidak ditemukan. Anda dapat menekan **Lihat Semua Kategori** atau **Ajukan Indent ke Pak Dwi** untuk memesan produk tersebut secara khusus.
   - **Tampilan *Error State* ("Gagal Mengambil Data Katalog"):** Muncul apabila permintaan API ke backend gagal/timeout; klik tombol **Coba Muat Ulang** untuk memanggil API kembali.

### 3. Melihat Detail Spesifikasi (KAK) & Menghubungi WhatsApp PIC
1. Klik tombol **Pratinjau** pada kartu produk untuk membuka jendela ringkas di halaman yang sama, atau klik **Detail** untuk membuka halaman spesifikasi lengkap (`/product/:id`).
2. Gunakan kontrol **Jumlah Unit (`-` / `+`)** untuk menghitung total estimasi anggaran pengadaan (HPS).
3. Klik tombol hijau **Chat WhatsApp Pak Dwi (`N Unit`)**.
4. **Arti Hasil:** Sistem otomatis membuka WhatsApp menuju nomor resmi PIC CV Wahana Karya (**Pak Dwi**) dengan pesan pra-isi berisi nama produk, kode SKU, jumlah unit yang dibutuhkan, serta total estimasi harga guna mempercepat penerbitan **Surat Penawaran Harga (SPH)**.

### 4. Konsultasi Spesifikasi Menggunakan AI Chatbot (RAG)
1. Buka menu **AI Consultant (RAG)** di navigasi atas (`/chatbot`) atau klik tombol melayang **AI Assistant** di pojok kanan bawah.
2. Ketik pertanyaan Anda (contoh: *"Printer Epson EcoTank L6290 dan L5290 yang sedang tayang"* atau *"Detail Video Conference Camera Logitech GROUP (WK-003)"*) atau klik salah satu pertanyaan rekomendasi di panel kiri, lalu tekan **Kirim**.
3. **Arti Pesan, Badge, & Hasil Chatbot:**
   - **Status `Mode Response Sementara (Simulasi Lokal)` vs `Terhubung ke AI API Backend`:** Menjelaskan apakah jawaban dihasilkan oleh modul simulasi lokal atau layanan AI RAG live (FastAPI/Flask melalui Laravel).
   - **Badge `Intent: ...`:** Menunjukkan kategori maksud pertanyaan pengguna yang dikenali sistem (mis. `product_recommendation`, `product_catalog_search`, `non_catalog_product_request`, `human_consultation`).
   - **Respons Guardrails (`Intent: out_of_scope_guardrail`):** Jika pertanyaan keluar dari konteks pengadaan komputer/IT UMKM (mis. menanyakan cuaca atau resep), chatbot akan menolak dengan sopan dan mengarahkan pengguna kembali ke topik pengadaan CV Wahana Karya.
   - **Produk Terkait & Sumber RAG:** Menampilkan referensi dokumen/katalog dasar jawaban AI beserta tautan langsung ke halaman detail produk terkait.

### 5. Memantau Executive Dashboard Analitik (Untuk Pemilik/Staf UMKM)
1. Buka menu **Executive Dashboard** di navigasi atas (`/dashboard`).
2. Tinjau **4 Kartu Statistik Utama** (*Total Produk Katalog*, *Kategori Aktif*, *Konsultasi AI & SPH*, *Search Logs Terekam*) serta dua grafik interaktif (**Grafik Tren Pencarian & Konsultasi Mingguan** dan **Grafik Donat Proporsi Kategori**; arahkan kursor pada batang/segmen grafik untuk melihat rincian angka).
3. Pada tabel **Riwayat Pengadaan & Pesanan**, gunakan tombol filter **Semua / Aktual UMKM / Simulasi Sintetis** untuk memilah transaksi.
4. **Arti Label Penting pada Dashboard:**
   - **Badge Hijau `✓ Data Aktual UMKM`:** Menandai 2 riwayat transaksi nyata dari CV Wahana Karya yang menjadi acuan asli bisnis.
   - **Badge Kuning `Simulasi (Sintetis)`:** Menandai data pesanan buatan yang dibuat khusus untuk simulasi pengujian agar tidak tercampur dengan data transaksi asli.
   - **Tabel *Aktivitas Search Logs Pengguna*:** Menampilkan kata kunci yang dicari pengunjung beserta jumlah hasil (`N Ditemukan` atau `0 Ditemukan`). Pencarian dengan hasil `0 Ditemukan` membantu pemilik UMKM mengidentifikasi perangkat yang diminati pasar tetapi belum tersedia di katalog.
