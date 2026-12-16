import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Send,
  Bot,
  User,
  Sparkles,
  Minimize2,
  Maximize2,
  AlertTriangle,
} from 'lucide-react';
import chatService from '../../services/chatService';
import WhatsAppButton from '../common/WhatsAppButton';

let widgetMsgSeq = 500;
const nextWidgetMsgId = () => ++widgetMsgSeq;

export default function ChatWidget({ defaultOpen = false, initialProductId = null }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: 'Halo! Saya **Asisten Cerdas CV Wahana Karya**. Ada yang ingin ditanyakan terkait spesifikasi, sertifikasi TKDN, atau konsultasi pengadaan barang IT kantor?',
      isTemporaryResponse: true,
      time: 'Baru saja',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isMinimized, setIsMinimized] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
    }
  }, [messages, isOpen, isMinimized, loading]);

  const handleSendMessage = async (customText = null) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || loading) return;

    setErrorMsg(null);

    const userMsg = {
      id: nextWidgetMsgId(),
      sender: 'user',
      text: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await chatService.sendMessage({
        message: textToSend.trim(),
        contextProductId: initialProductId,
      });

      const aiMsg = {
        id: nextWidgetMsgId(),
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
      setErrorMsg(err.message || 'Gagal menghubungi AI API.');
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

  const quickPrompts = [
    'Printer Epson EcoTank yang sedang tayang',
    'Detail Video Conference Logitech GROUP (WK-003)',
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white px-5 py-3.5 rounded-full shadow-2xl hover:shadow-blue-500/40 hover:scale-105 active:scale-95 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
          aria-label="Buka Chatbot AI"
        >
          <div className="relative">
            <Bot className="w-6 h-6 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-white animate-pulse"></span>
          </div>
          <div className="text-left">
            <span className="block text-xs font-black tracking-wide leading-tight">AI Assistant</span>
            <span className="block text-[10px] text-blue-100 font-medium leading-tight">
              Tanya Produk & RAG
            </span>
          </div>
        </button>
      )}

      {/* Floating Modal Box */}
      {isOpen && (
        <div
          className={`bg-white rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col transition-all duration-300 overflow-hidden ${
            isMinimized
              ? 'w-72 h-14'
              : 'w-[92vw] sm:w-[430px] h-[600px] max-h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="bg-slate-950 text-white p-4 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm leading-tight">AI Asisten Wahana</h3>
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono px-1.5 py-0.2 rounded font-bold">
                    Simulasi
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-tight">
                  Konsultasi Spesifikasi & TKDN
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                title={isMinimized ? 'Perbesar' : 'Kecilkan'}
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                title="Tutup Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/70">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${
                      msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                        msg.sender === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>

                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                        msg.sender === 'user'
                          ? 'bg-blue-600 text-white rounded-tr-none'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                      }`}
                    >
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

                      {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                          {msg.recommendedProducts.map((p) => (
                            <Link
                              key={p.id}
                              to={`/product/${p.id}`}
                              onClick={() => setIsOpen(false)}
                              className="block px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-[11px] font-bold text-blue-700"
                            >
                              Lihat: {p.name} ({p.priceFormatted}) →
                            </Link>
                          ))}
                        </div>
                      )}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                          <strong className="text-slate-500">RAG:</strong> {msg.sources.join(', ')}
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
                ))}

                {loading && (
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"></span>
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        Retrieval Knowledge Base...
                      </span>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompts */}
              {messages.length <= 3 && (
                <div className="px-3 py-2 bg-slate-100/90 border-t border-slate-200">
                  <div className="flex items-center gap-1 text-[11px] text-slate-600 font-bold mb-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Contoh pertanyaan cepat:</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {quickPrompts.map((p, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(p)}
                        className="text-left text-[11px] bg-white hover:bg-blue-50 hover:text-blue-700 text-slate-700 px-2 py-1 rounded-lg border border-slate-200 transition-colors truncate max-w-full font-medium"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* WhatsApp Redirect */}
              <div className="px-3.5 py-2 bg-emerald-50 border-t border-emerald-100 flex items-center justify-between text-xs">
                <span className="text-emerald-900 font-semibold text-[11px]">Butuh SPH resmi?</span>
                <WhatsAppButton size="sm" className="py-1 px-3 text-[11px] rounded-lg font-bold">
                  WhatsApp Pak Dwi
                </WhatsAppButton>
              </div>

              {/* Input */}
              <div className="p-3 bg-white border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Tanya spek, TKDN, atau harga pengadaan..."
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                    disabled={loading}
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    disabled={!inputMessage.trim() || loading}
                    className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white disabled:text-slate-400 transition-colors shadow-xs"
                    aria-label="Kirim"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
