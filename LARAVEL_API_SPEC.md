# Spesifikasi API Backend Laravel (Catalog IQ) 🛠️
> Panduan kontrak API untuk rekan Full-Stack Backend (**Muhammad Arrafi Rakka**)  
> Tim Capstone: **A26-CS258** | CV. Wahana Karya

Frontend React telah disiapkan untuk berkomunikasi dengan Backend Laravel melalui base URL:
`http://localhost:8000/api`

Pastikan pada Laravel Anda telah mengaktifkan CORS pada `config/cors.php`:
```php
'paths' => ['api/*', 'sanctum/csrf-cookie'],
'allowed_origins' => ['http://localhost:5173', 'http://127.0.0.1:5173'],
'allowed_methods' => ['*'],
'allowed_headers' => ['*'],
```

---

## 📌 Daftar Endpoint yang Disediakan Laravel:

### 1. Cek Koneksi (Health Check)
- **Method:** `GET`
- **URL:** `/api/health`
- **Response JSON:**
```json
{
  "status": "ok",
  "message": "Laravel API connected successfully",
  "timestamp": "2026-11-25T14:30:00Z"
}
```

---

### 2. Katalog Produk
#### a. Ambil Daftar Produk
- **Method:** `GET`
- **URL:** `/api/products?search={search}&category={category}&sort_by={sort}`
- **Response JSON:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Lenovo ThinkPad L14 Gen 4",
      "category": "laptop",
      "categoryName": "Laptop & Notebook",
      "brand": "Lenovo",
      "sku": "LNV-TP-L14-G4",
      "price": 14850000,
      "priceFormatted": "Rp 14.850.000",
      "stock": 12,
      "stockStatus": "Tersedia (Ready Stock)",
      "tkdnStatus": "TKDN + BMP > 40%",
      "image": "https://...",
      "shortDesc": "Laptop bisnis tangguh kelas enterprise...",
      "description": "Deskripsi lengkap...",
      "specifications": {
        "Prosesor": "Intel Core i5-1335U",
        "RAM": "16GB DDR4",
        "Penyimpanan": "512GB SSD NVMe",
        "Garansi": "3 Tahun Garansi Resmi Lenovo Indonesia"
      },
      "features": ["Sertifikasi MIL-STD-810H", "Keamanan TPM 2.0"],
      "tags": ["laptop", "lenovo", "tkdn"]
    }
  ]
}
```

#### b. Ambil Detail Satu Produk
- **Method:** `GET`
- **URL:** `/api/products/{id}`
- **Response JSON:** Objek produk tunggal seperti di atas.

#### c. Ambil Kategori Produk
- **Method:** `GET`
- **URL:** `/api/categories`
- **Response JSON:**
```json
{
  "success": true,
  "data": [
    { "id": "all", "name": "Semua Kategori", "products_count": 8 },
    { "id": "laptop", "name": "Laptop & Notebook", "products_count": 2 },
    { "id": "desktop", "name": "PC Desktop & AIO", "products_count": 2 },
    { "id": "printer", "name": "Printer & Scanner", "products_count": 1 },
    { "id": "accessories", "name": "Aksesoris, Kamera & Periferal", "products_count": 3 },
    { "id": "networking", "name": "Jaringan & Networking", "products_count": 0 },
    { "id": "server", "name": "Server & Storage", "products_count": 0 }
  ]
}
```

---

### 3. AI Chatbot (RAG & Intent)
Frontend mengirimkan pertanyaan ke Laravel, lalu Laravel meneruskannya ke AI Service (Flask / FastAPI):
- **Method:** `POST`
- **URL:** `/api/chat/ask`
- **Request Body:**
```json
{
  "message": "Apakah laptop Lenovo ThinkPad memiliki sertifikasi TKDN?",
  "context_product_id": 1,
  "history": []
}
```
- **Response JSON:**
```json
{
  "success": true,
  "answer": "Produk Lenovo ThinkPad L14 Gen 4 memiliki sertifikasi TKDN + BMP > 40%...",
  "intent": "tkdn_inquiry",
  "sources": ["Katalog CV Wahana Karya - LNV-TP-L14-G4"],
  "recommended_products": []
}
```

---

### 4. Dashboard Analitik
#### a. Ringkasan Statistik
- **Method:** `GET`
- **URL:** `/api/analytics/summary`
- **Response JSON:**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalProducts": 48,
      "activeCategories": 6,
      "totalInquiriesThisMonth": 126,
      "totalSearchQueries": 412,
      "actualOrdersCount": 2,
      "simulatedOrdersCount": 3,
      "conversionRate": "30.5%"
    },
    "weeklyTrends": [
      {
        "period": "Minggu 1",
        "dateRange": "20 - 26 Nov",
        "searches": 74,
        "inquiries": 19,
        "chatbotSessions": 28
      },
      {
        "period": "Minggu 2",
        "dateRange": "27 Nov - 3 Des",
        "searches": 98,
        "inquiries": 27,
        "chatbotSessions": 42
      }
    ],
    "orders": [
      {
        "id": "ACT-001",
        "orderNumber": "WK/PO/2026/01-004",
        "clientName": "Dinas Kominfo & Persandian Daerah",
        "clientType": "Instansi Pemerintah",
        "orderDate": "2026-10-14",
        "itemSummary": "Pengadaan 10 Unit Lenovo ThinkPad L14 + 2 Unit Printer",
        "totalAmount": 154800000,
        "status": "Selesai (Terkirim & BAST)",
        "isSimulation": false,
        "label": "Data Riwayat Aktual"
      },
      {
        "id": "SIM-001",
        "orderNumber": "SIM/PO/2026/11-031",
        "clientName": "SMK Negeri 1 [Simulasi]",
        "clientType": "Pendidikan",
        "orderDate": "2026-11-12",
        "itemSummary": "Pengadaan 15 Unit ASUS ExpertBook B1400",
        "totalAmount": 168000000,
        "status": "Dalam Proses Penawaran",
        "isSimulation": true,
        "label": "Data Simulasi (Sintetis)"
      }
    ],
    "categoryDistribution": [
      { "name": "Laptop & Notebook", "count": 16, "percentage": 33 },
      { "name": "PC Desktop & AIO", "count": 12, "percentage": 25 }
    ],
    "trendingSearches": [
      { "keyword": "laptop i5 tkdn", "count": 87, "trend": "+24%" }
    ]
  }
}
```

#### b. Pencatatan Search Logs
- **Method:** `POST`
- **URL:** `/api/analytics/search-logs`
- **Request Body:**
```json
{
  "query": "laptop lenovo i5",
  "category_filter": "laptop",
  "results_count": 2,
  "timestamp": "2026-11-25T14:35:00Z"
}
```

#### c. Ambil Riwayat Search Logs
- **Method:** `GET`
- **URL:** `/api/analytics/search-logs`
