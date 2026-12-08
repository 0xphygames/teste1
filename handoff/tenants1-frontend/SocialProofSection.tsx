'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ShieldCheck, Star } from 'lucide-react';
import { TenantGuarantee, TenantTestimonial } from './types';

interface SocialProofSectionProps {
  /**
   * Somente garantias devidamente autorizadas e comprovadas no CMS do Core devem ser passadas aqui.
   * Se o array vier vazio, o bloco institucional não é exibido.
   */
  guarantees: TenantGuarantee[];
  testimonials: TenantTestimonial[];
  loading?: boolean;
}

export function SocialProofSection({
  guarantees,
  testimonials,
  loading = false,
}: SocialProofSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (!loading && guarantees.length === 0 && testimonials.length === 0) {
    return null;
  }

  const safeIndex = testimonials.length > 0 ? activeIndex % testimonials.length : 0;
  const current = testimonials[safeIndex];

  return (
    <section id="garantias" className="py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-6 space-y-20">
        {guarantees.length > 0 && (
          <div>
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
                Blindagem Contratual &amp; Autoria Preservada
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                Garantias Autorizadas para Terceirização B2B
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {guarantees.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex items-start gap-4"
                >
                  <div className="p-2.5 rounded-lg bg-slate-100 text-slate-900 shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      <span className="font-mono text-sky-700 mr-2">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                    {item.legalBasis && (
                      <p className="mt-2 text-xs text-slate-500">{item.legalBasis}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(loading || testimonials.length > 0) && (
          <div id="depoimentos" className="border-t border-slate-200 pt-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="max-w-xl">
                <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
                  Prova Social Validada
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                  Avaliações de Escritórios e Construtoras Parceiras
                </h2>
              </div>

              {testimonials.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Depoimento anterior"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)
                    }
                    className="p-2.5 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono text-slate-600 px-2">
                    {safeIndex + 1} / {testimonials.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Próximo depoimento"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % testimonials.length)}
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
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-sky-700">{current.projectContext}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-emerald-700 font-medium">
                      {current.slaOutcome}
                    </span>
                  </div>

                  {typeof current.rating === 'number' && current.rating > 0 && (
                    <div className="inline-flex items-center gap-1 text-xs font-mono text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{current.rating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                <blockquote className="text-lg md:text-xl text-slate-900 font-medium leading-relaxed max-w-4xl">
                  “{current.quote}”
                </blockquote>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {current.avatarOrLogoUrl && (
                      <img
                        src={current.avatarOrLogoUrl}
                        alt={current.authorName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                    )}
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        {current.authorName}
                      </div>
                      <div className="text-sm text-slate-600">
                        {current.role} · {current.company}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
