import {
  GuaranteeItem,
  ProjectCase,
  PublicSiteSettings,
  SiteFeatureItem,
  TestimonialItem,
} from './types';

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  heroKicker: 'Terceirização Técnica B2B · OpenBIM / IFC · LOD 300 & LOD 350',
  heroTitle: 'Engenharia Estrutural e Instalações MEP Compatibilizadas em BIM',
  heroSubtitle:
    'Atuamos como braço técnico 100% White-Label para escritórios de arquitetura, engenheiros e incorporadoras. Entregamos modelos federados em Revit, TQS e AltoQi Builder livres de interferências de canteiro.',
  primaryCtaLabel: 'Solicitar Orçamento Técnico',
  secondaryCtaLabel: 'Testar Visualizador 3D',
  legalBannerText:
    'Assinatura prévia de NDA · Emissão formal de ART pelo Eng. Philipy Dias Nascimento (CREA 29.813/D-DF)',
  showPortfolio: true,
  showBimViewer3d: true,
  showGuarantees: true,
  showTestimonials: true,
  showQuoteWizard: true,
  enableQuoteAttachments: true,
  showPublicRoadmap: false,
  defaultBimPreset: 'empresarial',
};

export const DEFAULT_GUARANTEES: GuaranteeItem[] = [
  {
    id: 'garantia-nda-previo',
    displayOrder: 1,
    title: 'Acordo de Confidencialidade (NDA) Prévio',
    description:
      'Assinatura de termo de sigilo contratual antes mesmo da transferência dos arquivos arquitetônicos, protegendo os interesses do seu escritório e incorporador.',
    legalBasis: 'Lei 9.609/1998 e Código Civil Brasileiro',
    iconKey: 'lock',
    authorizationVerified: true,
    published: true,
  },
  {
    id: 'garantia-white-label',
    displayOrder: 2,
    title: 'Entrega 100% White-Label',
    description:
      'Pranchas configuradas exclusivamente com o carimbo, selo e identidade visual da sua empresa. Nossa equipe atua como seu braço técnico de retaguarda.',
    legalBasis: 'Contrato B2B de Retaguarda Técnica',
    iconKey: 'layers',
    authorizationVerified: true,
    published: true,
  },
  {
    id: 'garantia-art-crea',
    displayOrder: 3,
    title: 'Emissão Formal de ART (CREA 29.813/D-DF)',
    description:
      'Responsabilidade técnica formal assinada pelo Eng. Philipy Dias Nascimento, assegurando conformidade normativa NBR em todas as disciplinas.',
    legalBasis: 'ABNT NBR ISO 19650 · NBR 16636 · CREA-DF',
    iconKey: 'shield',
    authorizationVerified: true,
    published: true,
  },
  {
    id: 'garantia-anonimizacao',
    displayOrder: 4,
    title: 'Anonimização & Governança de Portfólio',
    description:
      'Todos os empreendimentos exibidos neste hub possuem autorização expressa do parceiro ou passam por anonimização rigorosa de plantas e logotipos.',
    legalBasis: 'LGPD & Cláusula de Portfólio Autorizado',
    iconKey: 'filecheck',
    authorizationVerified: true,
    published: true,
  },
];

