import apiClient, { USE_MOCK_FALLBACK } from './api';
import { MOCK_PRODUCTS } from '../data/mockProducts';

/**
 * Service AI Chatbot (RAG & Intent Classification)
 * Mendukung kontrak Laravel V1 (/api/v1/chatbot/ask -> { text })
 * maupun fallback mode response sementara menggunakan 11 produk Product Master V8.
 */
export const chatService = {
  async sendMessage({ message, contextProductId = null, sessionId = null }) {
    try {
      const response = await apiClient.post('/v1/chatbot/ask', {
        text: message,
        session_id: sessionId || undefined,
      });

      const payload = response.data?.data || response.data;
      const matchedProduct = payload.product_id
        ? MOCK_PRODUCTS.find(
            (p) =>
              String(p.productCode).toLowerCase() === String(payload.product_id).toLowerCase() ||
              String(p.id) === String(payload.product_id)
          )
        : null;

      return {
        success: true,
        answer: payload.reply || payload.answer || payload.response,
        intent: payload.intent || 'rag_v4_response',
        sources: payload.sources || ['Catalog-IQ AI Service (RAG v4.0)'],
        recommendedProducts: matchedProduct ? [matchedProduct] : payload.recommended_products || [],
        isMock: false,
        isTemporaryResponse: false,
      };
    } catch (error) {
      if (USE_MOCK_FALLBACK) {
        await new Promise((resolve) => setTimeout(resolve, 550));

        const simulated = generateSimulatedRagResponse(message, contextProductId);
        return {
          success: true,
          answer: simulated.answer,
          intent: simulated.intent,
          sources: simulated.sources,
          recommendedProducts: simulated.recommendedProducts || [],
          isMock: true,
          isTemporaryResponse: true,
        };
      }
      throw new Error(error?.response?.data?.message || 'Layanan AI Assistant sedang tidak dapat dihubungi.');
    }
  },
};

/**
 * Generator respons sementara berbasis 11 produk Product Master V8 (WK-001 .. WK-011)
 * dengan mempertahankan status masing-masing produk sesuai arahan Pak Dwi & Kak Wina.
 */
