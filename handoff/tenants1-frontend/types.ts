/**
 * CONTRATOS E ADAPTADOR DE SNAPSHOT PARA O PDN-SITE-TENANTS1 (T1)
 * Consumidos exclusivamente a partir de `public.get_published_site_snapshot(p_site_slug)`
 * via `lib/public-snapshot-cache.ts` e `/api/public/site-snapshot`.
 *
 * SEGURANÇA:
 * - Nenhuma interface pública inclui `privacyStatus`, `clientAuthorizationRecorded`,
 *   `client`, `roi`, `value_brl`, `duration_months`, `roi_percent` ou `esg_co2_tons`.
 * - `sanitizePublicEditorProps` atua como segunda barreira em TypeScript no T1,
 *   mesmo após a whitelist SQL da PR #462 no Core.
 */

export type Typology =
  | 'Residencial'
  | 'Comercial/Empresarial'
  | 'Industrial'
  | 'Educacional';
export type LodLevel = 'LOD 300' | 'LOD 350';
export type MacroCategory =
  | 'Estruturas'
  | 'Instalações Prediais (MEP)'
  | 'Compatibilização BIM';
export type BimPreset = 'empresarial' | 'galpao' | 'educacional' | 'residencial';

export const TYPOLOGIES: Typology[] = [
  'Residencial',
  'Comercial/Empresarial',
  'Industrial',
  'Educacional',
];
export const LOD_LEVELS: LodLevel[] = ['LOD 300', 'LOD 350'];
export const MACRO_CATEGORIES: MacroCategory[] = [
  'Estruturas',
  'Instalações Prediais (MEP)',
  'Compatibilização BIM',
];

export const STRUCTURAL_DISCIPLINES = [
  'Concreto Armado',
  'Alvenaria Estrutural',
  'Estrutura Metálica',
  'Fundações',
  'Pré-moldados',
  'Madeira',
] as const;

export const MEP_DISCIPLINES = [
  'Água Fria/Quente',
  'Esgoto',
  'Drenagem Pluvial',
  'Reuso',
  'Elétrica',
  'VDI/Telecom',
  'Gás GLP',
  'HVAC',
  'Piscinas',
] as const;

/** Alinhado às opções canônicas gravadas pela PR #461 do Core. */
export const DELIVERABLE_FORMATS = [
  '.RVT',
  '.IFC',
  '.DWG',
  'Pranchas .PDF',
  'Memoriais',
  'Planilhas .XLSX',
] as const;

/**
 * Chaves proibidas no payload público do T1 (removidas pela segunda barreira TypeScript).
 */
export const BLOCKED_PUBLIC_EDITOR_PROP_KEYS = [
  'privacyStatus',
  'clientAuthorizationRecorded',
  'client',
  'roi',
  'value_brl',
  'duration_months',
  'roi_percent',
  'esg_co2_tons',
  'displayOrder',
] as const;

/**
 * 14 chaves técnicas permitidas para uso público no T1.
 * `clashBefore` e `clashAfter` seguem o contrato vigente da PR #461/#464 (`number | null`):
 * ausência (`undefined`, `null`, string vazia) retorna `null`; texto ou decimais retornam
 * `null` com `clashDataIncompatible: true`. `clashesResolved` permanece `number`.
 */
export interface PublicEditorProps {
  typology?: Typology;
  lod?: LodLevel;
  macroCategory?: MacroCategory;
  disciplines?: string[];
  softwares?: string[];
  deliverables?: string[];
  standardsApplied?: string[];
  summary?: string;
  clashesResolved?: number;
  clashBefore?: number | null;
  clashAfter?: number | null;
  clashDataIncompatible?: boolean;
  clashBeforeImageUrl?: string;
  clashAfterImageUrl?: string;
  bimPreset?: BimPreset;
}

/**
 * Item bruto retornado em `payload.portfolio[]` pela RPC `get_published_site_snapshot`.
 */
export interface RawSnapshotPortfolioItem {
  id: string;
  slug: string;
  title: string;
  category?: string | null;
  area_m2?: number | null;
  description?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  featured?: boolean | null;
  sort_order?: number | null;
  created_at?: string | null;
  assets?: unknown[] | null;
  editor_props?: Record<string, unknown> | null;
}

