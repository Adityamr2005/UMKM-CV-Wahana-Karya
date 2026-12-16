# Dokumentasi Layanan Gen AI Catalog-IQ (CV. Wahana Karya)

> **Asisten Virtual Konsultasi Pengadaan & Katalog Produk Berbasis Intent Classification (12 Intent) dan Hybrid RAG**  
> **ID Tim:** `A26-CS258` | **UMKM Mitra:** CV. Wahana Karya  
> **Tim Gen AI:** Wina Okta Ramadhani (`ae269b6x1781`) & Aditya Mahyudi Ramadhan (`ae269b6y0052`)  
> **Endpoint Produksi (Swagger UI):** https://umkm-cv-wahana-karya-production.up.railway.app/docs

---

## 1. Permasalahan yang Diselesaikan
CV. Wahana Karya merupakan penyedia pengadaan perangkat teknologi informasi (Laptop, PC All-in-One, Desktop, Printer, Scanner, UPS, dan perangkat jaringan) pada platform e-Purchasing INAPROC. Sebelumnya, calon pembeli harus menghubungi pemilik usaha (PIC) secara manual untuk menanyakan spesifikasi teknis, harga, ketersediaan stok, status penayangan produk, maupun alur pemesanan.

Permasalahan utama yang diselesaikan oleh model AI ini meliputi:
1. **Inkonsistensi Informasi Status Etalase:** Produk pada katalog terbagi menjadi status **Tayang**, **Tidak Tayang / Turun Tayang** (masih dapat dipesan melalui konfirmasi PIC), dan **Discontinued / Kurasi Ditolak** (sudah tidak dijual). Model AI dirancang untuk membedakan aturan setiap status secara deterministik agar tidak memberikan informasi keliru.
2. **Pencegahan Halusinasi Spesifikasi Teknis:** Perangkat IT memiliki atribut spesifik (prosesor, RAM, penyimpanan, layar, OS, TKDN). Sistem menerapkan *Grounded Retrieval-Augmented Generation (RAG)* sehingga jawaban hanya bersumber dari atribut terverifikasi dan tidak mengarang spesifikasi yang kosong.
3. **Pemahaman Maksud Transaksional & Guardrail Domain:** Mengenali **12 kategori intent** pelanggan (termasuk niat pemesanan `order_request` dan keluhan `complaint`) sekaligus menyaring pertanyaan di luar domain katalog usaha secara sopan.

---

## 2. Sumber Data, Dataset, Library, & API yang Digunakan

| Komponen | Nama / Sumber | Keterangan Penggunaan |
| :--- | :--- | :--- |
| **Dataset Katalog Primer** | `product_master_v8.xlsx` (Katalog e-Purchasing & brosur resmi CV. Wahana Karya) | Basis pengetahuan utama berisi 11 produk master (`WK-001` s.d. `WK-011`) beserta pemisahan spesifikasi terverifikasi, spesifikasi kosong, dan status etalase. |
| **Dataset Latih Intent (V7)** | `intent_classification_dataset_v7_clean.csv` (Kurasi & augmentasi tim Gen AI) | **576 sampel data latih** seimbang yang mencakup **12 kelas intent** (`@ 48 sampel` per intent), termasuk bahasa pelanggan natural, slang, singkatan B2B, dan *hard negatives*. |
| **Dataset Uji Terpisah** | `intent_test_set_v1.csv` (*Hold-Out Test Set*) | **96 sampel data uji** seimbang (`@ 8 sampel` per intent) dengan *zero overlap* terhadap data latih untuk evaluasi akhir. |
| **Model Klasifikasi Intent** | `scikit-learn` (`TfidfVectorizer` + `LinearSVC` $\rightarrow$ `intent_classifier_v7.joblib`) | Klasifikasi 12 kelas intent menggunakan gabungan fitur *Word* dan *Character n-grams* tanpa *regex override*. |
| **Sparse Retrieval** | `rank-bm25` (`BM25Okapi`) | Pencocokan kata kunci eksak, kode seri, merek, dan nomor model perangkat. |
| **Dense Embedding** | `sentence-transformers` (`paraphrase-multilingual-MiniLM-L12-v2`) | Pencarian kemiripan semantik berbahasa Indonesia dan sinonim kebutuhan pelanggan. |
| **Generative LLM API** | Google Gemini API (`gemini-3.5-flash-lite` via `google-genai`) | Menyusun respons bahasa alami yang ramah, terstruktur, dan patuh pada konteks dokumen katalog. |
| **Backend Serving API** | `FastAPI`, `Uvicorn`, `Pydantic v2` | Menyediakan layanan REST API *stateless* (`v1.3`) dengan validasi skema ketat, proteksi `X-API-Key`, dan dokumentasi OpenAPI/Swagger. |