function generateSimulatedRagResponse(userMsg, productId) {
  const msg = userMsg.toLowerCase();

  // 1. Guardrails: Topik di luar konteks pengadaan barang & perlengkapan IT UMKM
  const outOfScopeKeywords = ['cuaca', 'resep', 'masak', 'sepak bola', 'presiden', 'politik', 'film', 'musik', 'saham'];
  if (outOfScopeKeywords.some((kw) => msg.includes(kw))) {
    return {
      intent: 'out_of_scope_guardrail',
      answer: `Maaf, sebagai **Asisten Pengadaan CV Wahana Karya**, saya hanya dapat membantu pertanyaan seputar katalog perangkat komputer, laptop, PC AIO, printer, video conference, lensa kamera, dan prosedur pengadaan barang IT (KBLI 47411).\n\nSilakan tanyakan spesifikasi atau rekomendasi produk yang Anda butuhkan.`,
      sources: ['Prompt Guardrails Catalog-IQ'],
      recommendedProducts: [],
    };
  }

  // 2. Konteks Produk Spesifik (dari halaman detail produk)
  if (productId) {
    const product = MOCK_PRODUCTS.find(
      (p) =>
        String(p.id) === String(productId) ||
        String(p.productCode).toLowerCase() === String(productId).toLowerCase()
    );
    if (product) {
      if (msg.includes('garansi') || msg.includes('warranty')) {
        return {
          intent: 'product_specification',
          answer: `Untuk **${product.name}** (${product.productCode}), informasi garansi yang tercatat adalah: **${product.specifications['Garansi'] || 'Dikonfirmasi melalui PIC (Pak Dwi)'}**.`,
          sources: [`Product Master V8 - ${product.productCode}`],
          recommendedProducts: [product],
        };
      }
      return {
        intent: 'product_specification',
        answer: `Ringkasan **${product.name}** (${product.productCode}):\n• **Kategori**: ${product.categoryName}\n• **Harga Katalog (${product.tax})**: ${product.priceFormatted}\n• **Status Etalase**: ${product.stockStatus} (Stok: ${product.stock} unit)\n${product.statusNote ? `• **Catatan**: ${product.statusNote}\n` : ''}\nKlik tombol **WhatsApp Pak Dwi** untuk konfirmasi ketersediaan dan penerbitan Surat Penawaran Harga (SPH).`,
        sources: [`Product Master V8 - ${product.productCode}`],
        recommendedProducts: [product],
      };
    }
  }

  // 3. Video Conference / Logitech / Rapat
  if (msg.includes('video conference') || msg.includes('logitech') || msg.includes('rapat') || msg.includes('meeting')) {
    const vcProd = MOCK_PRODUCTS.find((p) => p.productCode === 'WK-003');
    return {
      intent: 'product_catalog_search',
      answer: `Untuk kebutuhan **Video Conference** (kategori *Aksesoris & Periferal*), tersedia produk berstatus **Tayang**:\n• **${vcProd.name}** (${vcProd.productCode}) — Model ${vcProd.model}\n• Harga Katalog (PPN 12%): **${vcProd.priceFormatted}** | Stok: **${vcProd.stock} unit**\n• Spesifikasi: Kamera PTZ Full HD 1080p, zoom 10x lossless, speakerphone 4 mikrofon untuk 14–20 orang.`,
      sources: ['Product Master V8 - WK-003'],
      recommendedProducts: vcProd ? [vcProd] : [],
    };
  }

  // 4. Lensa Kamera / Sony
  if (msg.includes('lensa') || msg.includes('sony') || msg.includes('kamera')) {
    const mediaProds = MOCK_PRODUCTS.filter((p) => p.category === 'accessories');
    return {
      intent: 'product_catalog_search',
      answer: `Pada kategori **Aksesoris & Periferal**, terdapat 2 produk terkait kamera & video conference:\n1. **Video Conference Camera Logitech** (WK-003 — ${mediaProds[0]?.priceFormatted}) • Status: **Tayang** (Stok 2 unit).\n2. **Lensa Kamera Wide Sony FE 16-35mm f2.8** (WK-008 — ${mediaProds[1]?.priceFormatted}) • Status: **Tidak Tayang (Kurasi Ditolak)**, stok 0.\n\nUntuk permintaan lensa/kamera alternatif, silakan hubungi **Pak Dwi (PIC)** via WhatsApp.`,
      sources: ['Product Master V8 - WK-003 & WK-008'],
      recommendedProducts: mediaProds,
    };
  }

  // 5. Jaringan / Networking & Server (0 produk di katalog -> opsi indent PIC)
  if (
    msg.includes('mikrotik') ||
    msg.includes('switch') ||
    msg.includes('router') ||
    msg.includes('jaringan') ||
    msg.includes('networking') ||
    msg.includes('server') ||
    msg.includes('nas') ||
    msg.includes('rack')
  ) {
    return {
      intent: 'non_catalog_product_request',
      answer: `Saat ini kategori **Jaringan & Networking** maupun **Server & Storage** belum memiliki produk terdaftar di katalog (0 produk).\n\nAnda dapat menghubungi **Pak Dwi (PIC CV Wahana Karya)** melalui tombol **WhatsApp** untuk menanyakan pengadaan khusus (indent) sesuai spesifikasi KAK kantor Anda.`,
      sources: ['Aturan Katalog Product Master V8'],
      recommendedProducts: [],
    };
  }

  // 6. Printer / Epson
  if (msg.includes('printer') || msg.includes('epson') || msg.includes('ecotank') || msg.includes('scan') || msg.includes('cetak')) {
    const printers = MOCK_PRODUCTS.filter((p) => p.category === 'printer');
    return {
      intent: 'product_recommendation',
      answer: `Untuk kategori **Printer & Scanner**, tersedia 2 produk **Tayang** dan siap dipesan:\n1. **Printer EPSON EcoTank L6290** (WK-010 — **${printers[0]?.priceFormatted}**, Stok 3) — Print, Scan, Copy, Fax + ADF & Auto Duplex.\n2. **Printer Epson EcoTank L5290** (WK-011 — **${printers[1]?.priceFormatted}**, Stok 3) — Print, Scan, Copy, Fax + ADF 30 lembar, Wi-Fi Direct & Ethernet.`,
      sources: ['Product Master V8 - WK-010 & WK-011'],
      recommendedProducts: printers,
    };
  }

  // 7. PC AIO / Desktop / Komputer
  if (msg.includes('pc') || msg.includes('desktop') || msg.includes('aio') || msg.includes('komputer')) {
    const desktops = MOCK_PRODUCTS.filter((p) => p.category === 'desktop');
    return {
      intent: 'product_catalog_search',
      answer: `Berikut 3 unit **PC Desktop & AIO** pada Product Master V8 (status *Tidak Tayang / Turun Tayang* — dapat disediakan sesuai permintaan via PIC):\n1. **PC Lenovo AIO A100** (WK-009 — ${desktops[2]?.priceFormatted}, Core i3 N305, 8GB, 512GB SSD, Stok 1)\n2. **LENOVO PC AIO i5-12450H** (WK-004 — ${desktops[0]?.priceFormatted}, 8GB, 512GB SSD, 23.8", DVD, Stok 2)\n3. **LENOVO AIO 3 24IAP7** (WK-006 — ${desktops[1]?.priceFormatted}, 8GB, 512GB SSD, MX550 4GB, Stok 2)`,
      sources: ['Product Master V8 - WK-004, WK-006, WK-009'],
      recommendedProducts: desktops,
    };
  }

  // 8. Laptop / Notebook
  if (msg.includes('laptop') || msg.includes('notebook') || msg.includes('lenovo') || msg.includes('asus') || msg.includes('ideapad') || msg.includes('vivobook')) {
    const laptops = MOCK_PRODUCTS.filter((p) => p.category === 'laptop');
    return {
      intent: 'product_recommendation',
      answer: `Pada kategori **Laptop & Notebook**, tercatat 4 produk di Product Master V8:\n1. **ASUS VIVOBOOK 14 A1404VA** (WK-007 — ${laptops[3]?.priceFormatted}, i5-1335U, 8GB/512GB, Stok 2) — *Turun Tayang (tersedia by request)*\n2. **Lenovo ideapad slim 5i** (WK-002 — ${laptops[1]?.priceFormatted}, i7-13620H, Stok 2) — *Turun Tayang (tersedia by request)*\n3. **LENOVO Ideapad Slim 5 Touchscreen** (WK-001 — ${laptops[0]?.priceFormatted}, i7-13620H, 16GB/512GB, Stok 2) — *Turun Tayang (tersedia by request)*\n4. **ASUS Gaming K16 (K3605)** (WK-005 — ${laptops[2]?.priceFormatted}, Stok 0) — *Sudah tidak diproduksi lagi (cek pengganti via PIC)*`,
      sources: ['Product Master V8 - WK-001, WK-002, WK-005, WK-007'],
      recommendedProducts: laptops,
    };
  }

  // 9. Prosedur Pengadaan / WhatsApp PIC
  if (
    msg.includes('beli') ||
    msg.includes('pesan') ||
    msg.includes('sph') ||
    msg.includes('bast') ||
    msg.includes('faktur') ||
    msg.includes('pajak') ||
    msg.includes('kontak') ||
    msg.includes('wa') ||
    msg.includes('dwi') ||
    msg.includes('pic')
  ) {
    return {
      intent: 'human_consultation',
      answer: `Untuk konfirmasi stok terkini (terutama produk berstatus *Turun Tayang* yang tetap dapat disediakan by request), penerbitan **Surat Penawaran Harga (SPH)**, dan faktur PPN 12%, silakan klik tombol **WhatsApp Pak Dwi** untuk terhubung langsung dengan PIC resmi CV Wahana Karya.`,
      sources: ['SOP Pengadaan CV Wahana Karya'],
      recommendedProducts: [],
    };
  }

  // 10. Default
  return {
    intent: 'greeting',
    answer: `Halo, saya **Asisten Cerdas CV Wahana Karya** (Mode Response Sementara). Katalog saat ini memuat **11 produk Product Master V8**:\n• 4 Laptop (Lenovo IdeaPad & ASUS)\n• 3 PC AIO (Lenovo)\n• 2 Printer Epson EcoTank *(Tayang)*\n• 2 Aksesoris & Periferal (Video Conference Logitech *Tayang* & Lensa Sony)\n\nSilakan tanyakan produk, spesifikasi, atau perbandingan harga yang Anda butuhkan!`,
    sources: ['Product Master V8 CV Wahana Karya'],
    recommendedProducts: MOCK_PRODUCTS.filter((p) => p.statusType === 'active'),
  };
}

export default chatService;