export interface TenantPortfolioProject {
  id: string;
  slug: string;
  title: string;
  legacyCategory: string | null;
  typology: Typology | null;
  areaSqm: number | null;
  lod: LodLevel | null;
  macroCategory: MacroCategory | null;
  disciplines: string[];
  softwares: string[];
  deliverables: string[];
  standardsApplied: string[];
  summary: string;
  clashesResolved: number;
  clashBefore: number | null;
  clashAfter: number | null;
  clashDataIncompatible: boolean;
  clashBeforeImageUrl?: string;
  clashAfterImageUrl?: string;
  bimPreset: BimPreset;
  imageUrl: string;
  videoUrl?: string;
  featured: boolean;
  sortOrder: number;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function normalizeTypology(value: unknown): Typology | null {
  if (value === 'Comercial' || value === 'Comercial/Empresarial') return 'Comercial/Empresarial';
  if (value === 'Residencial' || value === 'Industrial' || value === 'Educacional') return value;
  return null;
}

function normalizeLod(value: unknown): LodLevel | null {
  if (value === 'LOD 300' || value === 'LOD 350') return value;
  return null;
}

function normalizeMacroCategory(value: unknown, legacyCategory?: string | null): MacroCategory | null {
  if (
    value === 'Estruturas' ||
    value === 'Instalações Prediais (MEP)' ||
    value === 'Compatibilização BIM'
  ) {
    return value;
  }
  const cat = (legacyCategory || '').toLowerCase();
  if (cat.includes('instala')) return 'Instalações Prediais (MEP)';
  if (cat.includes('estrutur') || cat.includes('metálic') || cat.includes('metalic')) return 'Estruturas';
  if (cat.includes('bim')) return 'Compatibilização BIM';
  return null;
}

function normalizeDeliverables(value: unknown): string[] {
  return asStringArray(value).map((item) => {
    if (item.startsWith('.RVT')) return '.RVT';
    if (item.startsWith('.IFC')) return '.IFC';
    if (item.startsWith('.DWG')) return '.DWG';
    if (item === 'Memoriais de Cálculo') return 'Memoriais';
    return item;
  });
}

function normalizeBimPreset(value: unknown, title: string, legacyCategory?: string | null): BimPreset {
  if (
    value === 'empresarial' ||
    value === 'galpao' ||
    value === 'educacional' ||
    value === 'residencial'
  ) {
    return value;
  }
  const haystack = `${title} ${legacyCategory || ''}`.toLowerCase();
  if (haystack.includes('galp')) return 'galpao';
  if (haystack.includes('educac') || haystack.includes('escol')) return 'educacional';
  if (haystack.includes('resid')) return 'residencial';
  return 'empresarial';
}

function parseOptionalStrictNonNegativeInt(value: unknown): {
  value: number | null;
  incompatible: boolean;
} {
  if (value === undefined || value === null) {
    return { value: null, incompatible: false };
  }
  if (typeof value === 'string' && value.trim() === '') {
    return { value: null, incompatible: false };
  }
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return { value, incompatible: false };
  }
  return { value: null, incompatible: true };
}

function parseStrictClashesResolved(value: unknown): {
  value: number;
  incompatible: boolean;
} {
  const parsed = parseOptionalStrictNonNegativeInt(value);
  return {
    value: parsed.value ?? 0,
    incompatible: parsed.incompatible,
  };
}

/**
 * SEGUNDA BARREIRA (TypeScript no T1 — usar em `lib/public-snapshot-cache.ts` e
 * `app/api/public/site-snapshot/route.ts`):
 * Remove qualquer campo interno que venha dentro de `editor_props` e devolve
 * apenas o subconjunto técnico seguro para exposição pública.
 */
export function sanitizePublicEditorProps(
  rawProps: Record<string, unknown> | null | undefined,
  fallbackCategory?: string | null
): PublicEditorProps {
  const src = rawProps && typeof rawProps === 'object' ? rawProps : {};
  const cleaned: Record<string, unknown> = { ...src };
  for (const blocked of BLOCKED_PUBLIC_EDITOR_PROP_KEYS) {
    delete cleaned[blocked];
  }

  const clashesResolvedParsed = parseStrictClashesResolved(cleaned.clashesResolved);
  const clashBeforeParsed = parseOptionalStrictNonNegativeInt(cleaned.clashBefore);
  const clashAfterParsed = parseOptionalStrictNonNegativeInt(cleaned.clashAfter);
  const clashDataIncompatible =
    clashesResolvedParsed.incompatible ||
    clashBeforeParsed.incompatible ||
    clashAfterParsed.incompatible;

  return {
    typology: normalizeTypology(cleaned.typology) ?? undefined,
    lod: normalizeLod(cleaned.lod) ?? undefined,
    macroCategory: normalizeMacroCategory(cleaned.macroCategory, fallbackCategory) ?? undefined,
    disciplines: asStringArray(cleaned.disciplines),
    softwares: asStringArray(cleaned.softwares),
    deliverables: normalizeDeliverables(cleaned.deliverables),
    standardsApplied: asStringArray(cleaned.standardsApplied),
    summary: typeof cleaned.summary === 'string' ? cleaned.summary.trim() : undefined,
    clashesResolved: clashesResolvedParsed.value,
    clashBefore: clashBeforeParsed.value,
    clashAfter: clashAfterParsed.value,
    ...(clashDataIncompatible ? { clashDataIncompatible: true } : {}),
    clashBeforeImageUrl:
      typeof cleaned.clashBeforeImageUrl === 'string' && cleaned.clashBeforeImageUrl.trim()
        ? cleaned.clashBeforeImageUrl.trim()
        : undefined,
    clashAfterImageUrl:
      typeof cleaned.clashAfterImageUrl === 'string' && cleaned.clashAfterImageUrl.trim()
        ? cleaned.clashAfterImageUrl.trim()
        : undefined,
    bimPreset:
      cleaned.bimPreset === 'empresarial' ||
      cleaned.bimPreset === 'galpao' ||
      cleaned.bimPreset === 'educacional' ||
      cleaned.bimPreset === 'residencial'
        ? cleaned.bimPreset
        : undefined,
  };
}

