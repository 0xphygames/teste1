/**
 * CONTRATO DE DADOS ALINHADO AO PDN-SISTEMA-CORE (Supabase / Postgres)
 * Referência real: `apps/editor-pdn` + PR #461 (`1d5a33f`) + PR #464 (revert inteiros) + PR #462 (`fix/portfolio-whitelist-client-roi`)
 *
 * REGRAS DE SEGURANÇA E ARQUITETURA:
 * 1. Zero Firebase.
 * 2. Campos internos/comerciais (`client`, `value_brl`, `duration_months`, `roi_percent`,
 *    `esg_co2_tons`, `editor_props.client`, `editor_props.roi`) são BLOQUEADOS para `anon`
 *    pela migration `20261124100000` e removidos pela whitelist SQL da PR #462.
 * 3. `privacyStatus` e `clientAuthorizationRecorded` são metadados internos de governança no
 *    Core (usados na trava de publicação do editor) e NUNCA entram no snapshot público do T1.
 * 4. Ordenação na galeria pública usa `portfolio_projects.sort_order` (já existente no Core);
 *    NÃO duplicar `displayOrder` dentro de `editor_props`.
 */

export type Typology =
  | 'Residencial'
  | 'Comercial/Empresarial'
  | 'Industrial'
  | 'Educacional';

/** Aceita legado `'Comercial'` em normalização defensiva, gravando `'Comercial/Empresarial'` no Core. */
export type LegacyCompatibleTypology = Typology | 'Comercial';

export type LodLevel = 'LOD 300' | 'LOD 350';

export type MacroCategory =
  | 'Estruturas'
  | 'Instalações Prediais (MEP)'
  | 'Compatibilização BIM';

export type BimPreset = 'empresarial' | 'galpao' | 'educacional' | 'residencial';

/** Uso exclusivo interno no Core (`editor-pdn`); proibido no snapshot público do T1. */
export type InternalPrivacyStatus = 'Anonimizado' | 'Autorização Expressa';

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

/** Alinhado exatamente às opções gravadas pela PR #461 em `PUT /api/portfolio/editor`. */
export const DELIVERABLE_FORMATS = [
  '.RVT',
  '.IFC',
  '.DWG',
  'Pranchas .PDF',
  'Memoriais',
  'Planilhas .XLSX',
] as const;

export const NORMATIVE_STANDARDS = [
  'ABNT NBR ISO 19650',
  'ABNT NBR 16636',
] as const;

/**
 * 14 chaves técnicas permitidas na whitelist pública de `private.portfolio_snapshot_payload` (PR #462),
 * somadas às 7 chaves visuais legadas já existentes no `editor-pdn` (total = 21 chaves na whitelist).
 *
 * NOTA SOBRE `clashBefore` e `clashAfter` (#461 / #464):
 * O contrato vigente no Core após a PR #464 usa inteiros (`>= 0`). Não converter para `string`
 * sem autorização expressa de Gate 2. O adaptador do T1 (`mapSnapshotPortfolioToPublic`) já
 * aceita e formata inteiros com segurança.
 */
export interface PortfolioPublicEditorProps {
  typology?: Typology;
  lod?: LodLevel;
  macroCategory?: MacroCategory;
  disciplines?: string[];
  softwares?: string[];
  deliverables?: string[];
  standardsApplied?: string[];
  summary?: string;
  clashesResolved?: number;
  clashBefore?: number;
  clashAfter?: number;
  clashBeforeImageUrl?: string;
  clashAfterImageUrl?: string;
  bimPreset?: BimPreset;
}

/**
 * Shape gravado pelo admin do Core em `portfolio_projects.editor_props`.
 * Os campos `privacyStatus` e `clientAuthorizationRecorded` existem apenas para governança interna
 * e devem ser removidos pela whitelist SQL da PR #462 (e pela segunda barreira TS no T1).
 */
export interface CorePortfolioEditorPropsAdmin extends PortfolioPublicEditorProps {
  privacyStatus?: InternalPrivacyStatus;
  clientAuthorizationRecorded?: boolean;
}

/**
 * Item retornado em `payload.portfolio[]` por `public.get_published_site_snapshot(p_site_slug)`.
 * Ordenado pelo Core via `portfolio_projects.sort_order`.
 */
export interface CorePublishedPortfolioSnapshotItem {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  area_m2: number | null;
  description: string | null;
  image_url: string | null;
  video_url?: string | null;
  featured?: boolean;
  sort_order?: number;
  created_at?: string;
  assets?: unknown[];
  editor_props: PortfolioPublicEditorProps;
}

/**
 * CONTRATO FUTURO — DEPOIMENTOS (#459)
 * Só habilitar após conclusão dos Gates 1-3 de Portfólio e validação de tabela/CMS no Core.
 */
export interface CoreTestimonialRecord {
  id: string;
  siteId: string;
  authorName: string;
  role: string;
  company: string;
  projectContext: string;
  quote: string;
  slaOutcome: string;
  avatarOrLogoUrl?: string;
  rating?: number;
  authorizationVerified: boolean;
  authorizedBy?: string;
  authorizedAt?: string;
  published: boolean;
  displayOrder: number;
}

/**
 * CONTRATO BLOQUEADO — GARANTIAS INSTITUCIONAIS (#459 / Fase 0 & Fase 1)
 * NÃO implementar nem incluir em PRs de Portfólio enquanto Fase 0/1 e evidência jurídica
 * permanecerem bloqueadas na governança do projeto.
 */
export interface CoreInstitutionalGuarantee {
  id: string;
  title: string;
  description: string;
  legalBasis?: string;
  documentEvidenceId: string;
  authorizationVerified: boolean;
  displayOrder: number;
}
