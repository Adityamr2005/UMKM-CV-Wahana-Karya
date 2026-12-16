import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Bot,
  User,
  Send,
  Sparkles,
  Database,
  Cpu,
  RefreshCw,
  Lock,
  AlertTriangle,
  MessageSquarePlus,
  ArrowRight,
} from 'lucide-react';
import chatService from '../services/chatService';
import productService from '../services/productService';
import { useAppState } from '../context/appState';
import WhatsAppButton from '../components/common/WhatsAppButton';

let chatMsgSeq = 100;
const nextMsgId = () => ++chatMsgSeq;

const INITIAL_WELCOME_MSG = {
  id: 1,
  sender: 'ai',
  text: 'Halo! Saya **Asisten Cerdas CV Wahana Karya**, siap membantu Anda dalam konsultasi spesifikasi teknis komputer, laptop dengan standar TKDN, server jaringan, dan perlengkapan pengadaan IT kantor.\n\nSilakan tanyakan kebutuhan unit Anda atau pilih contoh pertanyaan di samping!',
  intent: 'greeting',
  sources: ['Knowledge Base Resmi CV Wahana Karya'],
  recommendedProducts: [],
  isTemporaryResponse: true,
  time: '09:00',
};

export default function ChatbotPage() {
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get('product');
  const { qaViewMode, setQaViewMode, backendStatus } = useAppState();

  const [messages, setMessages] = useState([INITIAL_WELCOME_MSG]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [lastFailedQuery, setLastFailedQuery] = useState('');
  const [contextProduct, setContextProduct] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (initialProductId) {
      productService
        .getProductById(initialProductId)
        .then((res) => {
          if (res.data) {
            setContextProduct(res.data);
            setMessages((prev) => [
              ...prev,
              {
                id: nextMsgId(),
                sender: 'ai',
                text: `Saya melihat Anda sedang meninjau **${res.data.name}** (${res.data.sku}). Ada hal spesifik yang ingin Anda ketahui terkait sertifikasi TKDN, garansi resmi distributor, atau prosedur penerbitan penawaran harga?`,
                intent: 'context_product',
                sources: [`Katalog CV Wahana Karya: ${res.data.name}`],
                recommendedProducts: [res.data],
                isTemporaryResponse: true,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ]);
          }
        })
        .catch(() => {
          // Ignore missing product context gracefully
        });
    }
  }, [initialProductId]);

  const handleSendMessage = async (textToSend = null) => {
    const query = textToSend || inputMessage;
    if (!query.trim() || loading) return;

    setChatError(null);
    setLastFailedQuery('');

    const userMsg = {
      id: nextMsgId(),
      sender: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await chatService.sendMessage({
        message: query.trim(),
        contextProductId: contextProduct ? contextProduct.id : null,
      });

      const aiMsg = {
        id: nextMsgId(),
        sender: 'ai',
        text: response.answer,
        intent: response.intent,
        sources: response.sources,
        recommendedProducts: response.recommendedProducts || [],
        isTemporaryResponse: response.isTemporaryResponse,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setChatError(
        err.message || 'Gagal menghubungi layanan AI API. Silakan coba kirim ulang atau hubungi PIC.'
      );
      setLastFailedQuery(query.trim());
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const sampleCategories = [
    {
      title: 'Laptop & PC AIO (Product Master V8)',
      prompts: [
        'Rekomendasi laptop Lenovo atau ASUS yang ada di katalog',
        'Spesifikasi LENOVO Ideapad Slim 5 (WK-001) dan PC AIO A100',
      ],
    },
    {
      title: 'Printer, Video Conference & Indent',
      prompts: [
        'Printer Epson EcoTank L6290 dan L5290 yang sedang tayang',
        'Detail Video Conference Camera Logitech GROUP (WK-003)',
        'Apakah bisa pengadaan indent Switch Jaringan atau Server?',
      ],
    },
    {
      title: 'Prosedur Resmi & Uji Guardrails',
      prompts: [
        'Bagaimana alur konfirmasi stok dan penerbitan SPH via Pak Dwi?',
        'Bagaimana cuaca dan resep masakan hari ini? (Uji Guardrails)',
      ],
    },
  ];

  const isQaEmpty = qaViewMode === 'empty';
  const isQaLoading = qaViewMode === 'loading';
  const isQaError = qaViewMode === 'error';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Halaman */}
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generative AI (RAG) & Intent Classification • CV Wahana Karya</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              backendStatus.connected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus.connected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            ></span>
            {backendStatus.connected
              ? 'Terhubung ke AI API Backend'
              : 'Mode Response Sementara (Simulasi Lokal)'}
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-tight">
          Asisten AI Konsultasi Pengadaan
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl">
          Konsultasikan spesifikasi teknis, sertifikasi TKDN, dan rekomendasi perangkat pengadaan IT secara interaktif dengan dukungan response sementara sebelum integrasi penuh AI API.
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3.5">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-600" />
              <span>Arsitektur Sistem AI (Capstone)</span>
            </h3>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-medium text-slate-700">Status Respon:</span>
                <span className="text-amber-700 font-bold font-mono">
                  {backendStatus.connected ? 'Live FastAPI/Flask' : 'Response Sementara'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-medium text-slate-700">Classification:</span>
                <span className="text-indigo-700 font-bold font-mono">Intent Classifier</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-medium text-slate-700">Knowledge Base:</span>
                <span className="text-emerald-700 font-bold font-mono">Katalog IT Wahana</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-medium text-slate-700">AI Guardrails:</span>
                <span className="text-slate-900 font-bold">Fokus KBLI 47411</span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200/60 text-[11px] text-amber-900">
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Pertanyaan di luar pengadaan komputer akan dibatasi oleh guardrails sistem.</span>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Pertanyaan Rekomendasi</span>
            </h3>

            <div className="space-y-3.5">
              {sampleCategories.map((cat, idx) => (
                <div key={idx} className="space-y-1.5">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    {cat.title}
                  </h4>
                  <div className="space-y-1">
                    {cat.prompts.map((p, pIdx) => (
                      <button
                        key={pIdx}
                        onClick={() => {
                          if (qaViewMode !== 'normal') setQaViewMode('normal');
                          handleSendMessage(p);
                        }}
                        className="w-full text-left text-xs text-slate-700 hover:text-blue-600 hover:bg-blue-50/70 p-2.5 rounded-xl border border-slate-100 transition-colors font-medium"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-950 via-slate-950 to-emerald-950 text-white rounded-3xl p-5 border border-emerald-800/80 space-y-3 shadow-lg">
            <h4 className="font-bold text-sm text-emerald-300">
              Tahap Finalisasi Penawaran (SPH)
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Setelah mendapatkan saran dari AI, hubungi langsung Pak Dwi untuk konfirmasi ketersediaan barang dan penerbitan faktur resmi.
            </p>
            <WhatsAppButton size="sm" className="w-full rounded-xl font-bold py-2.5">
              Hubungi Pak Dwi (PIC CV Wahana Karya)
            </WhatsAppButton>
          </div>
        </div>

        {/* Right Chat Area */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-md flex flex-col h-[720px] overflow-hidden">
          <div className="bg-slate-950 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">
                  Catalog IQ • Asisten Cerdas Pengadaan
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-emerald-400 font-medium">
                    {backendStatus.connected ? 'RAG AI Live' : 'Mode Simulasi Response Sementara'}
                  </span>
                  {contextProduct && (
                    <span className="text-blue-300 font-semibold truncate max-w-xs">
                      • Meninjau {contextProduct.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setMessages([]);
                setChatError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
              title="Bersihkan Percakapan (Lihat Empty State)"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bersihkan Chat</span>
            </button>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/70">
            {isQaEmpty || messages.length === 0 ? (
              /* Empty State Percakapan */
              <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <MessageSquarePlus className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Mulai Konsultasi Pengadaan Baru
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
                  Belum ada riwayat percakapan. Ketik pertanyaan Anda di bawah atau pilih salah satu pertanyaan cepat untuk mencoba AI Chatbot.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    onClick={() => {
                      if (isQaEmpty) setQaViewMode('normal');
                      handleSendMessage('Rekomendasi laptop kantor dengan nilai TKDN > 40%');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
                  >
                    Tanya Rekomendasi Laptop TKDN
                  </button>
                  <button
                    onClick={() => {
                      if (isQaEmpty) setQaViewMode('normal');
                      setMessages([INITIAL_WELCOME_MSG]);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold"
                  >
                    Tampilkan Sambutan Awal
                  </button>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs shadow-xs ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                    }`}
                  >
                    {msg.intent && msg.sender === 'ai' && (
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Intent: {msg.intent}
                        </span>
                        {msg.isTemporaryResponse && (
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            Response Sementara
                          </span>
                        )}
                      </div>
                    )}

                    <div className="whitespace-pre-line space-y-1">
                      {msg.text.split('\n').map((line, i) => (
                        <p key={i}>
                          {line.startsWith('**') ? (
                            <strong>{line.replace(/\*\*/g, '')}</strong>
                          ) : line.includes('**') ? (
                            line.split('**').map((part, pIdx) =>
                              pIdx % 2 === 1 ? <strong key={pIdx}>{part}</strong> : part
                            )
                          ) : (
                            line
                          )}
                        </p>
                      ))}
                    </div>

                    {/* Kartu Rekomendasi Produk dari RAG */}
                    {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                          Produk Terkait di Katalog:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.recommendedProducts.map((prod) => (
                            <div
                              key={prod.id}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <Link
                                  to={`/product/${prod.id}`}
                                  className="text-xs font-bold text-slate-900 hover:text-blue-600 truncate block"
                                >
                                  {prod.name}
                                </Link>
                                <span className="text-[11px] font-semibold text-blue-700 block">
                                  {prod.priceFormatted}
                                </span>
                              </div>
                              <Link
                                to={`/product/${prod.id}`}
                                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 shrink-0"
                                title="Lihat Detail Produk"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-400 flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>
                          <strong className="text-slate-600">Sumber RAG:</strong> {msg.sources.join(', ')}
                        </span>
                      </div>
                    )}

                    <span
                      className={`block text-[10px] mt-1 text-right ${
                        msg.sender === 'user' ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {msg.time}
                    </span>
                  </div>
                </div>
              ))
            )}

            {/* Loading State (AI Retrieval Indicator) */}
            {(loading || isQaLoading) && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"></span>
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Retrieval informasi produk dari Knowledge Base...
                  </span>
                </div>
              </div>
            )}

            {/* Error State Banner dalam Chat */}
            {(chatError || isQaError) && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Gagal Mengirim Pertanyaan ke AI</strong>
                    <span>
                      {chatError || 'Koneksi ke endpoint AI (/api/chat/ask) mengalami gangguan.'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (isQaError) setQaViewMode('normal');
                      if (lastFailedQuery) handleSendMessage(lastFailedQuery);
                      else setChatError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold"
                  >
                    Coba Lagi
                  </button>
                  <WhatsAppButton size="sm">Hubungi Pak Dwi</WhatsAppButton>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Chat Input Form */}
          <div className="p-4 bg-white border-t border-slate-200">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Tanyakan spesifikasi teknis, TKDN, atau rekomendasi..."
                className="flex-1 bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                disabled={loading}
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || loading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-bold text-sm transition-colors shadow-xs"
              >
                <span>Kirim</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-2">
              Tekan <kbd className="px-1.5 py-0.5 bg-slate-100 rounded border border-slate-300 font-mono">Enter</kbd> untuk mengirim
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