/**
 * Converte `payload.portfolio[]` de `get_published_site_snapshot` para os componentes
 * públicos do T1 sem quebrar os 16 projetos legados com `editor_props = {}`.
 */
export function mapSnapshotPortfolioToPublic(
  rawItems: RawSnapshotPortfolioItem[] | null | undefined
): TenantPortfolioProject[] {
  if (!Array.isArray(rawItems)) return [];

  return rawItems
    .map((item, idx) => {
      const safeProps = sanitizePublicEditorProps(item.editor_props, item.category);
      const areaVal =
        typeof item.area_m2 === 'number' && Number.isFinite(item.area_m2) && item.area_m2 > 0
          ? item.area_m2
          : null;

      return {
        id: String(item.id),
        slug: String(item.slug || item.id),
        title: String(item.title || 'Empreendimento PDN'),
        legacyCategory: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : null,
        typology: safeProps.typology ?? null,
        areaSqm: areaVal,
        lod: safeProps.lod ?? null,
        macroCategory: safeProps.macroCategory ?? null,
        disciplines: safeProps.disciplines ?? [],
        softwares: safeProps.softwares ?? [],
        deliverables: safeProps.deliverables ?? [],
        standardsApplied: safeProps.standardsApplied ?? [],
        summary: safeProps.summary || (typeof item.description === 'string' ? item.description.trim() : ''),
        clashesResolved: safeProps.clashesResolved ?? 0,
        clashBefore: safeProps.clashBefore ?? null,
        clashAfter: safeProps.clashAfter ?? null,
        clashDataIncompatible: Boolean(safeProps.clashDataIncompatible),
        clashBeforeImageUrl: safeProps.clashBeforeImageUrl,
        clashAfterImageUrl: safeProps.clashAfterImageUrl,
        bimPreset: safeProps.bimPreset ?? normalizeBimPreset(undefined, item.title || '', item.category),
        imageUrl: typeof item.image_url === 'string' ? item.image_url : '',
        videoUrl: typeof item.video_url === 'string' ? item.video_url : undefined,
        featured: Boolean(item.featured),
        sortOrder:
          typeof item.sort_order === 'number' && Number.isFinite(item.sort_order)
            ? item.sort_order
            : idx,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export interface TenantTestimonial {
  id: string;
  authorName: string;
  role: string;
  company: string;
  projectContext: string;
  quote: string;
  slaOutcome: string;
  avatarOrLogoUrl?: string;
  rating?: number;
}

/**
 * ATENÇÃO: Garantias institucionais (#459) permanecem BLOQUEADAS até aprovação de Fase 0/1.
 * No T1 atual, passar `guarantees={[]}` até liberação oficial.
 */
export interface TenantGuarantee {
  id: string;
  title: string;
  description: string;
  legalBasis?: string;
}

export interface LeadSubmissionPayload {
  typology: Typology;
  areaSqm: number;
  lod: LodLevel;
  disciplines: string[];
  deliverables: string[];
  referenceProjectTitle: string;
  contactName: string;
  companyName: string;
  contactEmail: string;
  contactPhone: string;
  ndaRequested: boolean;
  notes: string;
}

export interface LeadUploadCallbacks {
  /**
   * 1) Cria o lead no Core (`/api/leads` / `/api/public/leads`) e, se houver arquivo,
   *    obtém intenção + URL assinada no bucket privado `lead_anexos`.
   */
  createLeadAndUploadIntent: (
    payload: LeadSubmissionPayload,
    file?: { fileName: string; fileSizeBytes: number; mimeType: string }
  ) => Promise<{
    protocol: string;
    leadId: string;
    uploadIntent?: {
      intentId: string;
      intentToken: string;
      signedUploadUrl: string;
    };
  }>;

  /**
   * 2) Confirma o PUT no Storage para validação server-side (`PENDING_SCAN` / `QUARENTENA`).
   */
  confirmUpload: (intentId: string, intentToken: string) => Promise<void>;
}
