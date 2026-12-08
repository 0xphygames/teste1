# Referência de Campos Administrativos (`PDN-SISTEMA-CORE` — `apps/editor-pdn`)

Não transportar `app/admin/page.tsx` como módulo autônomo. Incorporar apenas às telas já existentes no `PDN-SISTEMA-CORE` (`https://beige-fox-906027.hostingersite.com`), respeitando os gates de aprovação:

## 1. Editor de Portfólio existente no Core (`#457` / PR #461 + PR #462)
A ordenação pública já usa a coluna **`portfolio_projects.sort_order`** existente no Core (não criar `displayOrder` em `editor_props`).

Campos técnicos em `portfolio_projects.editor_props` (JSONB) **expostos pela whitelist da PR #462** (14 chaves técnicas + 7 chaves visuais legadas):
- `typology`: `'Residencial' | 'Comercial/Empresarial' | 'Industrial' | 'Educacional'`
- `lod`: `'LOD 300' | 'LOD 350'`
- `macroCategory`: `'Estruturas' | 'Instalações Prediais (MEP)' | 'Compatibilização BIM'`
- `disciplines`: lista múltipla (reutilizando taxonomia única do Core)
- `softwares`: lista múltipla (`Autodesk Revit`, `TQS`, `AltoQi Builder`, `Navisworks Manage`, `Tekla Structures`, `Eberick`)
- `deliverables`: lista múltipla (`'.RVT'`, `'.IFC'`, `'.DWG'`, `'Pranchas .PDF'`, `'Memoriais'`, `'Planilhas .XLSX'`)
- `standardsApplied`: ex. `['ABNT NBR ISO 19650', 'ABNT NBR 16636']`
- `summary`: resumo técnico público (fallback para `portfolio_projects.description` em projetos legados)
- `clashesResolved`, `clashBefore`, `clashAfter`: inteiros (`>= 0`) conforme PR #461 e PR #464 (manter como inteiro; qualquer mudança para texto descritivo depende de autorização expressa no Gate 2)
- `clashBeforeImageUrl`, `clashAfterImageUrl`: opcionais via gerenciador de mídia existente no Core
- `bimPreset`: `'empresarial' | 'galpao' | 'educacional' | 'residencial'`

Campos **internos/admin-only** (NUNCA expostos para `anon` nem retornados em `get_published_site_snapshot`):
- `privacyStatus`: `'Anonimizado' | 'Autorização Expressa'` (governança interna; filtrado pela whitelist da PR #462)
- `clientAuthorizationRecorded`: boolean (usado pela trava de publicação no editor e trigger de publicação `20261125100000`; filtrado pela whitelist da PR #462)
- Colunas restritas pela migration `20261124100000`: `client`, `value_brl`, `duration_months`, `roi_percent`, `esg_co2_tons` (permanecem somente no admin autenticado do Core)

## 2. Gestão de Leads & Anexos (`#455`, `#261`) — Trilha Comercial Separada
Integrar ao painel comercial já existente no Core usando a **autorização comercial já existente no servidor** (não misturar com `P2` / RBAC de 3 níveis):
- Exibir lista de anexos do lead vinculados ao bucket privado `lead_anexos`
- Mostrar distintamente o estado de segurança: `PENDING_SCAN`, `QUARENTENA`, `APROVADO`, `RECUSADO`
- Botões de revisão humana (`Aprovar para Download` / `Manter em Quarentena` / `Recusar`) exigindo justificativa, gravando auditoria e bloqueando download enquanto não estiver `APROVADO`
- Alerta visual para leads com anexos em `PENDING_SCAN` ou `QUARENTENA` há mais de 2 dias úteis

## 3. Depoimentos & Garantias (`#459`) — STATUS DE GOVERNANÇA
- **Depoimentos** (`CoreTestimonialRecord`): trilha futura após Gates 1-3 de Portfólio (`authorName`, `role`, `company`, `projectContext`, `quote`, `slaOutcome`, `avatarOrLogoUrl`, `rating`, `authorizationVerified`, `published`, `displayOrder`).
- **Garantias institucionais** (`CoreInstitutionalGuarantee`): **BLOQUEADO** até aprovação explícita de Fase 0 / Fase 1 e evidência jurídica. Não incluir em PRs de Portfólio.