export const DEFAULT_SITE_FEATURES: SiteFeatureItem[] = [
  {
    id: 'feat-galeria-multidisciplinar',
    title: 'Galeria Multidisciplinar com Filtros & ABNT',
    slug: 'galeria-multidisciplinar-abnt',
    category: 'Vitrine Pública',
    status: 'ativo',
    priority: 'alta',
    targetSection: 'portfolio',
    releaseTag: 'Fase 1 · #258',
    summary:
      'Filtros combinados por disciplina estrutural/MEP, tipologia, metragem m², nível LOD e fichas técnicas com conformidade ABNT NBR ISO 19650.',
    acceptanceCriteria:
      'Filtros combinados sem latência, ordenação por displayOrder e modal de ficha técnica com matriz de entregáveis.',
    visibleOnPublicSite: false,
    displayOrder: 1,
  },
  {
    id: 'feat-viewer-bim-parametrico',
    title: 'Visualizador 3D BIM Paramétrico com Cortes',
    slug: 'viewer-3d-bim-parametrico',
    category: 'Viewer 3D BIM',
    status: 'ativo',
    priority: 'alta',
    targetSection: 'visualizador-3d',
    releaseTag: 'Fase 1 · #259',
    summary:
      'Inspeção interativa em Three.js por camadas (Estrutura, Hidráulica, Elétrica/HVAC) e planos de corte para demonstração comercial.',
    acceptanceCriteria:
      '4 presets de edifícios, isolamento de camadas em 1 clique e aviso explícito de modelo paramétrico ilustrativo.',
    visibleOnPublicSite: false,
    displayOrder: 2,
  },
  {
    id: 'feat-orcamento-anexo-50mb',
    title: 'Assistente 4 Etapas + Upload Seguro 50 MB (lead_anexos)',
    slug: 'assistente-orcamento-lead-anexos',
    category: 'Captação & Upload',
    status: 'em_homologacao',
    priority: 'alta',
    targetSection: 'orcamento',
    releaseTag: 'Fase 1 · #261 / #455',
    summary:
      'Captura de briefing técnico em 4 etapas com envio direto para bucket privado lead_anexos, assinatura binária e revisão commercial.manage.',
    acceptanceCriteria:
      'URL assinada curta, estados PENDING_SCAN/QUARENTENA/APROVADO/RECUSADO e bloqueio de download não aprovado.',
    visibleOnPublicSite: true,
    displayOrder: 3,
  },
  {
    id: 'feat-leitor-ifc-real',
    title: 'Leitor OpenBIM Real de Arquivos .IFC (web-ifc)',
    slug: 'leitor-openbim-ifc-real',
    category: 'Viewer 3D BIM',
    status: 'planejado',
    priority: 'media',
    targetSection: 'visualizador-3d',
    releaseTag: 'Fase 2 · #458',
    summary:
      'Carregamento real de arquivos .IFC no navegador via web-ifc com árvore espacial de elementos e detecção de propriedades BIM.',
    acceptanceCriteria:
      'Suporte a arquivos IFC2x3/IFC4 com parsing em Web Worker sem travar a interface principal.',
    visibleOnPublicSite: true,
    displayOrder: 4,
  },
];

