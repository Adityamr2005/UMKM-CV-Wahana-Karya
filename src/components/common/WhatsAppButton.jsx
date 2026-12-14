import React from 'react';
import { MessageCircle } from 'lucide-react';
import { formatRupiah } from '../../services/normalizers';

const DEFAULT_PHONE = import.meta.env.VITE_WHATSAPP_PHONE || '6281234567890';
const DEFAULT_PIC = import.meta.env.VITE_WHATSAPP_PIC_NAME || 'Pak Dwi (PIC CV Wahana Karya)';

export default function WhatsAppButton({
  product = null,
  quantity = 1,
  customText = null,
  size = 'md',
  className = '',
  showIcon = true,
  children,
}) {
  const getWhatsAppUrl = () => {
    let message = '';
    if (customText) {
      message = customText;
    } else if (product) {
      const safeQty = Math.max(1, Number(quantity) || 1);
      const totalEstimate = product.price ? formatRupiah(product.price * safeQty) : product.priceFormatted;
      message =
        safeQty > 1
          ? `Halo ${DEFAULT_PIC}, saya tertarik mengajukan pengadaan *${safeQty} unit* produk *${product.name}* (${product.sku}) dengan estimasi harga satuan ${product.priceFormatted} (total estimasi ${totalEstimate}). Mohon informasi ketersediaan stok dan penerbitan Surat Penawaran Harga (SPH). Terima kasih.`
          : `Halo ${DEFAULT_PIC}, saya tertarik untuk konsultasi dan pengadaan produk *${product.name}* (${product.sku}) dengan estimasi harga ${product.priceFormatted}. Mohon informasi ketersediaan stok resmi dan prosedur penawarannya. Terima kasih.`;
    } else {
      message = `Halo ${DEFAULT_PIC}, saya ingin berkonsultasi mengenai pengadaan barang komputer dan perlengkapan IT pada CV Wahana Karya.`;
    }

    const encoded = encodeURIComponent(message);
    return `https://wa.me/${DEFAULT_PHONE}?text=${encoded}`;
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2 text-sm gap-2',
    lg: 'px-5 py-3 text-base gap-2.5 font-semibold',
  };

  return (
    <a
      href={getWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center font-medium rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-all shadow-sm hover:shadow focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 ${sizeClasses[size]} ${className}`}
      title="Hubungi PIC WhatsApp (Pak Dwi)"
    >
      {showIcon && <MessageCircle className="w-4 h-4 shrink-0" />}
      <span>{children || 'WhatsApp PIC'}</span>
    </a>
  );
}