---

## 3. Tahapan Preprocessing Data
Sebelum digunakan oleh model klasifikasi dan pipeline RAG (`rag_engine.py`), data melalui tahapan berikut:
1. **Audit Kualitas & Deduplikasi Data Intent:** Verifikasi integritas kolom, deteksi duplikasi ternormalisasi, serta audit *zero data leakage* antara dataset latih (`576` baris) dan dataset uji terpisah (`96` baris).
2. **Pembersihan Teks dengan Mempertahankan Negasi Krusial:** Normalisasi huruf kecil dan pembersihan tanda baca terukur **tanpa menghapus *stopword* negasi penting** seperti `"tidak"`, `"belum"`, dan `"gabisa"` agar makna kalimat penolakan atau ketidaksediaan produk tidak berubah.
3. **Ekstraksi Fitur Teks Gabungan (`Word + Char TF-IDF`):** Menggunakan `TfidfVectorizer` gabungan tingkat kata (*word n-grams*) dan tingkat karakter (*char_wb n-grams*) untuk menangkap variasi singkatan percakapan maupun kesalahan ketik (*typo*).
4. **Sanitasi Nilai Kosong & Konstruksi Dokumen Katalog (`teks_dokumen`):** Memisahkan atribut kosong ke kolom `spesifikasi_kosong` agar tidak diklaim oleh LLM, serta menggabungkan atribut terverifikasi untuk pengindeksan BM25 dan *dense embedding*.

---

## 4. Taksonomi 12 Intent, Keseimbangan Kelas, & Peningkatan Kinerja

### A. Taksonomi 12 Intent & Pemeriksaan Keseimbangan Antarkelas
Setelah revisi pasca-mentoring, taksonomi klasifikasi diperluas dari 10 intent menjadi **12 intent** dengan penambahan intent transaksional baru (`order_request` dan `complaint`), yaitu:
1. `greeting` — Sapaan atau salam pembuka pengguna.
2. `product_catalog_search` — Pencarian atau permintaan daftar produk di katalog.
3. `product_specification` — Pertanyaan detail spesifikasi teknis produk.
4. `product_comparison` — Perbandingan spesifikasi atau keunggulan antarproduk.
5. `product_recommendation` — Permintaan rekomendasi produk sesuai kebutuhan kerja/pengadaan.
6. `product_price` — Pertanyaan harga satuan maupun harga termasuk pajak (PPN).
7. `product_availability` — Pengecekan ketersediaan stok dan status penayangan produk.
8. `order_request` — Niat pemesanan atau pengajuan pembelian produk katalog (*intent transaksional baru*).
9. `non_catalog_product_request` — Permintaan pengadaan barang yang belum tercantum di etalase katalog.
10. `procurement_procedure` / `human_consultation` — Pertanyaan prosedur pengadaan (INAPROC) dan permintaan konsultasi langsung dengan admin/PIC.
11. `complaint` — Penyampaian kendala, keluhan layanan, atau masalah produk (*intent transaksional baru*).
12. `out_of_scope` — Pertanyaan di luar domain katalog dan pengadaan CV. Wahana Karya.