export const DEFAULT_PROJECTS: ProjectCase[] = [
  {
    id: 'centro-empresarial-as-built',
    title: 'Centro Empresarial As-Built',
    slug: 'centro-empresarial-as-built',
    typology: 'Comercial',
    areaSqm: 9623,
    lod: 'LOD 350',
    macroCategory: 'Compatibilização BIM',
    disciplines: [
      'Concreto Armado',
      'Fundações',
      'Água Fria/Quente',
      'Esgoto',
      'Elétrica',
      'VDI/Telecom',
      'HVAC',
    ],
    softwares: ['Autodesk Revit', 'AltoQi Builder', 'Navisworks Manage'],
    deliverables: [
      '.RVT (Revit Nativo)',
      '.IFC (OpenBIM)',
      '.DWG (AutoCAD)',
      'Pranchas .PDF',
      'Planilhas .XLSX',
    ],
    standardsApplied: ['ABNT NBR ISO 19650', 'ABNT NBR 16636'],
    summary:
      'Modelagem As-Built e compatibilização multidisciplinar completa de edifício corporativo de 9.623 m², unificando estrutura de concreto armado e sete subsistemas MEP em modelo federado OpenBIM.',
    clashesResolved: 142,
    clashBefore:
      '142 interferências críticas identificadas entre dutos de HVAC, prumadas de esgoto DN100 e vigas de transição no pavimento tipo.',
    clashAfter:
      'Redirecionamento completo em modelo federado e furação estrutural pré-verificada, eliminando cortes em vigas e aditivos de obra.',
    bimPreset: 'empresarial',
    privacyStatus: 'Anonimizado',
    imageUrl: '/images/case_centro_empresarial_1795568453766.jpg',
    displayOrder: 1,
    featured: true,
    published: true,
  },
  {
    id: 'galpao-industrial-cobertura-metalica',
    title: 'Galpão Industrial com Cobertura Metálica',
    slug: 'galpao-industrial-cobertura-metalica',
    typology: 'Industrial',
    areaSqm: 8160,
    lod: 'LOD 350',
    macroCategory: 'Estruturas',
    disciplines: [
      'Estrutura Metálica',
      'Fundações',
      'Drenagem Pluvial',
      'Água Fria/Quente',
      'Elétrica',
    ],
    softwares: ['TQS', 'Autodesk Revit', 'AltoQi Builder'],
    deliverables: [
      '.RVT (Revit Nativo)',
      '.IFC (OpenBIM)',
      '.DWG (AutoCAD)',
      'Pranchas .PDF',
      'Memoriais de Cálculo',
      'Planilhas .XLSX',
    ],
    standardsApplied: ['ABNT NBR ISO 19650', 'ABNT NBR 8800'],
    summary:
      'Projeto executivo de fundações profundas, pórticos e treliças metálicas de grande vão para centro logístico industrial de 8.160 m², integrado à rede de drenagem pluvial e elétrica industrial.',
    clashesResolved: 89,
    clashBefore:
      '89 conflitos potenciais entre banzos inferiores das treliças metálicas, eletrocalhas de média tensão e coletores pluviais sifonados.',
    clashAfter:
      'Coordenação altimétrica precisa sob os banzos com suportação compartilhada validada em IFC antes da fabricação das peças metálicas.',
    bimPreset: 'galpao',
    privacyStatus: 'Anonimizado',
    imageUrl: '/images/case_galpao_industrial_1795568454723.jpg',
    displayOrder: 2,
    featured: true,
    published: true,
  },
  {
    id: 'centro-educacional-integrado',
    title: 'Centro Educacional Integrado',
    slug: 'centro-educacional-integrado',
    typology: 'Educacional',
    areaSqm: 5591,
    lod: 'LOD 350',
    macroCategory: 'Instalações Prediais (MEP)',
    disciplines: [
      'Concreto Armado',
      'Alvenaria Estrutural',
      'Água Fria/Quente',
      'Esgoto',
      'Drenagem Pluvial',
      'Reuso',
      'Elétrica',
      'VDI/Telecom',
      'Gás GLP',
      'HVAC',
    ],
    softwares: ['Autodesk Revit', 'TQS', 'AltoQi Builder'],
    deliverables: [
      '.RVT (Revit Nativo)',
      '.IFC (OpenBIM)',
      '.DWG (AutoCAD)',
      'Pranchas .PDF',
      'Memoriais de Cálculo',
      'Planilhas .XLSX',
    ],
    standardsApplied: ['ABNT NBR ISO 19650', 'ABNT NBR 16636', 'ABNT NBR 5626'],
    summary:
      'Engenharia completa de instalações prediais e estrutura mista para campus educacional de 5.591 m², incluindo sistema de reuso de águas pluviais, central de gás GLP e climatização setorizada.',
    clashesResolved: 118,
    clashBefore:
      '118 colisões mapeadas em corredores de circulação com cruzamento denso de eletrocalhas VDI, tubulação de reuso e redes de esgoto.',
    clashAfter:
      'Zoneamento rigoroso por faixas de altura no entreforro (MEP layering), mantendo pé-direito livre de projeto em 100% das salas de aula.',
    bimPreset: 'educacional',
    privacyStatus: 'Autorização Expressa',
    imageUrl: '/images/case_centro_educacional_1795568454171.jpg',
    displayOrder: 3,
    featured: true,
    published: true,
  },
  {
    id: 'torre-residencial-alto-padrao',
    title: 'Edifício Residencial Alto Padrão',
    slug: 'torre-residencial-alto-padrao',
    typology: 'Residencial',
    areaSqm: 4280,
    lod: 'LOD 300',
    macroCategory: 'Estruturas',
    disciplines: [
      'Concreto Armado',
      'Fundações',
      'Água Fria/Quente',
      'Esgoto',
      'Gás GLP',
      'Piscinas',
    ],
    softwares: ['TQS', 'AltoQi Builder', 'Autodesk Revit'],
    deliverables: [
      '.RVT (Revit Nativo)',
      '.IFC (OpenBIM)',
      '.DWG (AutoCAD)',
      'Pranchas .PDF',
      'Memoriais de Cálculo',
    ],
    standardsApplied: ['ABNT NBR 6118', 'ABNT NBR 16636'],
    summary:
      'Cálculo estrutural com grandes balanços em concreto armado e projetos hidrossanitários completos, incluindo infraestrutura de piscinas aquecidas e rede de gás GLP para torre residencial.',
    clashesResolved: 64,
    clashBefore:
      '64 interferências em prumadas hidráulicas de suítes e travessias de vigas invertidas na área de lazer e piscina elevada.',
    clashAfter:
      'Otimização de shafts visitáveis e detalhamento de passagens em TQS/Revit, preservando a estética limpa das lajes em balanço.',
    bimPreset: 'residencial',
    privacyStatus: 'Anonimizado',
    imageUrl: '/images/case_residencial_alto_padrao_1795568455281.jpg',
    displayOrder: 4,
    featured: false,
    published: true,
  },
  {
    id: 'complexo-modular-pre-moldado-madeira',
    title: 'Pavilhão Corporativo Pré-moldado & Madeira',
    slug: 'complexo-modular-pre-moldado-madeira',
    typology: 'Industrial',
    areaSqm: 3450,
    lod: 'LOD 300',
    macroCategory: 'Estruturas',
    disciplines: [
      'Pré-moldados',
      'Madeira',
      'Drenagem Pluvial',
      'Reuso',
      'Elétrica',
    ],
    softwares: ['Autodesk Revit', 'TQS', 'AltoQi Builder'],
    deliverables: [
      '.RVT (Revit Nativo)',
      '.IFC (OpenBIM)',
      '.DWG (AutoCAD)',
      'Pranchas .PDF',
      'Planilhas .XLSX',
    ],
    standardsApplied: ['ABNT NBR ISO 19650', 'ABNT NBR 5410'],
    summary:
      'Desenvolvimento de solução híbrida com pilares pré-moldados de concreto e vigas de madeira laminada colada (MLC), integrada ao aproveitamento pluvial e iluminação técnica industrial.',
    clashesResolved: 41,
    clashBefore:
      '41 interferências entre insertos metálicos de ligação pré-moldado/madeira e descidas de drenagem pluvial embutidas.',
    clashAfter:
      'Compatibilização antecipada dos consoles e nichos de drenagem com precisão milimétrica para montagem seca em canteiro.',
    bimPreset: 'galpao',
    privacyStatus: 'Anonimizado',
    imageUrl: '/images/hero_bim_coordination_1795568452722.jpg',
    displayOrder: 5,
    featured: false,
    published: true,
  },
];

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'depoimento-rafael-mendes',
    authorName: 'Arq. Rafael Mendes',
    role: 'Sócio-Diretor de Arquitetura',
    company: 'Mendes & Viana Arquitetura Corporativa',
    projectContext: 'Edifício Comercial · 6.400 m² · White-Label',
    quote:
      'Antes da parceria com a PDN Projetos, perdíamos semanas revisando interferências entre projetos complementares terceirizados. Com a entrega em LOD 350 e carimbo 100% configurado na nossa identidade, apresentamos os executivos diretamente ao incorporador sem nenhum retrabalho de compatibilização.',
    slaOutcome: '100% das pranchas entregues dentro do SLA de 18 dias úteis',
    published: true,
  },
  {
    id: 'depoimento-camila-nogueira',
    authorName: 'Eng. Camila Nogueira',
    role: 'Coordenadora de Engenharia e Obras',
    company: 'Construtora Planalto Sul',
    projectContext: 'Complexo Educacional · 5.591 m² · BIM Federado',
    quote:
      'A precisão dos modelos OpenBIM (.IFC) integrados com as planilhas quantitativas em .XLSX reduziu em mais de 90% as solicitações de esclarecimento (RFIs) no canteiro. Os cortes e furos em vigas já chegaram validados pelo cálculo estrutural.',
    slaOutcome: 'Zero aditivos por conflito entre estrutura e instalações MEP',
    published: true,
  },
  {
    id: 'depoimento-henrique-albuquerque',
    authorName: 'Arq. Henrique Albuquerque',
    role: 'Gerente de Projetos B2B',
    company: 'Estúdio Eixo Urbano',
    projectContext: 'Galpões & Varejo · 8.160 m² · NDA Ativo',
    quote:
      'O sigilo contratual via NDA e o suporte técnico direto com o Eng. Philipy Dias Nascimento nos deram total segurança para terceirizar toda a frente de estruturas e instalações mantendo nossa autoria preservada junto aos clientes corporativos.',
    slaOutcome: 'Parceria contínua em 7 empreendimentos consecutivos',
    published: true,
  },
];
