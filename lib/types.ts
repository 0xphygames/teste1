export type Typology = 'Residencial' | 'Comercial' | 'Industrial' | 'Educacional';
export type LodLevel = 'LOD 300' | 'LOD 350';
export type MacroCategory = 'Estruturas' | 'Instalações Prediais (MEP)' | 'Compatibilização BIM';
export type BimPreset = 'empresarial' | 'galpao' | 'educacional' | 'residencial';
export type PrivacyStatus = 'Anonimizado' | 'Autorização Expressa';
export type QuoteStatus = 'novo' | 'em_analise' | 'proposta_enviada' | 'fechado' | 'arquivado';
export type AttachmentSecurityState =
  | 'SEM_ANEXO'
  | 'PENDING_SCAN'
  | 'QUARENTENA'
  | 'APROVADO'
  | 'RECUSADO';

export type FeatureStatus = 'ativo' | 'em_homologacao' | 'planejado' | 'pausado';
export type FeaturePriority = 'alta' | 'media' | 'baixa';
export type FeatureCategory =
  | 'Vitrine Pública'
  | 'Viewer 3D BIM'
  | 'Captação & Upload'
  | 'Governança & Compliance';
export type TargetSection =
  | 'hero'
  | 'portfolio'
  | 'visualizador-3d'
  | 'garantias'
  | 'orcamento';
export type GuaranteeIconKey = 'lock' | 'layers' | 'shield' | 'filecheck';

export const ADMIN_EMAIL = 'philipy.dias@gmail.com';

export const TYPOLOGIES: Typology[] = ['Residencial', 'Comercial', 'Industrial', 'Educacional'];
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

export const ALL_DISCIPLINES = [...STRUCTURAL_DISCIPLINES, ...MEP_DISCIPLINES] as const;

export const DELIVERABLE_FORMATS = [
  '.RVT (Revit Nativo)',
  '.IFC (OpenBIM)',
  '.DWG (AutoCAD)',
  'Pranchas .PDF',
  'Memoriais de Cálculo',
  'Planilhas .XLSX',
] as const;

export const SOFTWARES_LIST = [
  'Autodesk Revit',
  'TQS',
  'AltoQi Builder',
  'Navisworks Manage',
  'Tekla Structures',
  'Eberick',
] as const;

export const STANDARDS_LIST = [
  'ABNT NBR ISO 19650',
  'ABNT NBR 16636',
  'ABNT NBR 6118',
  'ABNT NBR 8800',
  'ABNT NBR 5626',
  'ABNT NBR 5410',
] as const;

export const BIM_PRESET_OPTIONS: { value: BimPreset; label: string }[] = [
  { value: 'empresarial', label: 'Centro Empresarial (Concreto + MEP)' },
  { value: 'galpao', label: 'Galpão Industrial (Cobertura Metálica)' },
  { value: 'educacional', label: 'Centro Educacional (Misto + MEP)' },
  { value: 'residencial', label: 'Torre Residencial (Lajes em Balanço)' },
];

export const COVER_IMAGES = [
  {
    label: 'Centro Empresarial (Fachada Vidro e Concreto)',
    url: '/images/case_centro_empresarial_1795568453766.jpg',
  },
  {
    label: 'Galpão Industrial (Cobertura Metálica e MEP)',
    url: '/images/case_galpao_industrial_1795568454723.jpg',
  },
  {
    label: 'Centro Educacional (Estrutura e Brises)',
    url: '/images/case_centro_educacional_1795568454171.jpg',
  },
  {
    label: 'Residencial Alto Padrão (Lajes em Balanço)',
    url: '/images/case_residencial_alto_padrao_1795568455281.jpg',
  },
  {
    label: 'Corte BIM Multidisciplinar (Estrutura + MEP)',
    url: '/images/hero_bim_coordination_1795568452722.jpg',
  },
] as const;

export interface ProjectCase {
  id: string;
  title: string;
  slug: string;
  typology: Typology;
  areaSqm: number;
  lod: LodLevel;
  macroCategory: MacroCategory;
  disciplines: string[];
  softwares: string[];
  deliverables: string[];
  standardsApplied?: string[];
  summary: string;
  clashesResolved: number;
  clashBefore: string;
  clashAfter: string;
  bimPreset: BimPreset;
  privacyStatus: PrivacyStatus;
  imageUrl: string;
  displayOrder?: number;
  featured: boolean;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  role: string;
  company: string;
  projectContext: string;
  quote: string;
  slaOutcome: string;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuoteRequestItem {
  id: string;
  protocol: string;
  typology: Typology;
  areaSqm: number;
  lod: LodLevel;
  disciplines: string[];
  deliverables: string[];
  referenceProjectTitle: string;
  attachmentName: string;
  attachmentSizeBytes: number;
  attachmentFormat: string;
  attachmentSecurityState?: AttachmentSecurityState;
  attachmentReviewReason?: string;
  contactName: string;
  companyName: string;
  contactEmail: string;
  contactPhone: string;
  ndaRequested: boolean;
  notes: string;
  adminNotes: string;
  status: QuoteStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicSiteSettings {
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  legalBannerText: string;
  showPortfolio: boolean;
  showBimViewer3d: boolean;
  showGuarantees: boolean;
  showTestimonials: boolean;
  showQuoteWizard: boolean;
  enableQuoteAttachments: boolean;
  showPublicRoadmap: boolean;
  defaultBimPreset: BimPreset;
  createdAt?: string;
  updatedAt?: string;
}

export interface SiteFeatureItem {
  id: string;
  title: string;
  slug: string;
  category: FeatureCategory;
  status: FeatureStatus;
  priority: FeaturePriority;
  targetSection: TargetSection;
  releaseTag: string;
  summary: string;
  acceptanceCriteria: string;
  visibleOnPublicSite: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface GuaranteeItem {
  id: string;
  displayOrder: number;
  title: string;
  description: string;
  legalBasis: string;
  iconKey: GuaranteeIconKey;
  authorizationVerified: boolean;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  novo: 'Novo Lead',
  em_analise: 'Em Análise Técnica',
  proposta_enviada: 'Proposta Enviada',
  fechado: 'Contrato Fechado',
  arquivado: 'Arquivado',
};

export const ATTACHMENT_STATE_LABELS: Record<AttachmentSecurityState, string> = {
  SEM_ANEXO: 'Sem Anexo',
  PENDING_SCAN: 'PENDING_SCAN (Aguardando Revisão)',
  QUARENTENA: 'QUARENTENA (Verificação CAD/BIM)',
  APROVADO: 'APROVADO (Liberado)',
  RECUSADO: 'RECUSADO (Bloqueado)',
};

export const FEATURE_STATUS_LABELS: Record<FeatureStatus, string> = {
  ativo: 'Ativo no Site',
  em_homologacao: 'Em Homologação',
  planejado: 'Planejado',
  pausado: 'Pausado',
};

export const FEATURE_PRIORITY_LABELS: Record<FeaturePriority, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

export const FEATURE_CATEGORIES: FeatureCategory[] = [
  'Vitrine Pública',
  'Viewer 3D BIM',
  'Captação & Upload',
  'Governança & Compliance',
];

export const TARGET_SECTIONS: { value: TargetSection; label: string }[] = [
  { value: 'hero', label: 'Hero & Posicionamento' },
  { value: 'portfolio', label: 'Portfólio BIM' },
  { value: 'visualizador-3d', label: 'Visualizador 3D' },
  { value: 'garantias', label: 'Garantias & Prova Social' },
  { value: 'orcamento', label: 'Assistente de Orçamento' },
];
