import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import ChatWidget from '../components/chatbot/ChatWidget';

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Navbar Konsisten di Semua Halaman */}
      <Navbar />

      {/* Main Content View (Router Outlet) */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer Konsisten */}
      <Footer />

      {/* Floating AI Chatbot Widget RAG (Tersedia di Semua Halaman) */}
      <ChatWidget />
    </div>
  );
}
