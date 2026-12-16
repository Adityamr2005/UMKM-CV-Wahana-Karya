/**
 * Aturan Pencocokan Search DS (diselaraskan dengan sheet Aturan_Pencocokan tim DS):
 * 1. Teks yang dicari: nama_produk + merek + tipe + model (spesifikasi RAM/CPU tidak ikut dicari).
 * 2. Kata kunci dipecah per spasi; produk cocok jika SEMUA kata ditemukan (AND), case-insensitive.
 * 3. Sinonim: notebook <-> laptop; komputer / desktop <-> pc / aio; kamera <-> camera.
 */
const SEARCH_SYNONYMS = {
  notebook: ['notebook', 'laptop'],
  laptop: ['laptop', 'notebook'],
  komputer: ['komputer', 'pc', 'aio', 'desktop'],
  desktop: ['desktop', 'pc', 'aio', 'komputer'],
  kamera: ['kamera', 'camera'],
  camera: ['camera', 'kamera'],
};

export function matchesProductSearch(product, rawQuery) {
  if (!rawQuery || rawQuery.trim() === '') return true;

  const searchableText = [product.name, product.brand, product.tipe, product.model]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const tokens = rawQuery
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return tokens.every((token) => {
    const candidates = SEARCH_SYNONYMS[token] || [token];
    return candidates.some((word) => searchableText.includes(word));
  });
}
