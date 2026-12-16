import apiClient, { USE_MOCK_FALLBACK } from './api';
import { MOCK_PRODUCTS } from '../data/mockProducts';

/**
 * Service AI Chatbot (RAG & Intent Classification)
 * Berkomunikasi dengan endpoint Laravel (/api/chat/ask),
 * dan memiliki Mode Response Sementara (Simulasi Lokal) saat AI API belum aktif.
 */
export const chatService = {
  async sendMessage({ message, contextProductId = null, conversationHistory = [] }) {
    try {
      const response = await apiClient.post('/chat/ask', {
        message,
        context_product_id: contextProductId,
        history: conversationHistory,
      });

      return {
        success: true,
        answer: response.data.answer || response.data.response,
        intent: response.data.intent || 'product_inquiry',
        sources: response.data.sources || [],
        recommendedProducts: response.data.recommended_products || [],
        isMock: false,
        isTemporaryResponse: false,
      };
    } catch (error) {
      if (USE_MOCK_FALLBACK) {
        // Simulasi latensi AI agar loading state terlihat natural saat testing
        await new Promise((resolve) => setTimeout(resolve, 650));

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
 * Generator respons sementara (Simulasi RAG + Intent Classification + Guardrails)
 * Mencakup seluruh produk katalog CV Wahana Karya untuk kebutuhan uji UI/UX frontend.
 */
function generateSimulatedRagResponse(userMsg, productId) {
  const msg = userMsg.toLowerCase();

  // 1. Guardrails: Topik di luar konteks pengadaan barang & perlengkapan IT UMKM
  const outOfScopeKeywords = ['cuaca', 'resep', 'masak', 'sepak bola', 'presiden', 'politik', 'film', 'musik', 'saham'];
  if (outOfScopeKeywords.some((kw) => msg.includes(kw))) {
    return {
      intent: 'out_of_scope_guardrail',
      answer: `Maaf, sebagai **Asisten Pengadaan CV Wahana Karya**, saya hanya dapat membantu pertanyaan seputar katalog perangkat komputer, laptop ber-TKDN, jaringan kantor, server, printer, dan prosedur pengadaan barang IT (KBLI 47411).\n\nSilakan tanyakan spesifikasi atau rekomendasi produk yang Anda butuhkan untuk kantor atau instansi Anda.`,
      sources: ['Prompt Guardrails CV Wahana Karya'],
      recommendedProducts: [],
    };
  }

  // 2. Konteks Produk Spesifik (dari halaman detail produk)
  if (productId) {
    const product = MOCK_PRODUCTS.find((p) => String(p.id) === String(productId));
    if (product) {
      if (msg.includes('garansi') || msg.includes('warranty')) {
        return {
          intent: 'warranty_inquiry',
          answer: `Untuk produk **${product.name}**, garansi resminya adalah: **${product.specifications['Garansi'] || 'Garansi Resmi Distributor'}**. Klaim layanan purna jual dapat dibantu langsung melalui tim CV Wahana Karya.`,
          sources: [`Katalog ${product.name} - Spesifikasi Garansi`],
          recommendedProducts: [product],
        };
      }
      if (msg.includes('tkdn') || msg.includes('pemerintah') || msg.includes('bumn')) {
        return {
          intent: 'tkdn_inquiry',
          answer: `Produk **${product.name}** memiliki status kualifikasi: **${product.tkdnStatus}**. Sangat sesuai untuk kebutuhan pengadaan instansi pemerintah, pendidikan, maupun BUMN.`,
          sources: [`Database TKDN CV Wahana Karya - ${product.sku}`],
          recommendedProducts: [product],
        };
      }
      return {
        intent: 'product_detail',
        answer: `Berikut ringkasan **${product.name}** (${product.sku}):\n• **Kategori**: ${product.categoryName}\n• **Prosesor / Inti**: ${product.specifications['Prosesor'] || product.specifications['Fungsi'] || product.specifications['Kapasitas Output'] || '-'}\n• **Estimasi Harga HPS**: ${product.priceFormatted}\n• **Status Stok**: ${product.stockStatus} (${product.stock} unit)\n\nKlik tombol **WhatsApp Pak Dwi** jika ingin langsung diterbitkan Surat Penawaran Harga (SPH).`,
        sources: [`Katalog CV Wahana Karya: ${product.name}`],
        recommendedProducts: [product],
      };
    }
  }

  // 3. Pertanyaan Video Conference / Kamera / Lensa Kamera
  if (
    msg.includes('video conference') ||
    msg.includes('meeting') ||
    msg.includes('rapat') ||
    msg.includes('kamera') ||
    msg.includes('lensa') ||
    msg.includes('logitech') ||
    msg.includes('canon')
  ) {
    const mediaProds = MOCK_PRODUCTS.filter(
      (p) =>
        p.category === 'accessories' &&
        (p.tags.includes('video conference') || p.tags.includes('lensa kamera'))
    );
    return {
      intent: 'audiovisual_camera_inquiry',
      answer: `Untuk kebutuhan **Video Conference & Peralatan Kamera** (termasuk dalam kategori *Aksesoris, Kamera & Periferal*), kami menyediakan:\n1. **Logitech Rally Bar Mini** (${mediaProds[0]?.priceFormatted || 'Rp 16.400.000'}) — Kamera rapat 4K Ultra-HD + AI Auto-Framing.\n2. **Canon RF 24-105mm f/4L IS USM** (${mediaProds[1]?.priceFormatted || 'Rp 18.900.000'}) — Lensa profesional untuk dokumentasi & kehumasan.\n\nKeduanya bergaransi resmi distributor Indonesia.`,
      sources: ['Knowledge Base CV Wahana Karya - Aksesoris, Kamera & Periferal'],
      recommendedProducts: mediaProds,
    };
  }

  // 4. Pertanyaan Jaringan / MikroTik / Switch atau Server / NAS (Kategori 0 produk di katalog -> opsi indent PIC)
  if (
    msg.includes('mikrotik') ||
    msg.includes('switch') ||
    msg.includes('jaringan') ||
    msg.includes('lan') ||
    msg.includes('router') ||
    msg.includes('server') ||
    msg.includes('nas') ||
    msg.includes('synology') ||
    msg.includes('backup') ||
    msg.includes('storage')
  ) {
    return {
      intent: 'indent_procurement_inquiry',
      answer: `Saat ini perangkat kategori **Jaringan & Networking** maupun **Server & Storage** belum ditampilkan stok regulernya di katalog (0 produk tampil).\n\nNamun **CV Wahana Karya** tetap melayani pengadaan perangkat jaringan (MikroTik/Cisco/Switch) maupun Server/NAS secara **pemesanan khusus / indent** sesuai spesifikasi KAK Anda.\n\nSilakan klik tombol **WhatsApp Pak Dwi** untuk mengajukan permintaan penawaran (SPH).`,
      sources: ['SOP Pengadaan & Indent CV Wahana Karya'],
      recommendedProducts: [],
    };
  }

  // 5. Pertanyaan UPS / Listrik / Stabilizer / APC
  if (msg.includes('ups') || msg.includes('apc') || msg.includes('listrik') || msg.includes('baterai') || msg.includes('stabilizer')) {
    const upsProd = MOCK_PRODUCTS.find((p) => p.sku === 'APC-BVX-1200VA');
    return {
      intent: 'accessories_inquiry',
      answer: `Untuk menjaga keamanan PC kantor dan peralatan rapat dari pemadaman listrik, kami merekomendasikan **${upsProd.name}** (${upsProd.priceFormatted}).\n• Kapasitas **1200VA / 650 Watts** dengan 5x colokan universal dan fitur AVR stabilisator tegangan otomatis.\n• Ready stock **${upsProd.stock} unit**.`,
      sources: ['Knowledge Base CV Wahana Karya - Aksesoris, Kamera & Periferal'],
      recommendedProducts: upsProd ? [upsProd] : [],
    };
  }

  // 6. Pertanyaan Printer / Scan / Epson
  if (msg.includes('printer') || msg.includes('scan') || msg.includes('cetak') || msg.includes('epson')) {
    const printerProd = MOCK_PRODUCTS.find((p) => p.category === 'printer');
    return {
      intent: 'printer_inquiry',
      answer: `Untuk kebutuhan cetak kantor yang hemat operasional, kami menyarankan **${printerProd.name}** (${printerProd.priceFormatted}).\n• Mendukung **Print, Scan, Copy** dengan sistem tangki tinta anti-tumpah dan konektivitas **Wi-Fi Direct**.\n• Garansi resmi Epson Indonesia 2 Tahun.`,
      sources: ['Knowledge Base Produk Printer CV Wahana Karya'],
      recommendedProducts: printerProd ? [printerProd] : [],
    };
  }

  // 7. Pertanyaan PC Desktop / All-in-One / Workstation
  if (msg.includes('pc') || msg.includes('desktop') || msg.includes('aio') || msg.includes('all in one') || msg.includes('workstation')) {
    const desktops = MOCK_PRODUCTS.filter((p) => p.category === 'desktop');
    return {
      intent: 'desktop_recommendation',
      answer: `Untuk perangkat PC Desktop & All-in-One kantor, tersedia 2 opsi unggulan di CV Wahana Karya:\n1. **Dell OptiPlex 7010 Tower** (${desktops[0]?.priceFormatted}) — Intel Core i7 Gen-13 + Monitor 24" untuk komputasi berat & akuntansi.\n2. **HP ProOne 240 G10 All-in-One** (${desktops[1]?.priceFormatted}) — Intel Core i5 hemat ruang meja kerja untuk resepsionis & front office.`,
      sources: ['Knowledge Base CV Wahana Karya - PC Desktop & AIO'],
      recommendedProducts: desktops,
    };
  }

  // 8. Pertanyaan Laptop / Notebook / TKDN / Budget
  if (msg.includes('laptop') || msg.includes('notebook') || msg.includes('tkdn') || msg.includes('thinkpad') || msg.includes('asus')) {
    const laptops = MOCK_PRODUCTS.filter((p) => p.category === 'laptop');
    return {
      intent: 'laptop_recommendation',
      answer: `Berikut rekomendasi laptop pengadaan CV Wahana Karya yang memenuhi kualifikasi instansi:\n\n1. **Lenovo ThinkPad L14 Gen 4** (${laptops[0]?.priceFormatted}) — Intel Core i5-1335U, 16GB RAM, sertifikasi **${laptops[0]?.tkdnStatus}**, standar militer MIL-STD-810H.\n2. **ASUS ExpertBook B1400** (${laptops[1]?.priceFormatted}) — Intel Core i3-1215U, 8GB RAM, efisien anggaran untuk administrasi & sekolah.\n\nApakah Anda ingin dibuatkan penawaran untuk jumlah unit tertentu?`,
      sources: ['Knowledge Base CV Wahana Karya - Kategori Laptop & TKDN'],
      recommendedProducts: laptops,
    };
  }

  // 9. Prosedur Pengadaan, SPH, Faktur Pajak, BAST, WhatsApp PIC
  if (
    msg.includes('beli') ||
    msg.includes('pesan') ||
    msg.includes('sph') ||
    msg.includes('bast') ||
    msg.includes('faktur') ||
    msg.includes('pajak') ||
    msg.includes('kontak') ||
    msg.includes('wa') ||
    msg.includes('dwi')
  ) {
    return {
      intent: 'procurement_sop',
      answer: `CV Wahana Karya melayani pengadaan resmi dengan dokumen lengkap:\n• **Surat Penawaran Harga (SPH)**\n• **Faktur Pajak Resmi (PKP)** & **Berita Acara Serah Terima (BAST)**\n• Dukungan pembayaran sesuai termin instansi/korporasi.\n\nSilakan tekan tombol **WhatsApp Pak Dwi (PIC Resmi)** untuk memproses surat penawaran Anda hari ini.`,
      sources: ['SOP Administrasi Pengadaan CV Wahana Karya'],
      recommendedProducts: [],
    };
  }

  // 10. Jawaban Umum Default
  return {
    intent: 'general_faq',
    answer: `Halo, saya **Asisten Cerdas CV Wahana Karya** (Mode Response Sementara). Saya dapat membantu Anda menelusuri:\n• Rekomendasi Laptop TKDN, PC Desktop, dan All-in-One\n• Perangkat Video Conference, Lensa Kamera, Printer Epson, & UPS APC\n• Pengajuan indent kategori Jaringan & Server serta penerbitan SPH, BAST, dan Faktur Pajak\n\nSilakan sebutkan perangkat atau anggaran yang sedang Anda cari!`,
    sources: ['Knowledge Base Utama CV Wahana Karya'],
    recommendedProducts: MOCK_PRODUCTS.slice(0, 2),
  };
}

export default chatService;
