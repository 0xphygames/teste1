/**
 * CONTRATO PURO DE ESPECIFICAÇÃO — MÓDULO "SITE PÚBLICO & PLANEJAMENTO DE FEATURES"
 * STATUS: RASCUNHO PARA REVISÃO INDEPENDENTE (NÃO APROVADO PARA IMPLEMENTAÇÃO).
 *
 * Totalmente livre de Firebase. Separado do pacote `handoff/` (`lead_anexos` v4).
 * Projetado para consumo por `site_id` no `PDN-SISTEMA-CORE` (Supabase/PostgreSQL).
 */

export type CoreFeatureStatus = 'ativo' | 'em_homologacao' | 'planejado' | 'pausado';
export type CoreFeaturePriority = 'alta' | 'media' | 'baixa';
export type CoreFeatureCategory =
  | 'Vitrine Pública'
  | 'Viewer 3D BIM'
  | 'Captação & Upload'
  | 'Governança & Compliance';
export type CoreTargetSection =
  | 'hero'
  | 'portfolio'
  | 'visualizador-3d'
  | 'garantias'
  | 'orcamento';
export type CoreBimPreset = 'empresarial' | 'galpao' | 'educacional' | 'residencial';

export interface SitePublicFeatureFlags {
  showPortfolio: boolean;
  showBimViewer3d: boolean;
  showGuarantees: boolean;
  showTestimonials: boolean;
  showQuoteWizard: boolean;
  enableQuoteAttachments: boolean;
  showPublicRoadmap: boolean;
}

export interface SitePublicCopyConfig {
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  legalBannerText: string;
  defaultBimPreset: CoreBimPreset;
}

export interface SitePublicSettingsRecord {
  siteId: string;
  flags: SitePublicFeatureFlags;
  copy: SitePublicCopyConfig;
  publishedVersion: number;
  publishedAtIso: string | null;
  publishedByUserId: string | null;
  updatedAtIso: string;
}

export interface SiteFeatureRoadmapRecord {
  id: string;
  siteId: string;
  slug: string;
  title: string;
  category: CoreFeatureCategory;
  status: CoreFeatureStatus;
  priority: CoreFeaturePriority;
  targetSection: CoreTargetSection;
  releaseTag: string;
  summary: string;
  acceptanceCriteria: string;
  visibleOnPublicSite: boolean;
  displayOrder: number;
  createdByUserId: string;
  updatedByUserId: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export type SiteFeatureAuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'PUBLISH'
  | 'TOGGLE_FLAG'
  | 'ARCHIVE';

export interface SiteFeatureAuditLogRecord {
  id: string;
  siteId: string;
  entityType: 'site_public_settings' | 'site_features_roadmap';
  entityId: string;
  action: SiteFeatureAuditAction;
  previousSnapshot: Record<string, unknown> | null;
  nextSnapshot: Record<string, unknown>;
  changedFields: string[];
  reason: string;
  actorUserId: string;
  createdAtIso: string;
}

/**
 * Guard server-side obrigatório nas rotas de API do PDN-SISTEMA-CORE.
 * Impede que um cliente utilize endpoints desativados mesmo burlando a interface do T1.
 */
export function assertFeatureFlagEnabled(
  flags: SitePublicFeatureFlags,
  flagKey: keyof SitePublicFeatureFlags
): { allowed: boolean; code?: 'FEATURE_DISABLED'; message?: string } {
  if (!flags[flagKey]) {
    return {
      allowed: false,
      code: 'FEATURE_DISABLED',
      message: `Recurso "${flagKey}" desativado pela governança do site.`,
    };
  }
  return { allowed: true };
}
