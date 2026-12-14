/**
 * Mock Data Katalog Produk CV Wahana Karya
 * Sesuai Use Case KBLI 47411 - Perdagangan Eceran Komputer dan Perlengkapannya
 */

export const CATEGORIES = [
  { id: 'all', name: 'Semua Kategori' },
  { id: 'laptop', name: 'Laptop & Notebook' },
  { id: 'desktop', name: 'PC Desktop & AIO' },
  { id: 'networking', name: 'Jaringan & Networking' },
  { id: 'printer', name: 'Printer & Scanner' },
  { id: 'server', name: 'Server & Storage' },
  { id: 'accessories', name: 'Aksesoris & Periferal' },
];

export const MOCK_PRODUCTS = [
  {
    id: 1,
    name: 'Lenovo ThinkPad L14 Gen 4',
    category: 'laptop',
    categoryName: 'Laptop & Notebook',
    brand: 'Lenovo',
    sku: 'LNV-TP-L14-G4',
    price: 14850000,
    priceFormatted: 'Rp 14.850.000',
    stock: 12,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'TKDN + BMP > 40%',
    image: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Laptop bisnis tangguh kelas enterprise untuk kebutuhan kantor pemerintah dan swasta.',
    description: 'Lenovo ThinkPad L14 Gen 4 didesain untuk produktivitas tinggi dengan durabilitas militer MIL-STD-810H. Sangat cocok untuk pengadaan instansi, kantor BUMN, maupun swasta yang mengutamakan keamanan data dan keandalan operasional.',
    specifications: {
      'Prosesor': 'Intel Core i5-1335U (10 Cores, up to 4.6 GHz)',
      'RAM': '16GB DDR4 3200MHz (Upgradable to 64GB)',
      'Penyimpanan': '512GB SSD M.2 2242 PCIe NVMe',
      'Layar': '14.0" FHD (1920x1080) IPS 250nits Anti-glare',
      'Grafis': 'Integrated Intel Iris Xe Graphics',
      'Sistem Operasi': 'Windows 11 Pro 64-bit Original',
      'Konektivitas': 'Wi-Fi 6E, Bluetooth 5.1, RJ-45 LAN, Thunderbolt 4',
      'Garansi': '3 Tahun Garansi Resmi Lenovo Indonesia (Premier Support)'
    },
    features: [
      'Sertifikasi Standar Militer MIL-STD-810H',
      'Keamanan TPM 2.0 & Fingerprint Reader',
      'Keyboard Ergonomis Tahan Tumpahan Air',
      'Dukungan Garansi Onsite 3 Tahun'
    ],
    tags: ['laptop', 'lenovo', 'thinkpad', 'i5', 'kantor', 'tkdn']
  },
  {
    id: 2,
    name: 'ASUS ExpertBook B1400',
    category: 'laptop',
    categoryName: 'Laptop & Notebook',
    brand: 'ASUS',
    sku: 'ASUS-EXP-B1400',
    price: 11200000,
    priceFormatted: 'Rp 11.200.000',
    stock: 8,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'Sertifikasi TKDN Resmi',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Laptop komputasi bisnis ringkas dengan rasio performa dan efisiensi biaya terbaik.',
    description: 'ASUS ExpertBook B1400 disesuaikan untuk kebutuhan bisnis berkembang dan instansi pendidikan. Dilengkapi fitur NumberPad eksklusif dan konstruksi sasis kokoh.',
    specifications: {
      'Prosesor': 'Intel Core i3-1215U (6 Cores, up to 4.4 GHz)',
      'RAM': '8GB DDR4 (Slot tambahan tersedia)',
      'Penyimpanan': '512GB SSD M.2 NVMe PCIe 3.0',
      'Layar': '14.0" LED Backlit FHD (1920x1080) Anti-glare',
      'Sistem Operasi': 'Windows 11 Home + OHS 2021',
      'Bobot': '1.45 kg Ringan & Portabel',
      'Garansi': '2 Tahun Garansi Resmi ASUS Indonesia'
    },
    features: [
      'ASUS NumberPad 2.0 terintegrasi di touchpad',
      'Privasi Webcam Shield fisik',
      'Port Lengkap termasuk VGA & HDMI untuk presentasi'
    ],
    tags: ['laptop', 'asus', 'expertbook', 'i3', 'kantor', 'sekolah']
  },
  {
    id: 3,
    name: 'Dell OptiPlex 7010 Tower Business Desktop',
    category: 'desktop',
    categoryName: 'PC Desktop & AIO',
    brand: 'Dell',
    sku: 'DELL-OPT-7010-MT',
    price: 17500000,
    priceFormatted: 'Rp 17.500.000',
    stock: 5,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'TKDN Certified',
    image: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'PC Desktop performa tinggi untuk workstation administrasi, keuangan, dan data.',
    description: 'Dell OptiPlex 7010 menghadirkan keandalan tiada henti untuk operasional kantor. Ditenagai prosesor Intel Generasi ke-13 dengan efisiensi daya dan manajemen termal cerdas Dell Optimizer.',
    specifications: {
      'Prosesor': 'Intel Core i7-13700 (16 Cores, 24 Threads, up to 5.2 GHz)',
      'RAM': '16GB DDR5 4800MHz',
      'Penyimpanan': '1TB M.2 PCIe NVMe SSD + 1TB HDD 7200RPM',
      'Monitor': 'Dell 23.8" FHD IPS Monitor (E2423H) Included',
      'Input Device': 'Dell Pro Wireless Keyboard and Mouse',
      'Sistem Operasi': 'Windows 11 Pro 64-bit',
      'Power Supply': '260W Internal Bronze PSU 85% Efficiency',
      'Garansi': '3 Tahun Dell ProSupport Next Business Day Onsite'
    },
    features: [
      'Workstation Grade Intel Core i7 Generasi 13',
      'Sudah termasuk monitor Dell 24 inch & aksesoris',
      'Dukungan servis onsite langsung di kantor Anda'
    ],
    tags: ['pc', 'desktop', 'dell', 'optiplex', 'i7', 'workstation']
  },
  {
    id: 4,
    name: 'HP ProOne 240 G10 All-in-One PC',
    category: 'desktop',
    categoryName: 'PC Desktop & AIO',
    brand: 'HP',
    sku: 'HP-AIO-240-G10',
    price: 12900000,
    priceFormatted: 'Rp 12.900.000',
    stock: 9,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'TKDN Ready',
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'PC All-in-One elegan hemat ruang untuk meja customer service dan front office.',
    description: 'Menata meja kerja menjadi lebih rapi tanpa tumpukan kabel. HP ProOne 240 G10 memadukan performa mumpuni dan layar 23.8 inci berbingkai tipis dengan kamera pop-up privasi.',
    specifications: {
      'Prosesor': 'Intel Core i5-1335U (10 Cores, up to 4.6 GHz)',
      'RAM': '8GB DDR4 3200MHz (bisa upgrade ke 32GB)',
      'Penyimpanan': '512GB SSD PCIe NVMe',
      'Layar': '23.8" diagonal FHD IPS widescreen LCD anti-glare',
      'Kamera': '5 MP pull-up webcam dengan mikrofon digital array ganda',
      'Sistem Operasi': 'Windows 11 Home',
      'Garansi': '1 Tahun Garansi Resmi HP Indonesia'
    },
    features: [
      'Desain All-in-One hemat tempat dan bebas kabel berantakan',
      'Kamera Pop-up 5MP untuk meeting Zoom/Teams jernih',
      'Speaker stereo internal bertenaga'
    ],
    tags: ['pc', 'aio', 'all-in-one', 'hp', 'i5', 'front-office']
  },
  {
    id: 5,
    name: 'Epson EcoTank L3250 Wi-Fi All-in-One Printer',
    category: 'printer',
    categoryName: 'Printer & Scanner',
    brand: 'Epson',
    sku: 'EPS-L3250-WIFI',
    price: 3150000,
    priceFormatted: 'Rp 3.150.000',
    stock: 15,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'TKDN Verified',
    image: 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Printer multifungsi Print, Scan, Copy dengan tangki tinta hemat dan koneksi nirkabel.',
    description: 'Epson EcoTank L3250 merupakan standar printer andalan untuk kantor UMKM dan instansi. Kapasitas cetak hingga 4.500 halaman hitam dan 7.500 halaman warna per pengisian.',
    specifications: {
      'Fungsi': 'Print, Scan, Copy (All-in-One)',
      'Konektivitas': 'USB 2.0, Wi-Fi, Wi-Fi Direct, Epson Connect',
      'Resolusi Cetak': '5760 x 1440 dpi (Variable-Sized Droplet)',
      'Kecepatan Cetak': 'Hingga 33 ppm (Black) / 15 ppm (Color)',
      'Ukuran Kertas': 'Legal, A4, B5, Letter, Amplop, Custom',
      'Garansi': '2 Tahun atau 30.000 lembar (resmi Epson Indonesia)'
    },
    features: [
      'Sistem tangki terintegrasi bebas tumpah',
      'Cetak nirkabel langsung dari smartphone melalui Epson Smart Panel',
      'Hemat biaya operasional per halaman'
    ],
    tags: ['printer', 'epson', 'ecotank', 'scan', 'copy', 'wifi']
  },
  {
    id: 6,
    name: 'MikroTik Cloud Router Switch CRS326-24G-2S+RM',
    category: 'networking',
    categoryName: 'Jaringan & Networking',
    brand: 'MikroTik',
    sku: 'MT-CRS326-24G',
    price: 3850000,
    priceFormatted: 'Rp 3.850.000',
    stock: 6,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'Resmi Distributor Indonesia',
    image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Switch Manageable 24-Port Gigabit Ethernet + 2 SFP+ 10Gbps untuk infrastruktur kantor.',
    description: 'Switch Layer 2 / Layer 3 enterprise bertenaga Dual Boot (RouterOS atau SwOS) dengan performa non-blocking throughput tinggi, ideal untuk sentralisasi jaringan komputer kantor.',
    specifications: {
      'Port LAN': '24x 10/100/1000 Gigabit Ethernet Ports',
      'Port Fiber': '2x 10G SFP+ Cages',
      'Sistem Operasi': 'Dual Boot: RouterOS Level 5 / SwOS',
      'Arsitektur': 'ARM 32bit 98DX3236 @ 800 MHz',
      'Form Factor': '1U Rackmount Chassis (Mounting brackets included)',
      'Garansi': '1 Tahun Garansi Resmi MikroTik Indonesia'
    },
    features: [
      '24 Port Gigabit stabil untuk PC klien & printer kantor',
      '2 Port Uplink SFP+ 10Gbps untuk server dan backbone',
      'Dukungan VLAN, port forwarding, ACL filter'
    ],
    tags: ['jaringan', 'switch', 'mikrotik', 'gigabit', 'rackmount']
  },
  {
    id: 7,
    name: 'Synology DiskStation DS923+ 4-Bay NAS Server',
    category: 'server',
    categoryName: 'Server & Storage',
    brand: 'Synology',
    sku: 'SYN-DS923-PLUS',
    price: 10900000,
    priceFormatted: 'Rp 10.900.000',
    stock: 3,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'Resmi Synology Indonesia',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Pusat penyimpanan data terpusat, backup otomatis, dan kolaborasi file kantor yang aman.',
    description: 'Synology DS923+ adalah solusi penyimpanan terpasang jaringan (NAS) fleksibel untuk bisnis kecil hingga menengah. Mengamankan aset dokumen penting, file pengadaan, dan backup komputer seluruh staf.',
    specifications: {
      'Drive Bays': '4-Bay (Dapat diperluas hingga 9 bay dengan DX517)',
      'Prosesor': 'AMD Ryzen R1600 Dual-Core 2.6 GHz (up to 3.1 GHz)',
      'Memori RAM': '4GB DDR4 ECC (Upgradable to 32GB ECC)',
      'M.2 NVMe Slot': '2x Slot M.2 untuk SSD Cache Akcelerasi',
      'Port Jaringan': '2x 1GbE RJ-45 dengan Link Aggregation / Failover',
      'Sistem Operasi': 'Synology DiskStation Manager (DSM)',
      'Garansi': '3 Tahun Garansi Resmi Synology'
    },
    features: [
      'Penyimpanan cloud privat mandiri tanpa biaya langganan bulanan',
      'Proteksi Ransomware dengan snapshot berkala',
      'Sinkronisasi multi-perangkat mudah dan aman'
    ],
    tags: ['server', 'nas', 'synology', 'storage', 'backup', 'data']
  },
  {
    id: 8,
    name: 'APC Easy UPS BVX1200LI-MS 1200VA / 650W',
    category: 'accessories',
    categoryName: 'Aksesoris & Periferal',
    brand: 'Schneider APC',
    sku: 'APC-BVX-1200VA',
    price: 1850000,
    priceFormatted: 'Rp 1.850.000',
    stock: 20,
    stockStatus: 'Tersedia (Ready Stock)',
    tkdnStatus: 'Sertifikasi Keamanan SNI & Resmi',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
    shortDesc: 'Stabilizer dan baterai cadangan penyuplai daya tak terputus untuk PC dan server kantor.',
    description: 'Melindungi perangkat komputer kerja dan perangkat jaringan dari kerusakan akibat lonjakan listrik, tegangan tidak stabil, serta pemadaman listrik mendadak.',
    specifications: {
      'Kapasitas Output': '1200VA / 650 Watts',
      'Tipe Outlet': '5x Universal Sockets (Surge Protected & Battery Backup)',
      'Fitur Voltase': 'Automatic Voltage Regulation (AVR)',
      'Panjang Kabel': '1.2 Meter',
      'Garansi': '2 Tahun Garansi Resmi APC Schneider Electric'
    },
    features: [
      'Menjaga komputer tetap hidup saat listrik padam untuk simpan file kerja',
      'AVR terintegrasi menjaga voltase tetap stabil tanpa boros baterai',
      'Slot colokan universal cocok untuk berbagai tipe steker'
    ],
    tags: ['ups', 'apc', 'listrik', 'stabilizer', 'perlengkapan']
  }
];
