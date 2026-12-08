'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

interface TopNavbarProps {
  onRequestQuote?: () => void;
}

export function TopNavbar({ onRequestQuote }: TopNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleQuoteClick = () => {
    setMobileOpen(false);
    if (onRequestQuote) {
      onRequestQuote();
    } else {
      const el = document.getElementById('orcamento');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8FAFC]/95 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded"
        >
          PDN Projetos
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#portfolio"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Portfólio
          </a>
          <a
            href="#visualizador-3d"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Visualizador 3D
          </a>
          <a
            href="#garantias"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Garantias
          </a>
          <a
            href="#depoimentos"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Depoimentos
          </a>
          <Link
            href="/admin"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Painel Adm
          </Link>
        </nav>

        {/* Zone 3: 1 primary CTA button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleQuoteClick}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
          >
            Solicitar Orçamento
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2.5 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 bg-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3">
          <nav className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <a
              href="#portfolio"
              onClick={() => setMobileOpen(false)}
              className="py-2 hover:text-slate-900"
            >
              Portfólio
            </a>
            <a
              href="#visualizador-3d"
              onClick={() => setMobileOpen(false)}
              className="py-2 hover:text-slate-900"
            >
              Visualizador 3D
            </a>
            <a
              href="#garantias"
              onClick={() => setMobileOpen(false)}
              className="py-2 hover:text-slate-900"
            >
              Garantias
            </a>
            <a
              href="#depoimentos"
              onClick={() => setMobileOpen(false)}
              className="py-2 hover:text-slate-900"
            >
              Depoimentos
            </a>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="py-2 hover:text-slate-900"
            >
              Painel Adm
            </Link>
          </nav>
          <button
            type="button"
            onClick={handleQuoteClick}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Solicitar Orçamento
          </button>
        </div>
      )}
    </header>
  );
}
