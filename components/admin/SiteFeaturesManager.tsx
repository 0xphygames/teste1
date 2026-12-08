'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, Pencil, Plus, Sliders, Trash2, X } from 'lucide-react';
import {
  BIM_PRESET_OPTIONS,
  BimPreset,
  FEATURE_CATEGORIES,
  FEATURE_PRIORITY_LABELS,
  FEATURE_STATUS_LABELS,
  FeatureCategory,
  FeaturePriority,
  FeatureStatus,
  PublicSiteSettings,
  SiteFeatureItem,
  TARGET_SECTIONS,
  TargetSection,
} from '@/lib/types';
import { deleteSiteFeatureAdmin, saveSiteFeatureAdmin, saveSiteSettingsAdmin } from '@/lib/firebase';

interface SiteFeaturesManagerProps {
  settings: PublicSiteSettings;
  features: SiteFeatureItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

const EMPTY_FEATURE: Omit<SiteFeatureItem, 'createdAt' | 'updatedAt'> = {
  id: '',
  title: '',
  slug: '',
  category: 'Vitrine Pública',
  status: 'planejado',
  priority: 'media',
  targetSection: 'portfolio',
  releaseTag: 'Fase 2',
  summary: '',
  acceptanceCriteria: '',
  visibleOnPublicSite: false,
  displayOrder: 5,
};

export function SiteFeaturesManager({
  settings,
  features,
  onRefresh,
  onFeedback,
}: SiteFeaturesManagerProps) {
  const [draftSettings, setDraftSettings] = useState<Omit<PublicSiteSettings, 'createdAt' | 'updatedAt'>>(
    settings
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'all' | FeatureStatus>('all');
  const [editingFeature, setEditingFeature] = useState<Omit<
    SiteFeatureItem,
    'createdAt' | 'updatedAt'
  > | null>(null);
  const [isNewFeature, setIsNewFeature] = useState(false);
  const [savingFeature, setSavingFeature] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    onFeedback('');
    try {
      await saveSiteSettingsAdmin(draftSettings);
      await onRefresh();
      onFeedback('Configurações e toggles de features aplicados ao site público.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao aplicar configurações do site.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFeature) return;
    setSavingFeature(true);
    onFeedback('');
    try {
      await saveSiteFeatureAdmin(editingFeature, isNewFeature);
      setEditingFeature(null);
      await onRefresh();
      onFeedback('Feature salva no planejamento do site público.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao salvar feature.');
    } finally {
      setSavingFeature(false);
    }
  };

  const handleDeleteFeature = async (id: string) => {
    onFeedback('');
    try {
      await deleteSiteFeatureAdmin(id);
      await onRefresh();
      onFeedback('Feature removida do planejamento.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao excluir feature.');
    }
  };

  const handleQuickStatusChange = async (feat: SiteFeatureItem, newStatus: FeatureStatus) => {
    onFeedback('');
    try {
      await saveSiteFeatureAdmin({ ...feat, status: newStatus }, false);
      await onRefresh();
      onFeedback(`Status de "${feat.title}" alterado para ${FEATURE_STATUS_LABELS[newStatus]}.`);
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao atualizar status.');
    }
  };

  const filteredFeatures =
    statusFilter === 'all' ? features : features.filter((f) => f.status === statusFilter);

  const toggleItems: {
    key: keyof Pick<
      PublicSiteSettings,
      | 'showPortfolio'
      | 'showBimViewer3d'
      | 'showGuarantees'
      | 'showTestimonials'
      | 'showQuoteWizard'
      | 'enableQuoteAttachments'
      | 'showPublicRoadmap'
    >;
    label: string;
    hint: string;
  }[] = [
    {
      key: 'showPortfolio',
      label: 'Portfólio BIM & Filtros',
      hint: 'Exibe a galeria multidisciplinar e fichas técnicas com clash.',
    },
    {
      key: 'showBimViewer3d',
      label: 'Visualizador 3D OpenBIM',
      hint: 'Renderiza o palco Three.js interativo com cortes por camada.',
    },
    {
      key: 'showGuarantees',
      label: 'Garantias White-Label & NDA',
      hint: 'Mostra os cards jurídicos autorizados na vitrine pública.',
    },
    {
      key: 'showTestimonials',
      label: 'Depoimentos de Parceiros',
      hint: 'Exibe o carrossel de avaliações e SLAs comprovados.',
    },
    {
      key: 'showQuoteWizard',
      label: 'Assistente de Orçamento (4 Etapas)',
      hint: 'Habilita captação de leads comerciais B2B na página inicial.',
    },
    {
      key: 'enableQuoteAttachments',
      label: 'Upload de Arquivos (até 50 MB)',
      hint: 'Permite anexar .PDF, .DWG, .RVT e .IFC na etapa 3 do orçamento.',
    },
    {
      key: 'showPublicRoadmap',
      label: 'Exibir Evoluções Planejadas no Site',
      hint: 'Mostra no site público as features marcadas como visíveis.',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Bloco 1: Controle Ao Vivo de Módulos e Copy do Site Público */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-700" />
              Aplicar e Controlar Recursos no Site Público
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ative ou oculte módulos da página inicial e ajuste os textos estratégicos gravados no Firestore.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            {savingSettings ? 'Aplicando...' : 'Aplicar no Site Público'}
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {toggleItems.map((item) => {
              const checked = Boolean(draftSettings[item.key]);
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-slate-50 border-slate-300'
                      : 'bg-white border-slate-200 opacity-80'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-slate-900"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900">{item.label}</div>
                    <div className="text-slate-500 mt-0.5 leading-relaxed">{item.hint}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">Linha de Posicionamento (Kicker)</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={draftSettings.heroKicker}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, heroKicker: e.target.value })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">Cena 3D Padrão ao Carregar</span>
              <select
                value={draftSettings.defaultBimPreset}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    defaultBimPreset: e.target.value as BimPreset,
                  })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
              >
                {BIM_PRESET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="font-semibold text-slate-700">Headline Principal (Hero)</span>
              <input
                type="text"
                required
                minLength={5}
                maxLength={180}
                value={draftSettings.heroTitle}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, heroTitle: e.target.value })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg"
              />
            </label>

            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="font-semibold text-slate-700">Subtítulo Executivo</span>
              <textarea
                rows={2}
                required
                minLength={10}
                maxLength={450}
                value={draftSettings.heroSubtitle}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, heroSubtitle: e.target.value })
                }
                className="p-3 border border-slate-300 rounded-lg"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">Botão Primário (CTA Orçamento)</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={draftSettings.primaryCtaLabel}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, primaryCtaLabel: e.target.value })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-semibold text-slate-700">Botão Secundário (CTA 3D)</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={draftSettings.secondaryCtaLabel}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, secondaryCtaLabel: e.target.value })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg"
              />
            </label>

            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="font-semibold text-slate-700">Aviso Legal (NDA / ART / CREA)</span>
              <input
                type="text"
                required
                minLength={5}
                maxLength={240}
                value={draftSettings.legalBannerText}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, legalBannerText: e.target.value })
                }
                className="h-10 px-3 border border-slate-300 rounded-lg"
              />
            </label>
          </div>
        </div>
      </form>

      {/* Bloco 2: Planejamento e Roadmap de Features do Site Público */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Planejamento de Features &amp; Entregas do Site Público
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Planeje novas funcionalidades, acompanhe status de homologação e defina o que aparece na vitrine.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'ativo', 'em_homologacao', 'planejado', 'pausado'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      statusFilter === st
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'all' ? 'Todas' : FEATURE_STATUS_LABELS[st]}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingFeature({ ...EMPTY_FEATURE, displayOrder: features.length + 1 });
                setIsNewFeature(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Planejar Feature
            </button>
          </div>
        </div>

        {filteredFeatures.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhuma feature cadastrada para este filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Ordem</th>
                  <th className="py-3 px-4 font-medium">Feature / Release</th>
                  <th className="py-3 px-4 font-medium">Área / Seção</th>
                  <th className="py-3 px-4 font-medium">Prioridade</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Vitrine</th>
                  <th className="py-3 px-4 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFeatures.map((feat) => (
                  <tr key={feat.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-tabular text-slate-600">
                      #{feat.displayOrder}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900">{feat.title}</div>
                      <div className="text-slate-500 mt-0.5 line-clamp-1">{feat.summary}</div>
                      <div className="font-mono-tabular text-[11px] text-sky-700 mt-0.5">
                        {feat.releaseTag}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <div>{feat.category}</div>
                      <div className="text-slate-500">Seção: #{feat.targetSection}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {FEATURE_PRIORITY_LABELS[feat.priority]}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Status de ${feat.title}`}
                        value={feat.status}
                        onChange={(e) =>
                          handleQuickStatusChange(feat, e.target.value as FeatureStatus)
                        }
                        className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-md font-medium"
                      >
                        {(Object.keys(FEATURE_STATUS_LABELS) as FeatureStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {FEATURE_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      {feat.visibleOnPublicSite ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <Eye className="w-3.5 h-3.5" /> Visível
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <EyeOff className="w-3.5 h-3.5" /> Interno
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Editar ${feat.title}`}
                          onClick={() => {
                            setEditingFeature({ ...feat });
                            setIsNewFeature(false);
                          }}
                          className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Excluir ${feat.title}`}
                          onClick={() => handleDeleteFeature(feat.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Planejar / Editar Feature */}
      {editingFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveFeature}
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isNewFeature ? 'Planejar Nova Feature' : `Editar: ${editingFeature.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingFeature(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-semibold text-slate-700">Título da Feature *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    value={editingFeature.title}
                    onChange={(e) =>
                      setEditingFeature({ ...editingFeature, title: e.target.value })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Categoria</span>
                  <select
                    value={editingFeature.category}
                    onChange={(e) =>
                      setEditingFeature({
                        ...editingFeature,
                        category: e.target.value as FeatureCategory,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {FEATURE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Seção Alvo no Site</span>
                  <select
                    value={editingFeature.targetSection}
                    onChange={(e) =>
                      setEditingFeature({
                        ...editingFeature,
                        targetSection: e.target.value as TargetSection,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {TARGET_SECTIONS.map((sec) => (
                      <option key={sec.value} value={sec.value}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Status</span>
                  <select
                    value={editingFeature.status}
                    onChange={(e) =>
                      setEditingFeature({
                        ...editingFeature,
                        status: e.target.value as FeatureStatus,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(FEATURE_STATUS_LABELS) as FeatureStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {FEATURE_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Prioridade</span>
                  <select
                    value={editingFeature.priority}
                    onChange={(e) =>
                      setEditingFeature({
                        ...editingFeature,
                        priority: e.target.value as FeaturePriority,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {(Object.keys(FEATURE_PRIORITY_LABELS) as FeaturePriority[]).map((p) => (
                      <option key={p} value={p}>
                        {FEATURE_PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Etiqueta de Release / Issue *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={editingFeature.releaseTag}
                    onChange={(e) =>
                      setEditingFeature({ ...editingFeature, releaseTag: e.target.value })
                    }
                    placeholder="Ex: Fase 2 · #458"
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Ordem de Exibição</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={editingFeature.displayOrder}
                    onChange={(e) =>
                      setEditingFeature({
                        ...editingFeature,
                        displayOrder: Number(e.target.value),
                      })
                    }
                    className="h-10 px-3 font-mono-tabular border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Escopo &amp; Objetivo *</span>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={400}
                  value={editingFeature.summary}
                  onChange={(e) =>
                    setEditingFeature({ ...editingFeature, summary: e.target.value })
                  }
                  className="p-3 border border-slate-300 rounded-lg"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Critérios de Aceitação Técnica *</span>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  maxLength={500}
                  value={editingFeature.acceptanceCriteria}
                  onChange={(e) =>
                    setEditingFeature({
                      ...editingFeature,
                      acceptanceCriteria: e.target.value,
                    })
                  }
                  className="p-3 border border-slate-300 rounded-lg"
                />
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editingFeature.visibleOnPublicSite}
                  onChange={(e) =>
                    setEditingFeature({
                      ...editingFeature,
                      visibleOnPublicSite: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-slate-900"
                />
                <span className="font-medium text-slate-800">
                  Exibir no bloco de evoluções do Site Público (quando habilitado nos toggles)
                </span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingFeature(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingFeature}
                className="px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                {savingFeature ? 'Salvando...' : 'Salvar Feature'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
