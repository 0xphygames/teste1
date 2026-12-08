'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Box, ShieldCheck } from 'lucide-react';
import { TopNavbar } from '@/components/TopNavbar';
import { PortfolioSection } from '@/components/PortfolioSection';
import { BimViewer3D } from '@/components/BimViewer3D';
import { SocialProofSection } from '@/components/SocialProofSection';
import { QuoteWizard } from '@/components/QuoteWizard';
import { CaseStudyModal } from '@/components/CaseStudyModal';
import {
  BimPreset,
  FEATURE_STATUS_LABELS,
  GuaranteeItem,
  ProjectCase,
  PublicSiteSettings,
  SiteFeatureItem,
  TestimonialItem,
} from '@/lib/types';
import {
  DEFAULT_GUARANTEES,
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS,
} from '@/lib/seed-data';
import {
  fetchPublicSiteSettings,
  fetchPublishedGuaranteesPublic,
  fetchPublishedProjects,
  fetchPublishedTestimonials,
  fetchVisibleSiteFeaturesPublic,
} from '@/lib/firebase';

export default function HomePage() {
  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [projects, setProjects] = useState<ProjectCase[]>(DEFAULT_PROJECTS);
  const [guarantees, setGuarantees] = useState<GuaranteeItem[]>(DEFAULT_GUARANTEES);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(DEFAULT_TESTIMONIALS);
  const [publicFeatures, setPublicFeatures] = useState<SiteFeatureItem[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);

  const [selectedCase, setSelectedCase] = useState<ProjectCase | null>(null);
  const [prefillQuoteProject, setPrefillQuoteProject] = useState<ProjectCase | null>(null);
  const [activeBimPreset, setActiveBimPreset] = useState<BimPreset>(
    DEFAULT_SITE_SETTINGS.defaultBimPreset
  );

  useEffect(() => {
    let active = true;

    async function loadPublicData() {
      try {
        const [settingsData, projList, guaranteeList, testList, featureList] =
          await Promise.all([
            fetchPublicSiteSettings().catch(() => null),
            fetchPublishedProjects().catch(() => [] as ProjectCase[]),
            fetchPublishedGuaranteesPublic().catch(() => [] as GuaranteeItem[]),
            fetchPublishedTestimonials().catch(() => [] as TestimonialItem[]),
            fetchVisibleSiteFeaturesPublic().catch(() => [] as SiteFeatureItem[]),
          ]);
        if (!active) return;

        if (settingsData) {
          setSiteSettings(settingsData);
          setActiveBimPreset(settingsData.defaultBimPreset);
        }
        if (projList.length > 0) {
          setProjects(projList);
        }
        if (guaranteeList.length > 0) {
          setGuarantees(guaranteeList);
        }
        if (testList.length > 0) {
          setTestimonials(testList);
        }
        if (featureList.length > 0) {
          setPublicFeatures(featureList);
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }

    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRequestSimilarQuote = (project: ProjectCase) => {
    setPrefillQuoteProject(project);
    scrollToSection('orcamento');
  };

  const handleOpenIn3D = (preset: BimPreset) => {
    setActiveBimPreset(preset);
    scrollToSection('visualizador-3d');
  };

  const totalAreaSqm = projects.reduce((acc, p) => acc + p.areaSqm, 0);
  const totalClashes = projects.reduce((acc, p) => acc + p.clashesResolved, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopNavbar onRequestQuote={() => scrollToSection('orcamento')} />

      <main className="flex-1">
        {/* Hero Section (Split Columns + Full-Width KPI Strip Below) */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-sky-700 mb-3">
                  {siteSettings.heroKicker}
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-slate-900 leading-[1.08]"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.35rem)',
                    textWrap: 'balance',
                  }}
                >
                  {siteSettings.heroTitle}
                </h1>
                <p className="mt-5 text-base md:text-lg text-slate-600 leading-relaxed max-w-xl">
                  {siteSettings.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  {siteSettings.showQuoteWizard && (
                    <button
                      type="button"
                      onClick={() => scrollToSection('orcamento')}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      {siteSettings.primaryCtaLabel}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  {siteSettings.showBimViewer3d && (
                    <button
                      type="button"
                      onClick={() => scrollToSection('visualizador-3d')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Box className="w-4 h-4 text-sky-700" />
                      {siteSettings.secondaryCtaLabel}
                    </button>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-2 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{siteSettings.legalBannerText}</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[280px] aspect-[16/10] lg:aspect-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src="/images/hero_bim_coordination_1795568452722.jpg"
                    alt="Modelo BIM multidisciplinar da PDN Projetos integrando estrutura em concreto armado, treliça metálica e instalações MEP"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Full-width 4-column KPI & Trust Strip */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900">
                  +{totalAreaSqm.toLocaleString('pt-BR')} m²
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Área exibida em OpenBIM / IFC
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900">
                  {totalClashes} Clashes
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Interferências eliminadas antes da obra
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900">
                  100% White-Label
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Pranchas no carimbo do seu escritório + NDA
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-bold text-slate-900">
                  .RVT · .IFC · .DWG
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Entregáveis nativos + PDF e planilhas .XLSX
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature 1 & 2: Dynamic Portfolio & Case Studies */}
        {siteSettings.showPortfolio && (
          <PortfolioSection
            projects={projects}
            loading={loadingData}
            onSelectCase={(proj) => setSelectedCase(proj)}
            onRequestSimilarQuote={handleRequestSimilarQuote}
            onOpenIn3D={handleOpenIn3D}
          />
        )}

        {/* Feature 3: Interactive 3D OpenBIM / IFC Viewer */}
        {siteSettings.showBimViewer3d && (
          <BimViewer3D
            activePreset={activeBimPreset}
            onPresetChange={setActiveBimPreset}
          />
        )}

        {/* Feature 4: Social Proof & White-Label Guarantees */}
        {(siteSettings.showGuarantees || siteSettings.showTestimonials) && (
          <SocialProofSection
            guarantees={guarantees}
            testimonials={testimonials}
            loading={loadingData}
            showGuarantees={siteSettings.showGuarantees}
            showTestimonials={siteSettings.showTestimonials}
          />
        )}

        {/* Optional Public Feature Roadmap Strip (Controlled via Admin Panel) */}
        {siteSettings.showPublicRoadmap && publicFeatures.length > 0 && (
          <section id="evolucoes" className="py-16 bg-white border-t border-slate-200">
            <div className="max-w-7xl mx-auto px-6">
              <div className="max-w-2xl mb-8">
                <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
                  Evolução Contínua da Plataforma
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  Recursos Publicados e Próximas Entregas Técnicas
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {publicFeatures.map((feat) => (
                  <div
                    key={feat.id}
                    className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-medium text-sky-700">{feat.category}</span>
                        <span className="font-mono-tabular">{feat.releaseTag}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 mt-2">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {feat.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-200/80 text-xs font-medium text-slate-800">
                      Status: {FEATURE_STATUS_LABELS[feat.status]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Feature 5: 4-Step B2B Quote Wizard with 50MB Upload */}
        {siteSettings.showQuoteWizard && (
          <QuoteWizard
            key={prefillQuoteProject?.id || 'default-quote'}
            prefillProject={prefillQuoteProject}
            onClearPrefill={() => setPrefillQuoteProject(null)}
            enableAttachments={siteSettings.enableQuoteAttachments}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="font-display text-lg font-bold text-white">PDN Projetos</div>
            <p className="mt-1.5 text-xs text-slate-400">
              Eng. Philipy Dias Nascimento · CREA 29.813/D-DF · Engenharia Estrutural, MEP &amp; OpenBIM B2B
            </p>
            <p className="mt-1 text-xs text-slate-500">
              www.pdnprojetos.com.br · Todos os casos exibidos possuem autorização expressa ou anonimização contratual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-300">
            {siteSettings.showPortfolio && (
              <a href="#portfolio" className="hover:text-white transition-colors">
                Portfólio
              </a>
            )}
            {siteSettings.showBimViewer3d && (
              <a href="#visualizador-3d" className="hover:text-white transition-colors">
                Visualizador 3D
              </a>
            )}
            {siteSettings.showGuarantees && (
              <a href="#garantias" className="hover:text-white transition-colors">
                Garantias White-Label
              </a>
            )}
            {siteSettings.showQuoteWizard && (
              <a href="#orcamento" className="hover:text-white transition-colors">
                Solicitar Orçamento
              </a>
            )}
            <Link href="/admin" className="hover:text-white transition-colors">
              Painel Administrativo
            </Link>
          </div>
        </div>
      </footer>

      {/* Case Study Datasheet & Clash Detection Modal */}
      <CaseStudyModal
        project={selectedCase}
        onClose={() => setSelectedCase(null)}
        onRequestSimilarQuote={handleRequestSimilarQuote}
        onOpenIn3D={handleOpenIn3D}
      />
    </div>
  );
}
