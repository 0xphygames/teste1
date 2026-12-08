'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Box,
  Check,
  FileSpreadsheet,
  Lock,
  X,
} from 'lucide-react';
import { BimPreset, ProjectCase } from '@/lib/types';

interface CaseStudyModalProps {
  project: ProjectCase | null;
  onClose: () => void;
  onRequestSimilarQuote: (project: ProjectCase) => void;
  onOpenIn3D: (preset: BimPreset) => void;
}

export function CaseStudyModal({
  project,
  onClose,
  onRequestSimilarQuote,
  onOpenIn3D,
}: CaseStudyModalProps) {
  const [clashView, setClashView] = useState<'antes' | 'depois'>('antes');

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 bg-slate-50">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>{project.typology}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {project.areaSqm.toLocaleString('pt-BR')} m²
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-sky-700 font-semibold">{project.lod}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Lock className="w-3 h-3" /> {project.privacyStatus}
              </span>
            </div>
            <h3
              id="case-modal-title"
              className="font-display text-2xl font-bold text-slate-900 mt-1"
            >
              {project.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Fechar ficha técnica"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={project.imageUrl}
                alt={project.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">{project.summary}</p>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Disciplinas Atendidas</span>
                  <span className="font-medium text-slate-900 mt-1 block leading-relaxed">
                    {project.disciplines.join(' · ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Softwares Utilizados</span>
                  <span className="font-medium text-slate-900 mt-1 block leading-relaxed">
                    {project.softwares.join(' · ')}
                  </span>
                </div>
              </div>
              {project.standardsApplied && project.standardsApplied.length > 0 && (
                <div className="pt-3 border-t border-slate-200 text-xs">
                  <span className="text-slate-500 block">Normas Técnicas Aplicadas</span>
                  <span className="font-mono-tabular font-medium text-emerald-700 mt-1 block">
                    {project.standardsApplied.join(' · ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Matriz de Entregáveis */}
          <div className="border-t border-slate-200 pt-6">
            <h4 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-sky-700" />
              Matriz de Entregáveis &amp; Formatos Fornecidos
            </h4>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {project.deliverables.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Demonstração de Compatibilização (Antes vs. Depois) */}
          <div className="border-t border-slate-200 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="font-display text-base font-semibold text-slate-900">
                  Relatório de Compatibilização (Clash Detection)
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 font-mono-tabular">
                  {project.clashesResolved} interferências eliminadas antes da execução em obra
                </p>
              </div>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setClashView('antes')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    clashView === 'antes'
                      ? 'bg-white text-amber-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Antes (Conflito 2D)
                </button>
                <button
                  type="button"
                  onClick={() => setClashView('depois')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    clashView === 'depois'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Depois (OpenBIM Resolvido)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center border border-slate-200 rounded-xl p-4 bg-slate-50">
              {/* Schematic SVG Blueprint Comparison */}
              <div className="md:col-span-6 bg-white border border-slate-200 rounded-lg p-3">
                <svg
                  viewBox="0 0 420 180"
                  className="w-full h-auto"
                  role="img"
                  aria-label={
                    clashView === 'antes'
                      ? 'Esquema de interferência entre viga e tubulação antes da compatibilização'
                      : 'Esquema de desvio e passagem compatibilizada em BIM após revisão'
                  }
                >
                  {/* Structural Slab & Beam */}
                  <rect x="20" y="20" width="380" height="18" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
                  <rect x="170" y="38" width="80" height="58" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
                  <text x="210" y="70" textAnchor="middle" fontSize="11" fill="#0F172A" fontFamily="monospace">
                    Viga V-104
                  </text>

                  {/* HVAC Duct */}
                  <rect x="20" y="120" width="380" height="22" fill="#CCFBF1" stroke="#0D9488" strokeWidth="1.5" />
                  <text x="58" y="135" fontSize="10" fill="#115E59" fontFamily="monospace">
                    Duto HVAC
                  </text>

                  {clashView === 'antes' ? (
                    <>
                      {/* Clashing Pipe passing straight through beam */}
                      <line x1="20" y1="68" x2="400" y2="68" stroke="#DC2626" strokeWidth="9" />
                      <circle cx="210" cy="68" r="22" fill="rgba(220,38,38,0.16)" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                      <text x="210" y="108" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#B91C1C" fontFamily="monospace">
                        CLASH: Colisão Direta na Viga (Armadura)
                      </text>
                    </>
                  ) : (
                    <>
                      {/* Coordinated Pipe with pre-calculated sleeve/offset */}
                      <path
                        d="M 20 68 L 135 68 L 155 104 L 265 104 L 285 68 L 400 68"
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="8"
                        strokeLinejoin="round"
                      />
                      <circle cx="210" cy="104" r="14" fill="rgba(2,132,199,0.12)" stroke="#059669" strokeWidth="1.5" />
                      <text x="210" y="164" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#047857" fontFamily="monospace">
                        RESOLVIDO: Desvio com Folga &amp; Suportação Validada
                      </text>
                    </>
                  )}
                </svg>
              </div>

              <div className="md:col-span-6 space-y-2">
                <div className="text-xs font-semibold text-slate-900">
                  {clashView === 'antes'
                    ? 'Diagnóstico Inicial (Projetos Isolados)'
                    : 'Solução Executiva Aplicada (Modelo Federado)'}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {clashView === 'antes' ? project.clashBefore : project.clashAfter}
                </p>
                <div className="pt-2 text-xs text-slate-500">
                  Verificado com regra de folga mínima e compatibilizado entre {project.softwares.join(', ')}.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onOpenIn3D(project.bimPreset);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Box className="w-4 h-4 text-sky-700" />
            Inspecionar no Visualizador 3D
          </button>

          <button
            type="button"
            onClick={() => {
              onRequestSimilarQuote(project);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
          >
            Solicitar Orçamento para Projeto Similar
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
