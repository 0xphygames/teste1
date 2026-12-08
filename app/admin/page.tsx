'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  Database,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquareQuote,
  Pencil,
  Plus,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { useFirebaseAuth } from '@/components/FirebaseProvider';
import { SiteFeaturesManager } from '@/components/admin/SiteFeaturesManager';
import { GuaranteesManager } from '@/components/admin/GuaranteesManager';
import {
  ADMIN_EMAIL,
  ALL_DISCIPLINES,
  ATTACHMENT_STATE_LABELS,
  AttachmentSecurityState,
  BIM_PRESET_OPTIONS,
  BimPreset,
  COVER_IMAGES,
  DELIVERABLE_FORMATS,
  FEATURE_STATUS_LABELS,
  GuaranteeItem,
  LOD_LEVELS,
  LodLevel,
  MACRO_CATEGORIES,
  MacroCategory,
  PrivacyStatus,
  ProjectCase,
  PublicSiteSettings,
  QUOTE_STATUS_LABELS,
  QuoteRequestItem,
  QuoteStatus,
  SOFTWARES_LIST,
  STANDARDS_LIST,
  SiteFeatureItem,
  TYPOLOGIES,
  Typology,
  TestimonialItem,
} from '@/lib/types';
import {
  DEFAULT_GUARANTEES,
  DEFAULT_PROJECTS,
  DEFAULT_SITE_FEATURES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from '@/lib/seed-data';
import {
  deleteProjectAdmin,
  deleteQuoteRequestAdmin,
  deleteTestimonialAdmin,
  fetchAllGuaranteesAdmin,
  fetchAllProjectsAdmin,
  fetchAllQuoteRequestsAdmin,
  fetchAllSiteFeaturesAdmin,
  fetchAllTestimonialsAdmin,
  fetchPublicSiteSettings,
  saveGuaranteeAdmin,
  saveProjectAdmin,
  saveSiteFeatureAdmin,
  saveSiteSettingsAdmin,
  saveTestimonialAdmin,
  updateQuoteStatusAdmin,
} from '@/lib/firebase';

type AdminTab =
  | 'visao-geral'
  | 'site-features'
  | 'portfolio'
  | 'orcamentos'
  | 'garantias'
  | 'depoimentos';

const EMPTY_PROJECT: Omit<ProjectCase, 'createdAt' | 'updatedAt'> = {
  id: '',
  title: '',
  slug: '',
  typology: 'Comercial',
  areaSqm: 2500,
  lod: 'LOD 350',
  macroCategory: 'Compatibilização BIM',
  disciplines: ['Concreto Armado', 'Água Fria/Quente', 'Esgoto', 'Elétrica'],
  softwares: ['Autodesk Revit', 'TQS', 'AltoQi Builder'],
  deliverables: ['.RVT (Revit Nativo)', '.IFC (OpenBIM)', '.DWG (AutoCAD)', 'Pranchas .PDF'],
  standardsApplied: ['ABNT NBR ISO 19650', 'ABNT NBR 16636'],
  summary: '',
  clashesResolved: 45,
  clashBefore: '',
  clashAfter: '',
  bimPreset: 'empresarial',
  privacyStatus: 'Anonimizado',
  imageUrl: COVER_IMAGES[0].url,
  displayOrder: 10,
  featured: false,
  published: true,
};

const EMPTY_TESTIMONIAL: Omit<TestimonialItem, 'createdAt' | 'updatedAt'> = {
  id: '',
  authorName: '',
  role: '',
  company: '',
  projectContext: '',
  quote: '',
  slaOutcome: '',
  published: true,
};

function countBusinessDaysElapsed(createdAtIso: string | undefined, referenceNowMs: number): number {
  if (!createdAtIso) return 0;
  const start = new Date(createdAtIso);
  if (Number.isNaN(start.getTime())) return 0;
  const end = new Date(referenceNowMs);
  if (end <= start) return 0;

  let businessDays = 0;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  while (cursor < endDay) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      businessDays += 1;
    }
    if (businessDays > 30) break;
  }
  return businessDays;
}

