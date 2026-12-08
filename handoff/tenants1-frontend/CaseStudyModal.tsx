'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Box,
  Building2,
  Check,
  FileSpreadsheet,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BimPreset, TenantPortfolioProject } from './types';

interface CaseStudyModalProps {
  project: TenantPortfolioProject | null;
  onClose: () => void;
  onRequestSimilarQuote: (project: TenantPortfolioProject) => void;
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

  const activeClashImage =
    clashView === 'antes' ? project.clashBeforeImageUrl : project.clashAfterImageUrl;

  const hasClashSection =
    project.clashesResolved > 0 ||
    Boolean(project.clashBefore) ||
    Boolean(project.clashAfter) ||
    Boolean(project.clashBeforeImageUrl) ||
    Boolean(project.clashAfterImageUrl);

  const metaParts: React.ReactNode[] = [];
  if (project.typology || project.legacyCategory) {
    metaParts.push(<span key="typ">{project.typology ?? project.legacyCategory}</span>);
  }
  if (project.areaSqm !== null) {
    metaParts.push(
      <span key="area" className="font-mono font-semibold text-slate-900">
        {project.areaSqm.toLocaleString('pt-BR')} m²
      </span>
    );
  }
  if (project.lod) {
    metaParts.push(
      <span key="lod" className="font-mono text-sky-700 font-semibold">
        {project.lod}
      </span>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="t1-case-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 bg-slate-50">
          <div>
            {metaParts.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {metaParts.map((node, index) => (
                  <React.Fragment key={index}>
                    {index > 0 && <span aria-hidden="true">·</span>}
                    {node}
                  </React.Fragment>
                ))}
              </div>
            )}
            <h3
              id="t1-case-modal-title"
              className="text-2xl font-bold text-slate-900 mt-1"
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

        <div className="p-6 overflow-y-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              {project.imageUrl ? (
                <img
                  src={project.imageUrl}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                  <Building2 className="w-8 h-8 mb-2" />
                  <span className="text-xs font-medium text-slate-500">{project.title}</span>
                </div>
              )}
            </div>

            <div className="md:col-span-7 space-y-4">
              {project.summary && (
                <p className="text-sm text-slate-700 leading-relaxed">{project.summary}</p>
              )}

              {(project.disciplines.length > 0 || project.softwares.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 text-xs">
                  {project.disciplines.length > 0 && (
                    <div>
                      <span className="text-slate-500 block">Disciplinas Atendidas</span>
                      <span className="font-medium text-slate-900 mt-1 block leading-relaxed">
                        {project.disciplines.join(' · ')}
                      </span>
                    </div>
                  )}
                  {project.softwares.length > 0 && (
                    <div>
                      <span className="text-slate-500 block">Softwares Utilizados</span>
                      <span className="font-medium text-slate-900 mt-1 block leading-relaxed">
                        {project.softwares.join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {project.standardsApplied.length > 0 && (
                <div className="pt-3 border-t border-slate-200 text-xs flex items-center gap-2 text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>
                    Conformidade Normativa:{' '}
                    <strong className="text-slate-900">
                      {project.standardsApplied.join(' · ')}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          {project.deliverables.length > 0 && (
            <div className="border-t border-slate-200 pt-6">
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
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
          )}

          {hasClashSection && (
            <div className="border-t border-slate-200 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h4 className="text-base font-semibold text-slate-900">
                  Comparativo Ilustrativo de Compatibilização
                </h4>
                <p className="text-xs text-slate-600 mt-0.5 font-mono">
                  {project.clashesResolved} interferências documentadas no projeto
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
                  Antes (Conflito)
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
                  Depois (Coordenado)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center border border-slate-200 rounded-xl p-4 bg-slate-50">
              <div className="md:col-span-6 bg-white border border-slate-200 rounded-lg p-3 overflow-hidden">
                {activeClashImage ? (
                  <img
                    src={activeClashImage}
                    alt={clashView === 'antes' ? 'Evidência antes da coordenação' : 'Evidência após coordenação'}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover rounded"
                  />
                ) : (
                  <svg
                    viewBox="0 0 420 180"
                    className="w-full h-auto"
                    role="img"
                    aria-label="Esquema ilustrativo de compatibilização"
                  >
                    <rect x="20" y="20" width="380" height="18" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
                    <rect x="170" y="38" width="80" height="58" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
                    <text x="210" y="70" textAnchor="middle" fontSize="11" fill="#0F172A" fontFamily="monospace">
                      Viga V-104
                    </text>
                    <rect x="20" y="120" width="380" height="22" fill="#CCFBF1" stroke="#0D9488" strokeWidth="1.5" />
                    <text x="58" y="135" fontSize="10" fill="#115E59" fontFamily="monospace">
                      Duto HVAC
                    </text>
                    {clashView === 'antes' ? (
                      <>
                        <line x1="20" y1="68" x2="400" y2="68" stroke="#DC2626" strokeWidth="9" />
                        <circle cx="210" cy="68" r="22" fill="rgba(220,38,38,0.16)" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
                        <text x="210" y="108" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#B91C1C" fontFamily="monospace">
                          Exemplo de interferência antes da coordenação
                        </text>
                      </>
                    ) : (
                      <>
                        <path
                          d="M 20 68 L 135 68 L 155 104 L 265 104 L 285 68 L 400 68"
                          fill="none"
                          stroke="#0284C7"
                          strokeWidth="8"
                          strokeLinejoin="round"
                        />
                        <circle cx="210" cy="104" r="14" fill="rgba(2,132,199,0.12)" stroke="#059669" strokeWidth="1.5" />
                        <text x="210" y="164" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#047857" fontFamily="monospace">
                          Exemplo de desvio compatibilizado
                        </text>
                      </>
                    )}
                  </svg>
                )}
              </div>

              <div className="md:col-span-6 space-y-2">
                <div className="text-xs font-semibold text-slate-900">
                  {clashView === 'antes'
                    ? 'Cenário Inicial Documentado'
                    : 'Solução Aplicada em Projeto'}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {clashView === 'antes' ? project.clashBefore : project.clashAfter}
                </p>
                <p className="pt-2 text-[11px] text-slate-500 border-t border-slate-200">
                  Comparativo ilustrativo de interferências. Não representa análise automatizada de clash detection.
                </p>
              </div>
            </div>
          </div>
          )}
        </div>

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
