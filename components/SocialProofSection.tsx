'use client';

import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { GuaranteeIconKey, GuaranteeItem, TestimonialItem } from '@/lib/types';

interface SocialProofSectionProps {
  guarantees: GuaranteeItem[];
  testimonials: TestimonialItem[];
  loading: boolean;
  showGuarantees?: boolean;
  showTestimonials?: boolean;
}

const ICON_MAP: Record<GuaranteeIconKey, typeof Lock> = {
  lock: Lock,
  layers: Layers,
  shield: ShieldCheck,
  filecheck: FileCheck2,
};

export function SocialProofSection({
  guarantees,
  testimonials,
  loading,
  showGuarantees = true,
  showTestimonials = true,
}: SocialProofSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!showGuarantees && !showTestimonials) {
    return null;
  }

  const safeIndex = testimonials.length > 0 ? activeIndex % testimonials.length : 0;
  const current = testimonials[safeIndex];

  const handlePrev = () => {
    if (testimonials.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  const handleNext = () => {
    if (testimonials.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % testimonials.length);
  };

  return (
    <section id="garantias" className="py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-6 space-y-20">
        {/* Garantias White-Label & Blindagem Contratual */}
        {showGuarantees && (
          <div>
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
                Blindagem Contratual &amp; Autoria Preservada
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Segurança Jurídica e Técnica para Terceirização B2B
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Estruturamos cada contrato para eliminar riscos de exposição, garantir o cumprimento de prazos e preservar integralmente a relação comercial com o seu cliente final.
              </p>
            </div>

            {guarantees.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
                Nenhuma garantia publicada com verificação contratual ativa no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {guarantees.map((item, idx) => {
                  const Icon = ICON_MAP[item.iconKey] || ShieldCheck;
                  const orderLabel = String(item.displayOrder || idx + 1).padStart(2, '0') + '.';
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl p-6 flex items-start gap-4"
                    >
                      <div className="p-2.5 rounded-lg bg-slate-100 text-slate-900 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-slate-900">
                          <span className="font-mono-tabular text-sky-700 mr-2">{orderLabel}</span>
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                        {item.legalBasis && (
                          <p className="mt-2 text-xs font-mono-tabular text-slate-500">
                            Respaldo: {item.legalBasis}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Depoimentos Validados (Carrossel) */}
        {showTestimonials && (
          <div
            id="depoimentos"
            className={showGuarantees ? 'border-t border-slate-200 pt-16' : ''}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="max-w-xl">
                <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
                  Prova Social Validada
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                  Avaliações de Escritórios e Construtoras Parceiras
                </h2>
              </div>

              {testimonials.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Depoimento anterior"
                    onClick={handlePrev}
                    className="p-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono-tabular text-slate-600 px-2">
                    {safeIndex + 1} / {testimonials.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Próximo depoimento"
                    onClick={handleNext}
                    className="p-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {loading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse space-y-4">
                <div className="h-4 w-1/3 bg-slate-200 rounded" />
                <div className="h-16 w-full bg-slate-100 rounded" />
              </div>
            ) : current ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 md:p-10">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-4">
                  <span className="font-medium text-sky-700">{current.projectContext}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-emerald-700 font-medium">
                    {current.slaOutcome}
                  </span>
                </div>

                <blockquote className="text-lg md:text-xl text-slate-900 font-medium leading-relaxed max-w-4xl">
                  “{current.quote}”
                </blockquote>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-display text-base font-bold text-slate-900">
                      {current.authorName}
                    </div>
                    <div className="text-sm text-slate-600">
                      {current.role} · {current.company}
                    </div>
                  </div>

                  {testimonials.length > 1 && (
                    <div className="flex items-center gap-2">
                      {testimonials.map((t, idx) => (
                        <button
                          key={t.id}
                          type="button"
                          aria-label={`Ver depoimento de ${t.authorName}`}
                          onClick={() => setActiveIndex(idx)}
                          className={`h-2 rounded-full transition-all ${
                            idx === safeIndex
                              ? 'w-6 bg-slate-900'
                              : 'w-2 bg-slate-300 hover:bg-slate-400'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
                Nenhum depoimento publicado no momento.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