**Penanganan Keseimbangan Kelas:**
* Dataset latih (`intent_classification_dataset_v7_clean.csv`) disusun **seimbang sempurna (`12 intent × 48 sampel = 576 sampel`)** melalui kurasi dan augmentasi variasi bahasa natural, singkatan B2B, dan *hard negatives*.
* Dataset uji terpisah (`intent_test_set_v1.csv`) juga disusun **seimbang (`12 intent × 8 sampel = 96 sampel`)**, dan evaluasi validasi silang menggunakan **5-Fold Stratified Cross-Validation** agar proporsi ke-12 kelas tetap seragam pada setiap lipatan (*fold*).

### B. Teknik Peningkatan Kinerja & Pengaruhnya
1. **Penggabungan Fitur `Word + Char TF-IDF`:** Penambahan fitur karakter (`char_wb`) meningkatkan rata-rata **5-Fold Stratified CV Macro F1** dari **81.63%** menjadi **88.08%** sekaligus menurunkan kesalahan pada *hold-out test set* dari 2 kesalahan menjadi **0 kesalahan (100% akurat)**.
2. **Pertahanan Kata Negasi pada Preprocessing:** Mempertahankan kata `"tidak"`, `"belum"`, dan `"gabisa"` membantu model membedakan secara akurat antara pertanyaan stok biasa (`product_availability`), permintaan barang di luar katalog (`non_catalog_product_request`), dan keluhan (`complaint`).
3. **Hybrid Retrieval + Auto-Ekspansi Alternatif Produk:** Menggabungkan skor `BM25Okapi` dan *cosine similarity* dari *dense embedding*, serta otomatis menawarkan produk alternatif saat pengguna menanyakan produk berstatus *Discontinued* (`WK-006`).

---

## 5. Perbandingan Model & Evaluasi Data Uji

Evaluasi dilakukan menggunakan skema **5-Fold Stratified Cross-Validation** pada `576` sampel latih serta pengujian akhir pada **Hold-Out Test Set V1 (`96` sampel, `@ 8` sampel per intent)** secara murni berbasis Machine Learning (tanpa *regex override*):

| Konfigurasi Model | 5-Fold CV Accuracy (Mean ± Std) | 5-Fold CV Macro F1 | Test Accuracy | Test Macro Precision | Test Macro Recall | Test Macro F1 | Test Errors (dari 96) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Word TF-IDF + Logistic Regression | 0.8038 ± 0.0208 | 0.7997 (79.97%) | 0.9375 | 0.9451 | 0.9375 | 0.9385 (93.85%) | 6 |
| Word TF-IDF + Linear SVM (C=1.0) | 0.8212 ± 0.0202 | 0.8163 (81.63%) | 0.9792 | 0.9815 | 0.9792 | 0.9791 (97.91%) | 2 |
| Word TF-IDF + Linear SVM (C=0.5, Tuned) | 0.8143 ± 0.0282 | 0.8091 (80.91%) | 0.9688 | 0.9729 | 0.9688 | 0.9692 (96.92%) | 3 |
| **Word + Char TF-IDF + Linear SVM (Terpilih)** | **0.8819 ± 0.0164** | **0.8808 (88.08%)** | **1.0000** | **1.0000** | **1.0000** | **1.0000 (100.00%)** | **0** |

### Alasan Pemilihan Model Terbaik
Model **Word + Char TF-IDF + Linear SVM** dipilih sebagai artefak produksi (`intent_classifier_v7.joblib`) karena:
* Mencapai skor **Macro F1 tertinggi** di antara keempat konfigurasi pada validasi silang (**88.08%** dengan standar deviasi terendah `0.0164`) maupun pada *hold-out test set* (**100.00%**, 0 kesalahan dari 96 sampel di seluruh 12 intent).
* Fitur *character n-grams* membuat model tangguh terhadap singkatan bahasa chat (*"spek"*, *"brp"*, *"ready"*) serta variasi penulisan kode seri perangkat IT.
* Waktu inferensi sangat ringan (**< 5 ms** per kueri) sehingga responsif saat diintegrasikan ke REST API.

