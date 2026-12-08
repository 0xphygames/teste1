'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Box, Building2, FileText } from 'lucide-react';
import {
  BimPreset,
  LodLevel,
  MACRO_CATEGORIES,
  MEP_DISCIPLINES,
  MacroCategory,
  STRUCTURAL_DISCIPLINES,
  TYPOLOGIES,
  TenantPortfolioProject,
  Typology,
} from './types';

interface PortfolioSectionProps {
  projects: TenantPortfolioProject[];
  loading?: boolean;
  onSelectCase: (project: TenantPortfolioProject) => void;
  onRequestSimilarQuote: (project: TenantPortfolioProject) => void;
  onOpenIn3D: (preset: BimPreset) => void;
}

type ScaleFilter = 'all' | 'small' | 'medium' | 'large';

export function PortfolioSection({
  projects,
  loading = false,
  onSelectCase,
  onRequestSimilarQuote,
  onOpenIn3D,
}: PortfolioSectionProps) {
  const [macroFilter, setMacroFilter] = useState<'all' | MacroCategory>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('all');
  const [typologyFilter, setTypologyFilter] = useState<'all' | Typology>('all');
  const [scaleFilter, setScaleFilter] = useState<ScaleFilter>('all');
  const [lodFilter, setLodFilter] = useState<'all' | LodLevel>('all');

  const availableDisciplines = useMemo(() => {
    if (macroFilter === 'Estruturas') return [...STRUCTURAL_DISCIPLINES];
    if (macroFilter === 'Instalações Prediais (MEP)') return [...MEP_DISCIPLINES];
    return [...STRUCTURAL_DISCIPLINES, ...MEP_DISCIPLINES];
  }, [macroFilter]);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const discs = Array.isArray(p.disciplines) ? p.disciplines : [];

      if (macroFilter !== 'all') {
        if (macroFilter === 'Estruturas') {
          const hasStruct = discs.some((d) =>
            (STRUCTURAL_DISCIPLINES as readonly string[]).includes(d)
          );
          if (p.macroCategory !== 'Estruturas' && !hasStruct) return false;
        } else if (macroFilter === 'Instalações Prediais (MEP)') {
          const hasMep = discs.some((d) =>
            (MEP_DISCIPLINES as readonly string[]).includes(d)
          );
          if (p.macroCategory !== 'Instalações Prediais (MEP)' && !hasMep) return false;
        } else if (p.macroCategory !== macroFilter) {
          return false;
        }
      }

      if (disciplineFilter !== 'all' && !discs.includes(disciplineFilter)) {
        return false;
      }

      if (typologyFilter !== 'all' && p.typology !== typologyFilter) {
        return false;
      }

      if (lodFilter !== 'all' && p.lod !== lodFilter) {
        return false;
      }

      if (scaleFilter !== 'all') {
        if (p.areaSqm === null || p.areaSqm <= 0) return false;
        if (scaleFilter === 'small' && p.areaSqm > 1500) return false;
        if (scaleFilter === 'medium' && (p.areaSqm <= 1500 || p.areaSqm > 5000)) return false;
        if (scaleFilter === 'large' && p.areaSqm <= 5000) return false;
      }

      return true;
    });
  }, [projects, macroFilter, disciplineFilter, typologyFilter, scaleFilter, lodFilter]);

  const resetFilters = () => {
    setMacroFilter('all');
    setDisciplineFilter('all');
    setTypologyFilter('all');
    setScaleFilter('all');
    setLodFilter('all');
  };

  return (
    <section id="portfolio" className="py-20 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
              Portfólio Técnico &amp; Casos de Engenharia
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Galeria Multidisciplinar de Entregas BIM
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Filtre por disciplina estrutural ou MEP, tipologia, porte em metros quadrados e nível de desenvolvimento (LOD 300/350).
            </p>
          </div>
          <div className="text-sm text-slate-600 font-mono">
            Exibindo <strong className="text-slate-900">{filteredProjects.length}</strong> de{' '}
            {projects.length} empreendimentos
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 mb-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMacroFilter('all');
                  setDisciplineFilter('all');
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  macroFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas as Áreas
              </button>
              {MACRO_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setMacroFilter(cat);
                    setDisciplineFilter('all');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    macroFilter === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap"
            >
              Limpar Filtros
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-200/80">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-600">Disciplina Específica</span>
              <select
                value={disciplineFilter}
                onChange={(e) => setDisciplineFilter(e.target.value)}
                className="h-10 px-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">Todas as Disciplinas</option>
                {availableDisciplines.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-600">Tipologia</span>
              <select
                value={typologyFilter}
                onChange={(e) => setTypologyFilter(e.target.value as 'all' | Typology)}
                className="h-10 px-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">Todas as Tipologias</option>
                {TYPOLOGIES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-600">Porte do Projeto (m²)</span>
              <select
                value={scaleFilter}
                onChange={(e) => setScaleFilter(e.target.value as ScaleFilter)}
                className="h-10 px-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">Qualquer Escala</option>
                <option value="small">Até 1.500 m²</option>
                <option value="medium">1.500 – 5.000 m²</option>
                <option value="large">Acima de 5.000 m²</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-600">Nível de Detalhamento (LOD)</span>
              <select
                value={lodFilter}
                onChange={(e) => setLodFilter(e.target.value as 'all' | LodLevel)}
                className="h-10 px-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">Todos (LOD 300 e 350)</option>
                <option value="LOD 300">LOD 300 — Executivo</option>
                <option value="LOD 350">LOD 350 — Compatibilizado</option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900">
              Nenhum projeto corresponde aos filtros selecionados
            </h3>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Mostrar Todos os Projetos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {project.imageUrl ? (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center">
                      <Building2 className="w-8 h-8 mb-2 text-slate-400" />
                      <span className="text-xs font-medium">{project.title}</span>
                    </div>
                  )}
                  {(project.areaSqm !== null || project.lod) && (
                    <>
                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent pointer-events-none" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white font-mono">
                        <span>
                          {project.areaSqm !== null ? `${project.areaSqm.toLocaleString('pt-BR')} m²` : ''}
                        </span>
                        <span>{project.lod ?? ''}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  {(project.typology || project.legacyCategory || project.macroCategory) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {(project.typology || project.legacyCategory) && (
                        <span>{project.typology ?? project.legacyCategory}</span>
                      )}
                      {(project.typology || project.legacyCategory) && project.macroCategory && (
                        <span aria-hidden="true">·</span>
                      )}
                      {project.macroCategory && (
                        <span className="text-sky-700 font-medium">{project.macroCategory}</span>
                      )}
                    </div>
                  )}

                  <h3 className="text-lg font-bold text-slate-900 mt-2 leading-snug">
                    {project.title}
                  </h3>

                  {project.summary && (
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {project.summary}
                    </p>
                  )}

                  {(project.disciplines.length > 0 || project.deliverables.length > 0) && (
                    <dl className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                      {project.disciplines.length > 0 && (
                        <div>
                          <dt className="text-slate-500">Disciplinas</dt>
                          <dd className="font-medium text-slate-800 mt-0.5 line-clamp-2">
                            {project.disciplines.join(' · ')}
                          </dd>
                        </div>
                      )}
                      {project.deliverables.length > 0 && (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <dt className="text-slate-500">Entregáveis</dt>
                          <dd className="font-mono text-slate-800 truncate">
                            {project.deliverables
                              .map((d) => d.split(' ')[0])
                              .slice(0, 4)
                              .join(' · ')}
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}

                  <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectCase(project)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-sky-700 transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Ficha Técnica
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenIn3D(project.bimPreset)}
                        title="Abrir modelo 3D"
                        className="p-2 text-slate-600 hover:text-sky-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        <Box className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestSimilarQuote(project)}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        Orçar Similar
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
