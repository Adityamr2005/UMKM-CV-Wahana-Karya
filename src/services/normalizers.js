/**
 * Normalizers untuk menyamakan struktur JSON dari Backend Laravel
 * (mendukung snake_case standar Eloquent/API Resource Laravel maupun camelCase)
 */

export function formatRupiah(amount) {
  if (typeof amount === 'string' && amount.includes('Rp')) return amount;
  const numeric = Number(amount) || 0;
  return `Rp ${numeric.toLocaleString('id-ID')}`;
}

export function normalizeProduct(raw) {
  if (!raw) return null;

  const rawCategorySlug =
    typeof raw.category === 'object' && raw.category !== null
      ? raw.category.slug || raw.category.id || 'all'
      : raw.category || raw.category_slug || 'laptop';

  // Map Video Conference & Lensa Kamera dari backend/DS ke 'accessories' jika belum dimapping
  const normalizedSlugLower = String(rawCategorySlug).toLowerCase().trim();
  const categorySlug =
    ['video_conference', 'video-conference', 'camera', 'camera_lens', 'lensa_kamera'].includes(
      normalizedSlugLower
    )
      ? 'accessories'
      : rawCategorySlug;

  const categoryName =
    categorySlug === 'accessories' && categorySlug !== rawCategorySlug
      ? 'Aksesoris, Kamera & Periferal'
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
    tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
  }

  return {
    id: raw.id,
    name: raw.name || 'Produk Tanpa Nama',
    category: categorySlug,
    categoryName,
    brand: raw.brand || 'Resmi',
    sku: raw.sku || `WK-${raw.id}`,
    price: priceNum,
    priceFormatted: raw.priceFormatted || raw.price_formatted || formatRupiah(priceNum),
    stock: stockNum,
    stockStatus:
      raw.stockStatus ||
      raw.stock_status ||
      (stockNum > 0 ? 'Tersedia (Ready Stock)' : 'Pre-Order / Indent'),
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