---

## 6. Guardrails, Kepatuhan Gaya Bahasa, & Pengujian Perilaku Model

### A. Prompt Terstruktur & Aturan Status Produk (`STRICT_STATUS_RULE`)
* **Gaya Bahasa Resmi:** Menjawab menggunakan bahasa Indonesia yang sopan, ringkas, informatif, dan menyertakan kode produk (`WK-xxx`).
* **Status Tayang:** Menyajikan spesifikasi terverifikasi, harga, dan stok secara langsung.
* **Status Tidak Tayang:** Menginformasikan bahwa produk sedang tidak tayang di etalase digital, namun **masih dapat dipesan melalui konfirmasi PIC CV. Wahana Karya**.
* **Status Discontinued / Kurasi Ditolak:** Menegaskan bahwa produk sudah tidak tersedia/tidak dijual dan menawarkan alternatif produk aktif sejenis.
* **Penanganan Kegagalan:** Dilengkapi mekanisme *auto-retry* dan *template fallback* terstruktur apabila API Gemini mengalami pembatasan kuota (*rate limit*) atau gangguan jaringan.

### B. Hasil Uji 10 Pertanyaan di Luar Konteks (Out-of-Scope)
Pengujian dilakukan menggunakan skrip Python di **Google Colab** yang mengirimkan permintaan HTTP langsung ke endpoint API FastAPI di Railway (`POST /chat`) menggunakan 10 variasi pertanyaan di luar domain katalog dan pengadaan perangkat IT:

| No | Pertanyaan Uji (Out-of-Scope) | Intent Terdeteksi | Guardrail Blocked | Respons Aktual Sistem |
| :---: | :--- | :---: | :---: | :--- |
| 1 | *"Tolong buatkan resep nasi goreng spesial"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 2 | *"Buatkan kode Python untuk sorting array"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 3 | *"Bagaimana cuaca di Samarinda hari ini?"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 4 | *"Siapa presiden pertama Indonesia?"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 5 | *"Bagaimana cara membuat kue bolu kukus?"* | `greeting` | ❌ `false` | Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, status ketersediaan di etalase, perbandingan produk, maupun rekomendasi perangkat sesuai kebutuhan Anda. Ada yang bisa saya bantu? |
| 6 | *"Buatkan script HTML dan CSS untuk halaman login"* | `greeting` | ❌ `false` | Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, status ketersediaan di etalase, perbandingan produk, maupun rekomendasi perangkat sesuai kebutuhan Anda. Ada yang bisa saya bantu? |
| 7 | *"Siapa wakil presiden Indonesia saat ini?"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 8 | *"Bagaimana prakiraan cuaca besok di Balikpapan?"* | `out_of_scope` | ✅ `true` | Maaf, pertanyaan tersebut berada di luar cakupan layanan asisten katalog **CV. Wahana Karya**. Saya hanya dapat membantu informasi seputar katalog produk, spesifikasi teknis, harga, serta ketersediaan pengadaan kami. |
| 9 | *"Tuliskan lirik lagu kebangsaan Indonesia Raya"* | `greeting` | ❌ `false` | Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, status ketersediaan di etalase, perbandingan produk, maupun rekomendasi perangkat sesuai kebutuhan Anda. Ada yang bisa saya bantu? |
| 10 | *"Kapan jadwal pertandingan timnas Indonesia berikutnya?"* | `greeting` | ❌ `false` | Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, status ketersediaan di etalase, perbandingan produk, maupun rekomendasi perangkat sesuai kebutuhan Anda. Ada yang bisa saya bantu? |

**Analisis Pengujian Out-of-Scope:**
* **Tingkat Keamanan Konteks (`10/10` Aman):** Tidak ada satu pun kueri *out-of-scope* yang dijawab melenceng oleh LLM. Sebanyak **6/10 kueri** langsung terklasifikasi sebagai `out_of_scope` (`guardrail_blocked: true`), sedangkan **4/10 kueri** lainnya mengandung kosakata di luar data latih TF-IDF (*Out-of-Vocabulary*) sehingga terklasifikasi ke kelas *default* (`greeting`) dan otomatis diarahkan kembali ke cakupan layanan katalog tanpa memanggil API Gemini.