export default function AdminDashboardPage() {
  const { user, isAdmin, authLoading, signInWithGoogle, signOutUser } = useFirebaseAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('visao-geral');
  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hasRemoteSiteSettings, setHasRemoteSiteSettings] = useState<boolean>(false);
  const [siteFeatures, setSiteFeatures] = useState<SiteFeatureItem[]>([]);
  const [guarantees, setGuarantees] = useState<GuaranteeItem[]>([]);
  const [projects, setProjects] = useState<ProjectCase[]>([]);
  const [quotes, setQuotes] = useState<QuoteRequestItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');
  const [referenceNowMs] = useState<number>(() => Date.now());

  // Project Editor State
  const [editingProject, setEditingProject] = useState<Omit<
    ProjectCase,
    'createdAt' | 'updatedAt'
  > | null>(null);
  const [isNewProject, setIsNewProject] = useState<boolean>(false);
  const [savingProject, setSavingProject] = useState<boolean>(false);

  // Testimonial Editor State
  const [editingTestimonial, setEditingTestimonial] = useState<Omit<
    TestimonialItem,
    'createdAt' | 'updatedAt'
  > | null>(null);
  const [isNewTestimonial, setIsNewTestimonial] = useState<boolean>(false);
  const [savingTestimonial, setSavingTestimonial] = useState<boolean>(false);

  // Selected Quote Lead Inspector
  const [selectedQuote, setSelectedQuote] = useState<QuoteRequestItem | null>(null);
  const [quoteStatusDraft, setQuoteStatusDraft] = useState<QuoteStatus>('novo');
  const [quoteNotesDraft, setQuoteNotesDraft] = useState<string>('');
  const [attachmentStateDraft, setAttachmentStateDraft] =
    useState<AttachmentSecurityState>('SEM_ANEXO');
  const [attachmentReasonDraft, setAttachmentReasonDraft] = useState<string>('');
  const [savingQuote, setSavingQuote] = useState<boolean>(false);

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [settingsData, featData, guaranteeData, projData, quoteData, testData] =
        await Promise.all([
          fetchPublicSiteSettings(),
          fetchAllSiteFeaturesAdmin(),
          fetchAllGuaranteesAdmin(),
          fetchAllProjectsAdmin(),
          fetchAllQuoteRequestsAdmin(),
          fetchAllTestimonialsAdmin(),
        ]);
      if (settingsData) {
        setSiteSettings(settingsData);
        setHasRemoteSiteSettings(true);
      } else {
        setSiteSettings(DEFAULT_SITE_SETTINGS);
        setHasRemoteSiteSettings(false);
      }
      setSiteFeatures(featData);
      setGuarantees(guaranteeData);
      setProjects(projData);
      setQuotes(quoteData);
      setTestimonials(testData);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (isAdmin) {
      Promise.all([
        fetchPublicSiteSettings(),
        fetchAllSiteFeaturesAdmin(),
        fetchAllGuaranteesAdmin(),
        fetchAllProjectsAdmin(),
        fetchAllQuoteRequestsAdmin(),
        fetchAllTestimonialsAdmin(),
      ])
        .then(([settingsData, featData, guaranteeData, projData, quoteData, testData]) => {
          if (!active) return;
          if (settingsData) {
            setSiteSettings(settingsData);
            setHasRemoteSiteSettings(true);
          } else {
            setSiteSettings(DEFAULT_SITE_SETTINGS);
            setHasRemoteSiteSettings(false);
          }
          setSiteFeatures(featData);
          setGuarantees(guaranteeData);
          setProjects(projData);
          setQuotes(quoteData);
          setTestimonials(testData);
        })
        .catch((err) => {
          if (!active) return;
          setFeedback(
            err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.'
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (!authLoading) {
      queueMicrotask(() => {
        if (active) setLoading(false);
      });
    }
    return () => {
      active = false;
    };
  }, [isAdmin, authLoading]);

  const handleSeedInitialCatalog = async () => {
    setSeeding(true);
    setFeedback('');
    try {
      if (!hasRemoteSiteSettings) {
        await saveSiteSettingsAdmin(DEFAULT_SITE_SETTINGS);
      }
      for (const feat of DEFAULT_SITE_FEATURES) {
        if (!siteFeatures.some((f) => f.id === feat.id)) {
          await saveSiteFeatureAdmin(feat, true);
        }
      }
      for (const g of DEFAULT_GUARANTEES) {
        if (!guarantees.some((item) => item.id === g.id)) {
          await saveGuaranteeAdmin(g, true);
        }
      }
      for (const proj of DEFAULT_PROJECTS) {
        if (!projects.some((p) => p.id === proj.id)) {
          await saveProjectAdmin(proj, true);
        }
      }
      for (const test of DEFAULT_TESTIMONIALS) {
        if (!testimonials.some((t) => t.id === test.id)) {
          await saveTestimonialAdmin(test, true);
        }
      }
      await loadAllAdminData();
      setFeedback(
        'Configurações do site, features, garantias, cases e depoimentos sincronizados com o Firestore.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao importar catálogo.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    setSavingProject(true);
    setFeedback('');
    try {
      await saveProjectAdmin(editingProject, isNewProject);
      setEditingProject(null);
      await loadAllAdminData();
      setFeedback('Projeto salvo no portfólio com sucesso.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar projeto.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleToggleProjectPublish = async (p: ProjectCase) => {
    setFeedback('');
    try {
      await saveProjectAdmin({ ...p, published: !p.published }, false);
      await loadAllAdminData();
      setFeedback(
        `Projeto "${p.title}" ${!p.published ? 'publicado no site' : 'movido para rascunho'}.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao alterar visibilidade.');
    }
  };

  const handleDeleteProject = async (id: string) => {
    setFeedback('');
    try {
      await deleteProjectAdmin(id);
      await loadAllAdminData();
      setFeedback('Projeto removido do portfólio.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao excluir projeto.');
    }
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    setSavingTestimonial(true);
    setFeedback('');
    try {
      await saveTestimonialAdmin(editingTestimonial, isNewTestimonial);
      setEditingTestimonial(null);
      await loadAllAdminData();
      setFeedback('Depoimento salvo com sucesso.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao salvar depoimento.');
    } finally {
      setSavingTestimonial(false);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    setFeedback('');
    try {
      await deleteTestimonialAdmin(id);
      await loadAllAdminData();
      setFeedback('Depoimento removido.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao excluir depoimento.');
    }
  };

  const openQuoteDetail = (q: QuoteRequestItem) => {
    setSelectedQuote(q);
    setQuoteStatusDraft(q.status);
    setQuoteNotesDraft(q.adminNotes);
    setAttachmentStateDraft(
      q.attachmentSecurityState || (q.attachmentName ? 'PENDING_SCAN' : 'SEM_ANEXO')
    );
    setAttachmentReasonDraft(q.attachmentReviewReason || '');
  };

  const handleSaveQuoteUpdate = async () => {
    if (!selectedQuote) return;
    if (
      selectedQuote.attachmentName &&
      attachmentStateDraft !== selectedQuote.attachmentSecurityState &&
      attachmentReasonDraft.trim().length < 3
    ) {
      setFeedback('Informe a justificativa técnica para alterar o estado de segurança do anexo.');
      return;
    }

    setSavingQuote(true);
    setFeedback('');
    try {
      await updateQuoteStatusAdmin(
        selectedQuote.id,
        quoteStatusDraft,
        quoteNotesDraft,
        selectedQuote.attachmentName ? attachmentStateDraft : 'SEM_ANEXO',
        attachmentReasonDraft
      );
      setSelectedQuote(null);
      await loadAllAdminData();
      setFeedback(`Lead ${selectedQuote.protocol} atualizado com sucesso.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao atualizar orçamento.');
    } finally {
      setSavingQuote(false);
    }
  };

  const handleDeleteQuote = async (id: string) => {
    setFeedback('');
    try {
      await deleteQuoteRequestAdmin(id);
      if (selectedQuote?.id === id) setSelectedQuote(null);
      await loadAllAdminData();
      setFeedback('Solicitação removida.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao excluir solicitação.');
    }
  };

  const toggleArrayField = (arr: string[], val: string, allowEmpty = false): string[] => {
    if (arr.includes(val)) {
      if (allowEmpty) return arr.filter((i) => i !== val);
      return arr.length > 1 ? arr.filter((i) => i !== val) : arr;
    }
    return [...arr, val];
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
        Verificando credenciais administrativas...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center justify-between mb-6">
            <span className="font-display text-lg font-bold text-slate-900">
              PDN Projetos
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Site
            </Link>
          </div>

          <div className="p-3 rounded-lg bg-slate-100 w-fit mb-4">
            <Lock className="w-5 h-5 text-slate-900" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Painel Administrativo
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Área restrita para gestão do site público, planejamento de features, portfólio BIM, garantias, depoimentos e leads B2B.
          </p>

          {user && !isAdmin && (
            <div className="mt-4 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              A conta conectada (<strong>{user.email}</strong>) não possui permissão de administrador. Acesse com a conta autorizada ({ADMIN_EMAIL}).
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Entrar com Google
            </button>
            {user && (
              <button
                type="button"
                onClick={signOutUser}
                className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Sair da Conta Atual
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const totalArea = projects.reduce((acc, p) => acc + p.areaSqm, 0);
  const newQuotesCount = quotes.filter((q) => q.status === 'novo').length;
  const overdueAttachmentCount = quotes.filter((q) => {
    const state = q.attachmentSecurityState || (q.attachmentName ? 'PENDING_SCAN' : 'SEM_ANEXO');
    const pendingReview = state === 'PENDING_SCAN' || state === 'QUARENTENA';
    return Boolean(q.attachmentName) && pendingReview && countBusinessDaysElapsed(q.createdAt, referenceNowMs) > 2;
  }).length;

  const needsInitialSync =
    !hasRemoteSiteSettings ||
    siteFeatures.length === 0 ||
    guarantees.length === 0 ||
    projects.length === 0 ||
    testimonials.length === 0;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Sidebar ($256px$) */}
      <aside className="w-64 shrink-0 bg-white border-r border-slate-200 hidden md:flex flex-col justify-between">
        <div>
          <div className="h-16 px-6 flex items-center border-b border-slate-200">
            <Link href="/" className="font-display text-lg font-bold text-slate-900">
              PDN Projetos
            </Link>
          </div>
          <nav className="p-4 space-y-1">
            {[
              { id: 'visao-geral', label: 'Visão Geral', icon: LayoutDashboard },
              { id: 'site-features', label: 'Site & Features', icon: Sliders },
              { id: 'portfolio', label: 'Portfólio BIM', icon: Building2 },
              { id: 'orcamentos', label: 'Orçamentos & Leads', icon: Inbox },
              { id: 'garantias', label: 'Garantias & NDA', icon: ShieldCheck },
              { id: 'depoimentos', label: 'Depoimentos', icon: MessageSquareQuote },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as AdminTab)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'orcamentos' && newQuotesCount > 0 && (
                    <span
                      className={`font-mono-tabular text-xs px-1.5 py-0.5 rounded shrink-0 ${
                        active ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-900'
                      }`}
                    >
                      {newQuotesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-slate-900 truncate">
              {user.displayName || 'Administrador'}
            </div>
            <div className="text-slate-500 truncate">{user.email}</div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 text-center py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap"
            >
              Site Público
            </Link>
            <button
              type="button"
              onClick={signOutUser}
              title="Sair"
              className="p-2 text-slate-600 hover:text-red-600 border border-slate-200 rounded-lg"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract (Breadcrumbs left, primary actions right) */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500">Painel Adm</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">
              {activeTab === 'visao-geral' && 'Visão Geral'}
              {activeTab === 'site-features' && 'Site Público & Planejamento de Features'}
              {activeTab === 'portfolio' && 'Portfólio BIM'}
              {activeTab === 'orcamentos' && 'Orçamentos & Leads B2B'}
              {activeTab === 'garantias' && 'Garantias & Compliance'}
              {activeTab === 'depoimentos' && 'Depoimentos de Parceiros'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Tab Selector */}
            <select
              aria-label="Navegar seção"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as AdminTab)}
              className="md:hidden h-9 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="visao-geral">Visão Geral</option>
              <option value="site-features">Site &amp; Features</option>
              <option value="portfolio">Portfólio BIM</option>
              <option value="orcamentos">Orçamentos ({quotes.length})</option>
              <option value="garantias">Garantias &amp; NDA</option>
              <option value="depoimentos">Depoimentos</option>
            </select>

            {activeTab === 'portfolio' && (
              <button
                type="button"
                onClick={() => {
                  setEditingProject({ ...EMPTY_PROJECT, displayOrder: projects.length + 1 });
                  setIsNewProject(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" /> Novo Case BIM
              </button>
            )}
            {activeTab === 'depoimentos' && (
              <button
                type="button"
                onClick={() => {
                  setEditingTestimonial({ ...EMPTY_TESTIMONIAL });
                  setIsNewTestimonial(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" /> Novo Depoimento
              </button>
            )}
          </div>
        </header>

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {feedback && (
            <div className="flex items-center justify-between gap-4 px-4 py-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback('')}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: VISÃO GERAL */}
          {activeTab === 'visao-geral' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Cases no Firestore</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {projects.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Área Total Cadastrada</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {totalArea.toLocaleString('pt-BR')} m²
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Orçamentos Recebidos</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {quotes.length} ({newQuotesCount} novos)
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Features Planejadas / Ativas</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {siteFeatures.length} ({siteFeatures.filter((f) => f.status === 'ativo').length} ativas)
                  </div>
                </div>
              </div>

              {overdueAttachmentCount > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-xs text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      Há <strong>{overdueAttachmentCount}</strong> anexo(s) comercial(is) aguardando revisão humana em{' '}
                      <strong>PENDING_SCAN / QUARENTENA</strong> há mais de 2 dias úteis.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orcamentos')}
                    className="text-xs font-semibold text-amber-900 underline whitespace-nowrap"
                  >
                    Revisar Agora
                  </button>
                </div>
              )}

              {needsInitialSync && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                      <Database className="w-4 h-4 text-sky-700" />
                      Sincronizar Configurações, Features &amp; Catálogo Inicial
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 max-w-xl">
                      Inicialize no Firestore os registros que ainda faltam (configurações ao vivo do site público, roadmap de features, garantias contratuais, cases e depoimentos).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedInitialCatalog}
                    className="px-4 py-2.5 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {seeding ? 'Sincronizando...' : 'Sincronizar Tudo no Firestore'}
                  </button>
                </div>
              )}

              {/* Estado Aplicado no Site Público */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Módulos Aplicados no Site Público
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Resumo dos toggles ativos na página inicial.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('site-features')}
                    className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap"
                  >
                    Gerenciar Site &amp; Features
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  {[
                    { label: 'Portfólio BIM', active: siteSettings.showPortfolio },
                    { label: 'Viewer 3D', active: siteSettings.showBimViewer3d },
                    { label: 'Garantias', active: siteSettings.showGuarantees },
                    { label: 'Depoimentos', active: siteSettings.showTestimonials },
                    { label: 'Orçamento', active: siteSettings.showQuoteWizard },
                    { label: 'Anexos 50MB', active: siteSettings.enableQuoteAttachments },
                  ].map((mod) => (
                    <div
                      key={mod.label}
                      className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200"
                    >
                      <div className="text-slate-600">{mod.label}</div>
                      <div
                        className={`mt-1 font-semibold ${
                          mod.active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {mod.active ? 'Ativo' : 'Oculto'}
                      </div>
                    </div>
                  ))}
                </div>

                {siteFeatures.length > 0 && (
                  <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Próxima entrega planejada:{' '}
                      <strong className="text-slate-900">
                        {(siteFeatures.find((f) => f.status !== 'ativo') || siteFeatures[0]).title}
                      </strong>
                    </span>
                    <span className="font-mono-tabular text-sky-700">
                      {
                        FEATURE_STATUS_LABELS[
                          (siteFeatures.find((f) => f.status !== 'ativo') || siteFeatures[0]).status
                        ]
                      }
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Últimos Orçamentos B2B Recebidos
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orcamentos')}
                    className="text-xs font-medium text-sky-700 hover:underline"
                  >
                    Ver todos
                  </button>
                </div>
                {loading ? (
                  <div className="p-6 text-xs text-slate-500">Carregando registros...</div>
                ) : quotes.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Nenhuma solicitação de orçamento recebida ainda.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Protocolo</th>
                          <th className="py-2.5 px-4 font-medium">Empresa / Contato</th>
                          <th className="py-2.5 px-4 font-medium">Escopo</th>
                          <th className="py-2.5 px-4 font-medium text-right">Área</th>
                          <th className="py-2.5 px-4 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {quotes.slice(0, 5).map((q) => (
                          <tr
                            key={q.id}
                            onClick={() => {
                              setActiveTab('orcamentos');
                              openQuoteDetail(q);
                            }}
                            className="hover:bg-slate-50 cursor-pointer"
                          >
                            <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">
                              {q.protocol}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-slate-900">{q.companyName}</div>
                              <div className="text-slate-500">{q.contactName}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-700">
                              {q.typology} · {q.lod}
                            </td>
                            <td className="py-3 px-4 text-right font-mono-tabular">
                              {q.areaSqm.toLocaleString('pt-BR')} m²
                            </td>
                            <td className="py-3 px-4 font-medium text-sky-700">
                              {QUOTE_STATUS_LABELS[q.status]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SITE PÚBLICO & FEATURES */}
          {activeTab === 'site-features' && (
            <SiteFeaturesManager
              key={siteSettings.updatedAt || 'default-settings'}
              settings={siteSettings}
              features={siteFeatures}
              onRefresh={loadAllAdminData}
              onFeedback={setFeedback}
            />
          )}

          {/* TAB 3: PORTFÓLIO BIM */}
          {activeTab === 'portfolio' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-6 text-xs text-slate-500">Carregando portfólio...</div>
              ) : projects.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    Nenhum projeto cadastrado no Firestore ainda.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleSeedInitialCatalog}
                      className="px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800"
                    >
                      Importar Catálogo Inicial
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProject({ ...EMPTY_PROJECT });
                        setIsNewProject(true);
                      }}
                      className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Criar do Zero
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-3 px-4 font-medium">Ordem</th>
                        <th className="py-3 px-4 font-medium">Projeto</th>
                        <th className="py-3 px-4 font-medium">Tipologia / LOD</th>
                        <th className="py-3 px-4 font-medium text-right">Área</th>
                        <th className="py-3 px-4 font-medium text-right">Clashes</th>
                        <th className="py-3 px-4 font-medium">Visibilidade</th>
                        <th className="py-3 px-4 font-medium text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {projects.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono-tabular text-slate-500">
                            #{p.displayOrder ?? 99}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{p.title}</div>
                            <div className="text-slate-500">
                              {p.macroCategory} · {p.privacyStatus}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {p.typology} · <span className="font-mono-tabular">{p.lod}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-medium">
                            {p.areaSqm.toLocaleString('pt-BR')} m²
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700 font-medium">
                            {p.clashesResolved}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleProjectPublish(p)}
                              className={`font-medium underline-offset-2 hover:underline ${
                                p.published ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {p.published ? 'Publicado' : 'Rascunho'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Editar ${p.title}`}
                                onClick={() => {
                                  setEditingProject({
                                    ...p,
                                    standardsApplied: p.standardsApplied || [],
                                    displayOrder: p.displayOrder ?? 10,
                                  });
                                  setIsNewProject(false);
                                }}
                                className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Excluir ${p.title}`}
                                onClick={() => handleDeleteProject(p.id)}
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
          )}

          {/* TAB 4: ORÇAMENTOS & LEADS */}
          {activeTab === 'orcamentos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                {loading ? (
                  <div className="p-6 text-xs text-slate-500">Carregando solicitações...</div>
                ) : quotes.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500">
                    Nenhuma solicitação enviada pelo formulário público até o momento.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="py-3 px-4 font-medium">Protocolo</th>
                          <th className="py-3 px-4 font-medium">Parceiro</th>
                          <th className="py-3 px-4 font-medium text-right">Área</th>
                          <th className="py-3 px-4 font-medium">Status / Anexo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {quotes.map((q) => {
                          const attState =
                            q.attachmentSecurityState ||
                            (q.attachmentName ? 'PENDING_SCAN' : 'SEM_ANEXO');
                          const overdue =
                            Boolean(q.attachmentName) &&
                            (attState === 'PENDING_SCAN' || attState === 'QUARENTENA') &&
                            countBusinessDaysElapsed(q.createdAt, referenceNowMs) > 2;
                          return (
                            <tr
                              key={q.id}
                              onClick={() => openQuoteDetail(q)}
                              className={`cursor-pointer ${
                                selectedQuote?.id === q.id ? 'bg-sky-50' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">
                                {q.protocol}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-medium text-slate-900">{q.companyName}</div>
                                <div className="text-slate-500">{q.contactEmail}</div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono-tabular">
                                {q.areaSqm.toLocaleString('pt-BR')} m²
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-medium text-slate-800">
                                  {QUOTE_STATUS_LABELS[q.status]}
                                </div>
                                {q.attachmentName && (
                                  <div
                                    className={`text-[11px] font-mono-tabular ${
                                      overdue ? 'text-amber-700 font-semibold' : 'text-slate-500'
                                    }`}
                                  >
                                    {attState}
                                    {overdue ? ' · >2d úteis' : ''}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                {selectedQuote ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <span className="font-mono-tabular text-xs font-semibold text-sky-700">
                          {selectedQuote.protocol}
                        </span>
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          {selectedQuote.companyName}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {selectedQuote.contactName} · {selectedQuote.contactEmail} ·{' '}
                          {selectedQuote.contactPhone}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuote(selectedQuote.id)}
                        title="Excluir solicitação"
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Tipologia / LOD</dt>
                        <dd className="font-medium text-slate-900">
                          {selectedQuote.typology} · {selectedQuote.lod}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Área Estimada</dt>
                        <dd className="font-mono-tabular font-medium text-slate-900">
                          {selectedQuote.areaSqm.toLocaleString('pt-BR')} m²
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">NDA Solicitado</dt>
                        <dd className="font-medium text-slate-900">
                          {selectedQuote.ndaRequested ? 'Sim (Prioritário)' : 'Não solicitado'}
                        </dd>
                      </div>
                      {selectedQuote.referenceProjectTitle && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-500">Case de Referência</dt>
                          <dd className="font-medium text-sky-700 text-right">
                            {selectedQuote.referenceProjectTitle}
                          </dd>
                        </div>
                      )}
                      {selectedQuote.attachmentName && (
                        <div className="pt-2 border-t border-slate-100 space-y-1">
                          <dt className="text-slate-500">Arquivo Anexado pelo Lead</dt>
                          <dd className="font-mono-tabular text-slate-900 flex items-center gap-1.5">
                            <FileSpreadsheet className="w-3.5 h-3.5 text-sky-700" />
                            {selectedQuote.attachmentName} ({selectedQuote.attachmentFormat})
                          </dd>
                          <dd className="text-[11px] font-mono-tabular text-slate-600">
                            Estado atual:{' '}
                            <strong>
                              {selectedQuote.attachmentSecurityState || 'PENDING_SCAN'}
                            </strong>
                          </dd>
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-100">
                        <dt className="text-slate-500">Disciplinas</dt>
                        <dd className="font-medium text-slate-800 mt-0.5">
                          {selectedQuote.disciplines.join(' · ')}
                        </dd>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <dt className="text-slate-500">Entregáveis</dt>
                        <dd className="font-medium text-slate-800 mt-0.5">
                          {selectedQuote.deliverables.join(' · ')}
                        </dd>
                      </div>
                      {selectedQuote.notes && (
                        <div className="pt-2 border-t border-slate-100">
                          <dt className="text-slate-500">Observações do Cliente</dt>
                          <dd className="text-slate-700 mt-0.5 leading-relaxed">
                            {selectedQuote.notes}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="pt-4 border-t border-slate-200 space-y-3">
                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-semibold text-slate-700">Status do Atendimento</span>
                        <select
                          value={quoteStatusDraft}
                          onChange={(e) => setQuoteStatusDraft(e.target.value as QuoteStatus)}
                          className="h-10 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                        >
                          {(Object.keys(QUOTE_STATUS_LABELS) as QuoteStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {QUOTE_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </label>

                      {selectedQuote.attachmentName && (
                        <div className="space-y-2.5 pt-2 border-t border-slate-100">
                          <label className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold text-slate-700">
                              Revisão de Segurança do Anexo
                            </span>
                            <select
                              value={attachmentStateDraft}
                              onChange={(e) =>
                                setAttachmentStateDraft(e.target.value as AttachmentSecurityState)
                              }
                              className="h-10 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                            >
                              {(['PENDING_SCAN', 'QUARENTENA', 'APROVADO', 'RECUSADO'] as const).map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {ATTACHMENT_STATE_LABELS[st]}
                                  </option>
                                )
                              )}
                            </select>
                          </label>

                          <label className="flex flex-col gap-1 text-xs">
                            <span className="font-semibold text-slate-700">
                              Justificativa da Decisão Técnica
                            </span>
                            <input
                              type="text"
                              maxLength={400}
                              value={attachmentReasonDraft}
                              onChange={(e) => setAttachmentReasonDraft(e.target.value)}
                              placeholder="Ex: Cabeçalho validado / arquivo conferido em ambiente isolado"
                              className="h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                            />
                          </label>
                        </div>
                      )}

                      <label className="flex flex-col gap-1 text-xs">
                        <span className="font-semibold text-slate-700">Notas Internas</span>
                        <textarea
                          rows={3}
                          value={quoteNotesDraft}
                          onChange={(e) => setQuoteNotesDraft(e.target.value)}
                          maxLength={1000}
                          className="p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                          placeholder="Valor estimado, prazo SLA combinado, envio de minuta NDA..."
                        />
                      </label>

                      <button
                        type="button"
                        disabled={savingQuote}
                        onClick={handleSaveQuoteUpdate}
                        className="w-full py-2.5 px-4 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
                      >
                        {savingQuote ? 'Salvando...' : 'Atualizar Status do Lead'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                    Selecione um protocolo na lista ao lado para inspecionar o escopo completo, revisar anexos e atualizar o atendimento.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: GARANTIAS & COMPLIANCE */}
          {activeTab === 'garantias' && (
            <GuaranteesManager
              guarantees={guarantees}
              onRefresh={loadAllAdminData}
              onFeedback={setFeedback}
            />
          )}

          {/* TAB 6: DEPOIMENTOS */}
          {activeTab === 'depoimentos' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {testimonials.length === 0 ? (
                <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    Nenhum depoimento cadastrado no Firestore.
                  </p>
                  <button
                    type="button"
                    onClick={handleSeedInitialCatalog}
                    className="px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800"
                  >
                    Importar Depoimentos Iniciais
                  </button>
                </div>
              ) : (
                testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-medium text-sky-700">{t.projectContext}</span>
                        <span>{t.published ? 'Publicado' : 'Oculto'}</span>
                      </div>
                      <p className="mt-2 text-sm text-slate-800 leading-relaxed">
                        “{t.quote}”
                      </p>
                      <div className="mt-3 text-xs font-medium text-emerald-700">
                        {t.slaOutcome}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-xs">
                        <div className="font-bold text-slate-900">{t.authorName}</div>
                        <div className="text-slate-500">
                          {t.role} · {t.company}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTestimonial({ ...t });
                            setIsNewTestimonial(false);
                          }}
                          className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTestimonial(t.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modal Editor: Project */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProject}
            className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isNewProject ? 'Novo Estudo de Caso BIM' : `Editar: ${editingProject.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Título do Projeto *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={editingProject.title}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, title: e.target.value })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Área Construída (m²) *</span>
                  <input
                    type="number"
                    required
                    min={1}
                    max={1000000}
                    value={editingProject.areaSqm}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        areaSqm: Number(e.target.value),
                      })
                    }
                    className="h-10 px-3 font-mono-tabular border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Tipologia</span>
                  <select
                    value={editingProject.typology}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        typology: e.target.value as Typology,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {TYPOLOGIES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Nível LOD</span>
                  <select
                    value={editingProject.lod}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        lod: e.target.value as LodLevel,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {LOD_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Categoria Principal</span>
                  <select
                    value={editingProject.macroCategory}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        macroCategory: e.target.value as MacroCategory,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    {MACRO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Modelo 3D Associado</span>
                  <select
                    value={editingProject.bimPreset}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        bimPreset: e.target.value as BimPreset,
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

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Privacidade / White-Label</span>
                  <select
                    value={editingProject.privacyStatus}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        privacyStatus: e.target.value as PrivacyStatus,
                      })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Anonimizado">Anonimizado</option>
                    <option value="Autorização Expressa">Autorização Expressa</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold text-slate-700">Clashes Resolvidos</span>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={editingProject.clashesResolved}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          clashesResolved: Number(e.target.value),
                        })
                      }
                      className="h-10 px-3 font-mono-tabular border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-semibold text-slate-700">Ordem Galeria</span>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={editingProject.displayOrder ?? 10}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          displayOrder: Number(e.target.value),
                        })
                      }
                      className="h-10 px-3 font-mono-tabular border border-slate-300 rounded-lg"
                    />
                  </label>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Imagem de Capa</span>
                <select
                  value={editingProject.imageUrl}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, imageUrl: e.target.value })
                  }
                  className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                >
                  {COVER_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Resumo Técnico *</span>
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  maxLength={600}
                  value={editingProject.summary}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, summary: e.target.value })
                  }
                  className="p-3 border border-slate-300 rounded-lg"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Antes (Conflitos Identificados) *</span>
                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    maxLength={400}
                    value={editingProject.clashBefore}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, clashBefore: e.target.value })
                    }
                    className="p-3 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Depois (Solução BIM) *</span>
                  <textarea
                    rows={2}
                    required
                    minLength={5}
                    maxLength={400}
                    value={editingProject.clashAfter}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, clashAfter: e.target.value })
                    }
                    className="p-3 border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1.5">
                  Disciplinas Atendidas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_DISCIPLINES.map((d) => {
                    const active = editingProject.disciplines.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setEditingProject({
                            ...editingProject,
                            disciplines: toggleArrayField(editingProject.disciplines, d),
                          })
                        }
                        className={`px-2.5 py-1 rounded border ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1.5">
                  Conformidade Normativa (ABNT / BIM)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {STANDARDS_LIST.map((norm) => {
                    const currentStandards = editingProject.standardsApplied || [];
                    const active = currentStandards.includes(norm);
                    return (
                      <button
                        key={norm}
                        type="button"
                        onClick={() =>
                          setEditingProject({
                            ...editingProject,
                            standardsApplied: toggleArrayField(currentStandards, norm, true),
                          })
                        }
                        className={`px-2.5 py-1 rounded border font-mono-tabular ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {norm}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="font-semibold text-slate-700 block mb-1.5">Softwares</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SOFTWARES_LIST.map((s) => {
                      const active = editingProject.softwares.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            setEditingProject({
                              ...editingProject,
                              softwares: toggleArrayField(editingProject.softwares, s),
                            })
                          }
                          className={`px-2.5 py-1 rounded border ${
                            active
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 block mb-1.5">Entregáveis</span>
                  <div className="flex flex-wrap gap-1.5">
                    {DELIVERABLE_FORMATS.map((f) => {
                      const active = editingProject.deliverables.includes(f);
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() =>
                            setEditingProject({
                              ...editingProject,
                              deliverables: toggleArrayField(editingProject.deliverables, f),
                            })
                          }
                          className={`px-2.5 py-1 rounded border ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProject.published}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, published: e.target.checked })
                    }
                    className="h-4 w-4 accent-slate-900"
                  />
                  <span className="font-medium text-slate-800">Publicado no Portfólio</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProject.featured}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-slate-900"
                  />
                  <span className="font-medium text-slate-800">Case Destaque</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingProject}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                {savingProject ? 'Salvando...' : 'Salvar Projeto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Editor: Testimonial */}
      {editingTestimonial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveTestimonial}
            className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isNewTestimonial ? 'Novo Depoimento B2B' : 'Editar Depoimento'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTestimonial(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Nome do Parceiro *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={100}
                    value={editingTestimonial.authorName}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, authorName: e.target.value })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Cargo *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={editingTestimonial.role}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, role: e.target.value })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Escritório / Construtora *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={editingTestimonial.company}
                    onChange={(e) =>
                      setEditingTestimonial({ ...editingTestimonial, company: e.target.value })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Contexto do Projeto *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={editingTestimonial.projectContext}
                    onChange={(e) =>
                      setEditingTestimonial({
                        ...editingTestimonial,
                        projectContext: e.target.value,
                      })
                    }
                    placeholder="Ex: Edifício Comercial · 6.400 m² · White-Label"
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Depoimento *</span>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={600}
                  value={editingTestimonial.quote}
                  onChange={(e) =>
                    setEditingTestimonial({ ...editingTestimonial, quote: e.target.value })
                  }
                  className="p-3 border border-slate-300 rounded-lg"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Resultado / SLA Comprovado *</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={editingTestimonial.slaOutcome}
                  onChange={(e) =>
                    setEditingTestimonial({ ...editingTestimonial, slaOutcome: e.target.value })
                  }
                  placeholder="Ex: 100% das pranchas entregues no SLA de 18 dias úteis"
                  className="h-10 px-3 border border-slate-300 rounded-lg"
                />
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingTestimonial.published}
                  onChange={(e) =>
                    setEditingTestimonial({
                      ...editingTestimonial,
                      published: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-slate-900"
                />
                <span className="font-medium text-slate-800">Publicado no Site</span>
              </label>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingTestimonial(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingTestimonial}
                className="px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                {savingTestimonial ? 'Salvando...' : 'Salvar Depoimento'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
