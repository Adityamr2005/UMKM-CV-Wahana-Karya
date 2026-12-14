import apiClient, { USE_MOCK_FALLBACK } from './api';
import { MOCK_PRODUCTS, CATEGORIES } from '../data/mockProducts';
import { normalizeProduct, normalizeCategory } from './normalizers';

export const productService = {
  /**
   * Mengambil daftar produk dengan filter, pencarian, dan pengurutan dari API Laravel
   * Endpoint: GET /api/products?search=&category=&sort_by=
   */
  async getProducts({ search = '', category = 'all', sortBy = 'default' } = {}) {
    try {
      const response = await apiClient.get('/products', {
        params: {
          search: search || undefined,
          category: category !== 'all' ? category : undefined,
          sort_by: sortBy !== 'default' ? sortBy : undefined,
        },
      });

      const rawList = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];

      return {
        success: true,
        data: rawList.map(normalizeProduct).filter(Boolean),
        meta: response.data?.meta || null,
        isMock: false,
      };
    } catch (error) {
      if (USE_MOCK_FALLBACK) {
        let results = [...MOCK_PRODUCTS];

        if (category && category !== 'all') {
          results = results.filter((p) => p.category === category);
        }

        if (search && search.trim() !== '') {
          const q = search.toLowerCase().trim();
          results = results.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.sku.toLowerCase().includes(q) ||
              p.shortDesc.toLowerCase().includes(q) ||
              p.tags.some((tag) => tag.toLowerCase().includes(q))
          );
        }

        if (sortBy === 'price_asc') {
          results.sort((a, b) => a.price - b.price);
        } else if (sortBy === 'price_desc') {
          results.sort((a, b) => b.price - a.price);
        } else if (sortBy === 'name_asc') {
          results.sort((a, b) => a.name.localeCompare(b.name));
        }

        return {
          success: true,
          data: results,
          meta: { total: results.length, source: 'fallback' },
          isMock: true,
        };
      }
      throw new Error(error?.response?.data?.message || 'Gagal memuat daftar produk dari API Laravel.');
    }
  },

  /**
   * Mengambil detail satu produk berdasarkan ID dari API Laravel
   * Endpoint: GET /api/products/{id}
   */
  async getProductById(id) {
    try {
      const response = await apiClient.get(`/products/${id}`);
      const rawItem = response.data?.data || response.data;
      const normalized = normalizeProduct(rawItem);

      if (!normalized) {
        throw new Error('Data produk kosong.');
      }

      return { success: true, data: normalized, isMock: false };
    } catch (error) {
      if (USE_MOCK_FALLBACK) {
        const product = MOCK_PRODUCTS.find((p) => String(p.id) === String(id));
        if (product) {
          return { success: true, data: product, isMock: true };
        }
        const notFoundErr = new Error('Produk tidak ditemukan di katalog.');
        notFoundErr.code = 'NOT_FOUND';
        throw notFoundErr;
      }
      throw new Error(error?.response?.data?.message || 'Gagal memuat detail produk dari API Laravel.');
    }
  },

  /**
   * Mengambil daftar kategori dari API Laravel
   * Endpoint: GET /api/categories
   */
  async getCategories() {
    try {
      const response = await apiClient.get('/categories');
      const rawList = Array.isArray(response.data)
        ? response.data
        : response.data?.data || [];

      const normalized = rawList.map(normalizeCategory).filter(Boolean);
      const hasAll = normalized.some((c) => c.id === 'all');
      const finalCategories = hasAll
        ? normalized
        : [{ id: 'all', name: 'Semua Kategori' }, ...normalized];

      return { success: true, data: finalCategories, isMock: false };
    } catch {
      if (USE_MOCK_FALLBACK) {
        return { success: true, data: CATEGORIES, isMock: true };
      }
      throw new Error('Gagal memuat kategori dari API Laravel.');
    }
  },
};

export default productService;