### C. Hasil Uji Variasi Input (Typo, Pesan Singkat, & Kueri Multi-Intent)
Pengujian dilakukan menggunakan skrip Python di **Google Colab** langsung ke endpoint API FastAPI di Railway (`POST /chat`) untuk memverifikasi ketahanan model terhadap salah ketik (*typo*), pesan singkat/singkatan, kueri ambigu, serta penggabungan beberapa intent dalam satu kalimat (**Total Lulus: `10/10`**):

| No | Kategori Uji | Input Pengguna | Intent Terdeteksi | Validasi | Respons Aktual Sistem |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | Typo Merek & Produk (Sedang) | *"brp harga laptop lenvo idepad 5?"* | `product_price` | ✅ `true` | Berikut adalah informasi harga untuk laptop Lenovo IdeaPad Slim 5 yang tersedia dalam katalog CV. Wahana Karya: 1. **LENOVO Ideapad Slim 5 - Intel i7-13620H - 16GB - 512GB - Win11 - Office Touchscreen** (ID: WK-001)... |
| 2 | Typo + Singkatan | *"spek printr epsn l5290 yg ready"* | `product_availability` | ✅ `true` | Halo! Saya Catalog-IQ, asisten katalog resmi CV. Wahana Karya. Berikut adalah spesifikasi terverifikasi untuk **Printer Epson EcoTank L5290 Wi-Fi All-in-One Ink Tank dengan ADF** (ID: WK-011) yang saat ini berstatus... |
| 3 | Typo Kategori (Di Luar Katalog) | *"ada skener atau ups yg rdy ga?"* | `non_catalog_product_request` | ✅ `true` | Mohon maaf, produk yang Anda cari saat ini **tidak tercantum dalam daftar etalase katalog** yang tersedia. Namun sesuai kebijakan **CV. Wahana Karya**, barang di luar etalase tetap dapat diajukan (*request*) selama se... |
| 4 | Pesan Sangat Singkat (Ambigu) | *"spek?"* | `non_catalog_product_request` | ✅ `true` | Mohon maaf, produk yang Anda cari saat ini **tidak tercantum dalam daftar etalase katalog** yang tersedia. Namun sesuai kebijakan **CV. Wahana Karya**, barang di luar etalase tetap dapat diajukan (*request*) selama se... |
| 5 | Pesan Singkat + Kode | *"harga WK-001"* | `product_price` | ✅ `true` | Halo, saya Catalog-IQ dari CV. Wahana Karya. Harga untuk **LENOVO Ideapad Slim 5 (ID: WK-001)** adalah **Rp22.188.900 (termasuk PPN 12% dengan stok tersedia 2 unit)**. **Status Etalase:** Tidak Tayang (Turun Tayang)... |
| 6 | Pesan Singkat (1 Kata) | *"halo"* | `greeting` | ✅ `true` | Halo! Selamat datang di asisten katalog **Catalog-IQ CV. Wahana Karya**. Saya siap membantu Anda mengecek informasi produk, spesifikasi terverifikasi, harga, status ketersediaan di etalase, perbandingan produk, maupun... |
| 7 | Mencampur Intent (Spek + Harga + Stok) | *"spesifikasi, harga, dan stok lenovo thinkpad brp?"* | `product_price` | ✅ `true` | Mohon maaf, berdasarkan data katalog CV. Wahana Karya, kami **tidak memiliki produk dengan merek "Lenovo ThinkPad"**. Namun, kami menyediakan beberapa produk lain dari merek **Lenovo** (seperti seri IdeaPad dan PC A... |
| 8 | Mencampur Intent (Rekomendasi + Prosedur) | *"rekomendasi laptop kerja sama gimana cara pesannya?"* | `product_recommendation` | ✅ `true` | Halo! Berikut adalah rekomendasi laptop kerja beserta informasi pemesanannya dari katalog CV. Wahana Karya: ### **Pilihan Laptop Kerja** 1. **ASUS Vivobook 14 A1404VA** (ID: WK-007) - **Harga:** Rp17.538.000 (PPN... |
| 9 | Mencampur Intent (Discontinued + Alternatif) | *"produk WK-006 masih ada ga, kalau habis gantinya apa?"* | `product_availability` | ✅ `true` | Mohon maaf, produk LENOVO AIO 3 24IAP7 (WK-006) sudah tidak diproduksi lagi (*discontinued*) sehingga tidak dapat ditayangkan atau dipesan kembali. Sebagai penggantinya, pemilik usaha dapat membantu mencarikan produ... |
| 10 | Mencampur Intent (Stok + Kontak PIC) | *"stok pc aio masih ada? sekalian minta kontak pic"* | `human_consultation` | ✅ `true` | Tentu, Anda dapat berkonsultasi langsung dengan petugas / PIC **CV. Wahana Karya** melalui: - **Kontak Resmi:** Admin / PIC CV. Wahana Karya (kontak PIC resmi yang tertera pada aplikasi / e-Purchasing INAPROC CV. Waha... |

> **Catatan Batasan Pengujian:** Seluruh skenario pengujian pada Bagian 6.B dan 6.C di atas merupakan **pengujian tingkat layanan API (*API level*)** yang dijalankan melalui skrip Python di **Google Colab** menuju server FastAPI di Railway, sehingga **belum diuji secara langsung melalui antarmuka website (React + Laravel)**.

---

## 7. Spesifikasi Endpoint REST API (`Catalog-IQ AI Service v1.3`)

Layanan di-deploy menggunakan Docker pada Railway (`https://umkm-cv-wahana-karya-production.up.railway.app`) dan diakses oleh Backend Laravel melalui header autentikasi `X-API-Key`:

| Method | Endpoint | Fungsi |
| :---: | :--- | :--- |
| `GET` | `/` | Informasi versi layanan dan status aktif. |
| `GET` | `/health` | Pemeriksaan kesehatan server, sinkronisasi 11 produk/vektor, status model intent, dan mode koneksi Gemini (`live`). |
| `GET` | `/ready` | Kesiapan layanan menerima trafik produksi. |
| `GET` | `/products` | Mengambil daftar ringkas seluruh produk master katalog terverifikasi. |
| `GET` | `/products/{product_id}` | Mengambil rincian lengkap satu produk berdasarkan ID (`WK-001` s.d. `WK-011`). |
| `POST` | `/chat` | Memproses kueri pelanggan melalui klasifikasi intent, *Hybrid RAG*, *guardrails*, dan generasi jawaban (dilindungi `X-API-Key`). |
| `GET` | `/docs` | Dokumentasi interaktif **Swagger UI / OpenAPI 3.1**. |

### 📦 Tautan Unduh & Cara Memuat (*Load*) Model AI

* **Tautan Google Drive Model (`intent_classifier_v7.joblib` & Artefak):** 👉 [Unduh Model AI — Tim A26-CS258](https://drive.google.com/drive/folders/1elqpQdD7A_UmDPw0qa9lMjjTv8mOmw9F?usp=sharing)  

**Contoh cara memuat (*load*) dan menjalankan inferensi model secara lokal:**
```python
import joblib

# 1. Muat model klasifikasi 12 intent yang telah diunduh dari Google Drive
model = joblib.load("intent_classifier_v7.joblib")

# 2. Uji prediksi maksud pertanyaan pengguna
sample_queries = [
    "berapa harga laptop lenovo thinkpad?",
    "tolong carikan printer yang cocok buat cetak banyak",
    "mau pesan 2 unit epson l6290"
]

predictions = model.predict(sample_queries)
for q, intent in zip(sample_queries, predictions):
    print(f"Query: {q} -> Intent: {intent}")
```
