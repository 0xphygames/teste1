# Especificação Independente — Módulo "Site Público & Planejamento de Features"

> **STATUS: RASCUNHO PARA REVISÃO TÉCNICA INDEPENDENTE — NÃO APROVADO PARA IMPLEMENTAÇÃO.**
>
> Este pacote é **estritamente separado** da entrega de anexos comerciais (`lead_anexos` / `handoff/`) e **não contém nenhuma dependência de Firebase**. Destina-se exclusivamente à futura avaliação arquitetural para o `PDN-SISTEMA-CORE` (Supabase/PostgreSQL) e `PDN-SITE-TENANTS1`.

---

## 1. Escopo e Separação de Entregas

- **Entrega 1 (Independente, em revisão prévia):** `lead_anexos` + `leads.encerrado_em` + Portfólio/Garantias (`handoff/`).
- **Entrega 2 (Este documento):** Gestão de configurações ao vivo, feature flags com enforcement server-side e planejamento de roadmap por `site_id`.
- **Regra explícita sobre garantias:** Os 4 registros demonstrativos de `DEFAULT_GUARANTEES` presentes no protótipo AI Studio **não** podem ser migrados como comprovados ou publicados. No Core, garantias exigem comprovação documental e autorização formal registradas antes de publicação.

---

## 2. Modelo de Dados Proposto por `site_id` (Supabase / PostgreSQL)

### A. Configurações e Feature Flags do Site (`site_public_settings` ou extensão segura do editor de sites)
Chaveada por `site_id` (1 registro ativo por site/tenant, com controle de versão):
- `site_id` (`uuid`, FK para tabela de sites do Core, único)
- `hero_kicker`, `hero_title`, `hero_subtitle`, `primary_cta_label`, `secondary_cta_label`, `legal_banner_text`
- `default_bim_preset` (`'empresarial' | 'galpao' | 'educacional' | 'residencial'`)
- Feature flags operacionais:
  - `show_portfolio` (`boolean`)
  - `show_bim_viewer_3d` (`boolean`)
  - `show_guarantees` (`boolean`)
  - `show_testimonials` (`boolean`)
  - `show_quote_wizard` (`boolean`)
  - `enable_quote_attachments` (`boolean`)
  - `show_public_roadmap` (`boolean`)
- Controle de publicação e versionamento:
  - `published_version` (`integer`)
  - `published_at` (`timestamptz`)
  - `published_by` (`uuid`)
  - `updated_at` (`timestamptz`)

### B. Tabela de Planejamento de Funcionalidades (`site_features_roadmap`)
- `id` (`uuid`, PK)
- `site_id` (`uuid`, obrigatório — isolamento estrito por site)
- `slug` (`text`, único por `site_id`)
- `title` (`text`)
- `category` (`'Vitrine Pública' | 'Viewer 3D BIM' | 'Captação & Upload' | 'Governança & Compliance'`)
- `status` (`'ativo' | 'em_homologacao' | 'planejado' | 'pausado'`)
- `priority` (`'alta' | 'media' | 'baixa'`)
- `target_section` (`'hero' | 'portfolio' | 'visualizador-3d' | 'garantias' | 'orcamento'`)
- `release_tag` (`text`)
- `summary` (`text`)
- `acceptance_criteria` (`text` — obrigatório, mínimo operacional para aceite de homologação)
- `visible_on_public_site` (`boolean` — default `false`)
- `display_order` (`integer`)
- `created_by`, `updated_by`, `created_at`, `updated_at`

### C. Histórico de Alterações e Publicação (`site_feature_audit_log`)
Tabela append-only (sem `UPDATE` nem `DELETE` via RLS):
- `id` (`uuid`, PK)
- `site_id` (`uuid`)
- `entity_type` (`'site_public_settings' | 'site_features_roadmap'`)
- `entity_id` (`uuid`)
- `action` (`'CREATE' | 'UPDATE' | 'PUBLISH' | 'TOGGLE_FLAG' | 'ARCHIVE'`)
- `previous_snapshot` (`jsonb`)
- `next_snapshot` (`jsonb`)
- `changed_fields` (`text[]`)
- `reason` (`text`)
- `actor_user_id` (`uuid`)
- `created_at` (`timestamptz`)

---

## 3. RLS e Permissões Administrativas

1. **Isolamento por `site_id`:** todas as queries e policies devem validar pertencimento ao `site_id` do usuário autenticado usando os helpers oficiais do `PDN-SISTEMA-CORE`.
2. **Visitante (`anon`):**
   - Sem acesso direto às tabelas administrativas (`site_features_roadmap` interno e `site_feature_audit_log` bloqueados para `anon`).
   - Consumo público ocorre exclusivamente via snapshot publicado (`get_published_site_snapshot(site_id)`), expondo apenas flags públicas, textos aprovados e itens do roadmap com `visible_on_public_site = true` quando `show_public_roadmap = true`.
3. **Painel Administrativo:**
   - Exigir permissão administrativa/editorial verificada no banco para o mesmo `site_id` (a ser mapeada pelo Claude-Core com a permissão exata do editor de sites e/ou `commercial.manage` no Core).
   - Histórico (`site_feature_audit_log`) gravado em transação server-side ou trigger de banco, imutável para qualquer usuário.

---

## 4. Validação Server-Side Obrigatória das Feature Flags

Ocultar seção ou botão no `PDN-SITE-TENANTS1` **não substitui bloqueio no backend**. As rotas server-side do Core devem consultar o estado vigente para o `site_id` antes de processar requisições:

- **`show_quote_wizard = false`**: rota de criação de lead (`POST /api/leads` ou endpoint público equivalente) deve recusar novas aberturas com HTTP `403` / `409` (`FEATURE_DISABLED`).
- **`enable_quote_attachments = false`**: rotas de intenção de upload, emissão de URL assinada e confirmação de `lead_anexos` devem recusar a operação no servidor (`FEATURE_DISABLED`), mesmo que o visitante tente chamar a API diretamente.
- **`show_portfolio = false` / `show_guarantees = false` / `show_testimonials = false`**: `get_published_site_snapshot` deve omitir os respectivos blocos do payload público, evitando vazamento de dados de seções desativadas.

---

## 5. Integração com o Editor de Sites Existente

- Não criar um segundo painel ou editor paralelo no Core.
- Incorporar os toggles e campos de texto ao editor de sites já existente (reaproveitando o fluxo de rascunho/publicação de `get_published_site_snapshot`).
- Cada clique de **"Publicar Alterações"** incrementa `published_version`, registra entrada em `site_feature_audit_log` com snapshot anterior/novo e invalida o cache do snapshot consumido pelo `PDN-SITE-TENANTS1`.

---

## 6. Critérios Mínimos para Futura Aprovação (Quando Priorizado)

- [ ] Mapeamento das tabelas/colunas reais do editor de sites no `PDN-SISTEMA-CORE` pelo Claude-Core.
- [ ] Definição da permissão exata do Core para edição de flags vs. revisão comercial (`commercial.manage`).
- [ ] Migration SQL completa + RLS por `site_id` + script de rollback seguro.
- [ ] Testes de bypass (chamada direta à API com flag desativada no servidor) validados em homologação isolada.
