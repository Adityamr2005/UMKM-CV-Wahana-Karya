# Panduan Penggunaan Aplikasi — Catalog IQ (CV. Wahana Karya)

> **Dokumen Guideline Penggunaan Produk**  
> **Program Capstone Asah 2026 led by Dicoding supported by GoTo**  
> **ID Tim:** `A26-CS258` | **UMKM:** CV. Wahana Karya (KBLI 47411)

Dokumen ini menjelaskan langkah demi langkah cara menggunakan setiap fitur utama **Catalog IQ** — mulai dari membuka aplikasi, menelusuri katalog, berkonsultasi dengan AI Chatbot, menghubungi PIC pengadaan, hingga membaca hasil analitik di Dashboard — beserta penjelasan arti pesan, badge, dan status yang muncul di layar.

---

## 1. Membuka Aplikasi & Memahami Status Sistem

1. **Akses Aplikasi:**
   - Melalui tautan web produksi yang sudah di-deploy, **atau**
   - Jalankan di komputer lokal dengan perintah `npm run dev` pada direktori proyek lalu buka `http://localhost:5173`.
2. **Memahami Indikator Status API pada Topbar (Bar Atas):**
   - `API: Laravel Active` *(titik hijau)* — Aplikasi tersambung ke Backend Laravel dan mengambil data langsung dari database.
   - `API: Mock Ready` *(ikon server biru)* — Server Backend Laravel sedang tidak berjalan; mode fallback aktif secara otomatis sehingga seluruh halaman tetap dapat diuji dan didemonstrasikan.
   - **Pengujian State UI (Klik tombol `API:`):** Menampilkan panel untuk menguji tampilan `Normal`, `Simulasi Loading State`, `Simulasi Empty State`, dan `Simulasi Error State`.

---

## 2. Katalog Produk, Pencarian & Filter Kategori

### Langkah Penggunaan
1. Buka halaman utama (**Katalog Pengadaan** `/`).
2. Ketik kata kunci pada kotak pencarian di bagian Hero (contoh: `laptop`, `notebook`, `desktop`, `komputer`, `kamera`, `lensa sony`, atau `printer`).
3. Klik salah satu pil **Kategori** (`Semua Kategori`, `Laptop & Notebook`, `PC Desktop & AIO`, `Printer & Scanner`, `Aksesoris & Periferal`, `Jaringan & Networking`, `Server & Storage`).
4. Gunakan menu dropdown **Urutan** untuk mengurutkan hasil berdasarkan *Urutan Standar*, *Harga: Termurah*, *Harga: Tertinggi*, atau *Nama (A - Z)*.

### Arti Pesan, Badge & Hasil yang Muncul
- **Angka pada Pil Kategori (contoh: `Laptop & Notebook 4`, `PC Desktop & AIO 3`, `Printer & Scanner 2`, `Aksesoris & Periferal 2`, `Jaringan & Networking 0`):** Menampilkan jumlah produk pada masing-masing kategori (total 11 produk Product Master V8). Perangkat **Video Conference** dan **Lensa Kamera** dikelompokkan ke dalam kategori **Aksesoris & Periferal**.
- **Pil Hijau `Tayang`:** Produk aktif tayang di etalase (`WK-003`, `WK-010`, `WK-011`) dan siap langsung dipesan.
- **Pil Kuning `Turun Tayang • Cek PIC`:** Produk berstatus *Tidak Tayang (Turun Tayang)* di etalase tetapi tetap dapat disediakan sesuai permintaan pembeli dengan konfirmasi ke Pak Dwi (PIC).
- **Pil Merah `Kurasi Ditolak` / `Tidak Diproduksi`:** Produk berstatus kurasi ditolak atau tidak diproduksi lagi (`WK-005`, `WK-008`); silakan hubungi Pak Dwi untuk rekomendasi alternatif terkini.
- **Tampilan *Empty State* ("Belum Ada Produk di Kategori ..."):** Muncul saat pengguna memilih kategori dengan stok `0` (seperti *Jaringan & Networking* dan *Server & Storage*) atau ketika kata kunci pencarian tidak menemukan produk yang cocok. Klik **Lihat Semua Kategori** untuk kembali atau **Ajukan Indent ke Pak Dwi** untuk memesan barang khusus.
- **Tampilan *Error State* ("Gagal Mengambil Data Katalog"):** Muncul jika permintaan ke API Laravel gagal/timeout. Klik **Coba Muat Ulang** atau hubungi PIC lewat WhatsApp.

