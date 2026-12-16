/**
 * Normalizers untuk menyamakan struktur JSON dari Backend Laravel
 * (mendukung snake_case standar Eloquent/API Resource Laravel V1 maupun camelCase)
 */

export function formatRupiah(amount) {
  if (typeof amount === 'string' && amount.includes('Rp')) return amount;
  const numeric = Number(amount) || 0;
  return `Rp ${numeric.toLocaleString('id-ID')}`;
}

function inferStatusType(stockStatus, stockNum) {
  const s = String(stockStatus || '').toLowerCase();
  if (s.includes('kurasi ditolak')) return 'rejected';
  if (s.includes('tidak diproduksi')) return 'discontinued';
  if (s.includes('tidak tayang') || s.includes('turun tayang')) return 'unlisted';
  if (s === 'tayang' || s.includes('ready')) return 'active';
  return stockNum > 0 ? 'active' : 'unlisted';
}

export function getProductStatusStyle(product) {
  const type = product?.statusType || inferStatusType(product?.stockStatus, product?.stock);
  switch (type) {
    case 'active':
      return {
        dotClass: 'bg-emerald-400 animate-pulse',
        pillClass: 'bg-emerald-950/85 text-emerald-200 border-emerald-500/40',
        badgeClass: 'bg-emerald-100/90 text-emerald-900 border-emerald-300',
        shortLabel: 'Tayang',
      };
    case 'unlisted':
      return {
        dotClass: 'bg-amber-400',
        pillClass: 'bg-amber-950/85 text-amber-200 border-amber-500/40',
        badgeClass: 'bg-amber-100/90 text-amber-900 border-amber-300',
        shortLabel: 'Turun Tayang • Cek PIC',
      };
    case 'discontinued':
    case 'rejected':
    default:
      return {
        dotClass: 'bg-rose-400',
        pillClass: 'bg-slate-950/85 text-rose-200 border-rose-500/40',
        badgeClass: 'bg-rose-100/90 text-rose-900 border-rose-300',
        shortLabel: type === 'rejected' ? 'Kurasi Ditolak' : 'Tidak Diproduksi',
      };
  }
}

export function normalizeProduct(raw) {
  if (!raw) return null;

  const rawCategorySlug =
    typeof raw.category === 'object' && raw.category !== null
      ? raw.category.slug || raw.category.id || 'all'
      : raw.category || raw.category_slug || 'laptop';

  // Map Video Conference & Lensa Kamera ke kategori 'accessories'
  const normalizedSlugLower = String(rawCategorySlug).toLowerCase().trim();
  const categorySlug = [
    'video_conference',
    'video-conference',
    'camera',
    'camera_lens',
    'lensa_kamera',
  ].includes(normalizedSlugLower)
    ? 'accessories'
    : rawCategorySlug;

  const categoryName =
    categorySlug === 'accessories' && categorySlug !== rawCategorySlug
      ? 'Aksesoris & Periferal'
      : raw.categoryName ||
        raw.category_name ||
        (typeof raw.category === 'object' && raw.category !== null ? raw.category.name : null) ||
        'Perangkat IT';

  const priceNum = Number(raw.price) || 0;
  const stockNum = Number(raw.stock ?? 0);

  let specs = raw.specifications || raw.specs || {};
  if (typeof specs === 'string') {
    try {
      specs = JSON.parse(specs);
    } catch {
      specs = {};
    }
  }

  let features = raw.features || [];
  if (typeof features === 'string') {
    try {
      features = JSON.parse(features);
    } catch {
      features = [];
    }
  }

  let tags = raw.tags || [];
  if (typeof tags === 'string') {
    tags = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }

  const stockStatus =
    raw.stockStatus ||
    raw.stock_status ||
    (stockNum > 0 ? 'Tayang' : 'Tidak Tayang (Cek PIC)');

  return {
    id: raw.id,
    productCode: raw.productCode || raw.product_code || raw.sku || `WK-${raw.id}`,
    name: raw.name || 'Produk Tanpa Nama',
    category: categorySlug,
    categoryName,
    brand: raw.brand || 'Resmi',
    tipe: raw.tipe || categoryName,
    model: raw.model || '',
    sku: raw.sku || raw.product_code || `WK-${raw.id}`,
    price: priceNum,
    priceFormatted: raw.priceFormatted || raw.price_formatted || formatRupiah(priceNum),
    tax: raw.tax || 'PPN 12%',
    stock: stockNum,
    stockStatus,
    statusType: raw.statusType || raw.status_type || inferStatusType(stockStatus, stockNum),
    statusNote: raw.statusNote || raw.status_note || null,
    tkdnStatus: raw.tkdnStatus || raw.tkdn_status || null,
    image:
      raw.image ||
      raw.image_url ||
      'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
    shortDesc: raw.shortDesc || raw.short_desc || raw.description?.slice(0, 120) || '',
    description: raw.description || raw.shortDesc || raw.short_desc || '',
    specifications: specs,
    features: Array.isArray(features) ? features : [],
    tags: Array.isArray(tags) ? tags : [],
  };
}

export function normalizeCategory(raw) {
  if (!raw) return null;
  return {
    id: raw.slug || raw.id,
    name: raw.name,
    count: raw.products_count ?? raw.count,
  };
}

export function normalizeOrder(raw) {
  if (!raw) return null;
  const isSim = Boolean(raw.isSimulation ?? raw.is_simulation);
  return {
    id: raw.id,
    orderNumber: raw.orderNumber || raw.order_number,
    clientName: raw.clientName || raw.client_name,
    clientType: raw.clientType || raw.client_type || 'Klien Umum',
    orderDate: raw.orderDate || raw.order_date,
    itemSummary: raw.itemSummary || raw.item_summary,
    totalAmount: Number(raw.totalAmount ?? raw.total_amount ?? 0),
    status: raw.status || 'Diproses',
    isSimulation: isSim,
    label: raw.label || (isSim ? 'Data Simulasi (Sintetis)' : 'Data Riwayat Aktual'),
  };
}

export function normalizeSearchLog(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    query: raw.query,
    categoryFilter: raw.categoryFilter || raw.category_filter || 'all',
    resultsCount: Number(raw.resultsCount ?? raw.results_count ?? 0),
    ipAddress: raw.ipAddress || raw.ip_address || '-',
    device: raw.device || 'Web Browser',
    timestamp: raw.timestamp || raw.created_at || '-',
    convertedToInquiry: Boolean(raw.convertedToInquiry ?? raw.converted_to_inquiry),
  };
}