---

## 3. Pratinjau Produk, Halaman Detail (KAK) & WhatsApp PIC

### Langkah Penggunaan
1. Klik **Pratinjau** pada kartu produk untuk melihat ringkasan cepat tanpa berpindah halaman, atau klik **Detail** untuk membuka halaman lengkap (`/product/:id`).
2. Periksa tabel **Spesifikasi Teknis Detail (Kerangka Acuan Kerja / KAK)** untuk kebutuhan dokumen tender/pengadaan.
3. Atur **Jumlah Unit** menggunakan tombol `-` / `+` untuk melihat total estimasi HPS (`Harga Satuan × Jumlah Unit`).
4. Klik tombol hijau **Chat WhatsApp Pak Dwi (`N Unit`)**.

### Arti Hasil
- Tombol WhatsApp membuka percakapan langsung ke nomor resmi **Pak Dwi (PIC CV Wahana Karya)** dengan pesan otomatis yang sudah menyertakan nama produk, kode SKU, jumlah unit, dan estimasi total harga agar tim UMKM dapat langsung memproses **Surat Penawaran Harga (SPH)**.

---

## 4. Konsultasi Pengadaan dengan AI Chatbot (RAG)

### Langkah Penggunaan
1. Klik menu **AI Consultant (RAG)** (`/chatbot`) pada navigasi atas atau ikon mengambang **AI Assistant** di pojok kanan bawah.
2. Ketik pertanyaan Anda di kotak pesan (atau klik salah satu pertanyaan rekomendasi pada panel kiri), lalu tekan **Enter** atau klik **Kirim**.

### Arti Pesan & Label Chatbot
- **Badge `Mode Response Sementara (Simulasi Lokal)` vs `Terhubung ke AI API Backend`:** Menandakan apakah jawaban AI berasal dari modul simulasi lokal frontend atau terhubung langsung ke layanan RAG AI (FastAPI/Flask).
- **Badge `Intent: ...`:** Menunjukkan klasifikasi maksud pertanyaan pengguna oleh sistem (misalnya `product_recommendation`, `product_catalog_search`, `non_catalog_product_request`, `human_consultation`).
- **Pesan Penolakan Sopan (`Intent: out_of_scope_guardrail`):** Jika pengguna mengajukan pertanyaan di luar topik pengadaan IT (misalnya tentang cuaca atau resep masakan), fitur *Guardrails* membatasi jawaban dan mengarahkan pengguna kembali ke katalog CV Wahana Karya.
- **Kartu Produk Terkait & `Sumber RAG`:** Menunjukkan sumber Knowledge Base yang dijadikan referensi AI serta tautan cepat menuju halaman detail produk yang direkomendasikan.

---

## 5. Executive Dashboard Analitik (Staf & Pemilik UMKM)

### Langkah Penggunaan
1. Buka menu **Executive Dashboard** (`/dashboard`).
2. Pantau **4 Kartu Statistik Utama** di bagian atas serta arahkan kursor (*hover*) pada **Grafik Tren Pencarian & Konsultasi Mingguan** dan **Grafik Donat Proporsi Kategori** untuk melihat rincian angka per minggu/kategori.
3. Pada tabel **Riwayat Pengadaan & Pesanan**, gunakan tombol filter **Semua / Aktual UMKM / Simulasi Sintetis**.

### Arti Label & Tabel Dashboard
- **Badge Hijau `✓ Data Aktual UMKM`:** Menandai 2 data transaksi riwayat asli dari CV Wahana Karya.
- **Badge Kuning `Simulasi (Sintetis)`:** Menandai data pesanan simulasi yang ditambahkan untuk pengujian sistem agar terpisah secara transparan dari transaksi asli.
- **Tabel *Aktivitas Search Logs Pengguna*:** Mencatat riwayat kata kunci yang dicari pengunjung, filter kategori yang digunakan, perangkat akses, serta jumlah hasil (`N Ditemukan` atau `0 Ditemukan`). Catatan `0 Ditemukan` menjadi wawasan bagi UMKM mengenai barang yang dicari calon pembeli tetapi belum tersedia di katalog.
