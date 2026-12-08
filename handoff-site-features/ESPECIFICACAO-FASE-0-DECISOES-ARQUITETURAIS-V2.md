# ESPECIFICAÇÃO — FASE 0: DECISÕES ARQUITETURAIS (v2)

> **STATUS: CÓPIA DE HANDOFF PENDENTE DE SINCRONIZAÇÃO COM A FONTE OFICIAL (`C:\Users\Philipy\AppData\Local\Temp\especificacao-fases\`) — FASE 0 E FASE 1 NÃO APROVADAS / IMPLEMENTAÇÃO BLOQUEADA.**
>
> **Hierarquia documental:** a fonte oficial de revisão com os documentos vivos (`REVISAO-V2-EVIDENCIAS-CORE.md`, `P2-REVISAO-AUTORIZACAO.md`) reside em `C:\Users\Philipy\AppData\Local\Temp\especificacao-fases\`. Este arquivo em `handoff-site-features/` atua apenas como cópia de referência até sincronização e conferência cruzada (ZIP consolidado ainda não disponibilizado).
>
> **Restrições atendidas:** nenhum código alterado, nenhuma migration SQL gerada/executada, nenhum arquivo do Core/T1/Firebase modificado, pacote `handoff/` (`lead_anexos`) preservado isolado.
>
> **Limite de evidência deste ambiente:** este workspace não possui acesso aos repositórios locais `PDN-SISTEMA-CORE` e `PDN-SITE-TENANTS1`, à pasta local `C:\Users\Philipy\AppData\Local\Temp\especificacao-fases\` nem ao arquivo integral da especificação v4 de anexos. Pontos que dependem de inspeção ou sincronização local estão marcados explicitamente como pendentes.

---

## 1. Correções Obrigatórias Incorporadas na v2

### 1.1 Auditoria Append-Only Imutável (`site_feature_audit_log`)
- **Mecanismo obrigatório:** trigger `BEFORE UPDATE OR DELETE` no PostgreSQL lançando exceção (`RAISE EXCEPTION`) impedindo qualquer alteração ou remoção de histórico, seguindo o padrão adotado na especificação v4 de `lead_anexos`.
- **Privilégios (grants):** `REVOKE UPDATE, DELETE, TRUNCATE` explícito para `anon`, `authenticated` e papéis de aplicação; permitir exclusivamente `INSERT` via rotina controlada no servidor / trigger e `SELECT` restrito por `site_id` e permissão administrativa.
- **Testes obrigatórios de imutabilidade:** tentativa de `UPDATE` e `DELETE` na tabela de auditoria tanto via `authenticated` (mesmo admin do `site_id`) quanto via role de aplicação deve falhar no banco.

### 1.2 Feature Flags com Enforcement Server-Side por Requisição
- **Regra absoluta:** toda rota protegida ou de entrada pública no Core (`POST /api/leads`, emissão de intenção/URL assinada em `lead_anexos`, leitura de snapshot) deve consultar o estado vigente da flag **diretamente no Supabase, no servidor, durante cada requisição**.
- **Proibição:** nunca confiar em flags enviadas no body/header/query pelo cliente (`PDN-SITE-TENANTS1` ou navegador).
- **Comportamento quando desabilitada:** retornar erro explícito (`403` ou `409` com código funcional, ex. `FEATURE_DISABLED`) antes de criar lead, emitir URL assinada ou gravar registro.

### 1.3 Arquitetura Definitiva de Configurações (Decisão Única — Sem Alternativas em Aberto)
- **Decisão arquitetural definida:** **Tabela relacional dedicada por `site_id` (`site_public_settings`) vinculada à entidade de sites existente no Core, com snapshot derivado exposto pelo `get_published_site_snapshot(site_id)`**.
- **Justificativa:**
  1. Evita acoplar feature flags operacionais (que exigem leitura rápida no servidor por requisição e enforcement de segurança em rotas de API) dentro de JSONB livre do editor visual de páginas.
  2. Garante tipagem forte (`boolean NOT NULL`, `published_version integer`, `CHECK` no enum de preset 3D) e índices diretos por `site_id` para verificação server-side de baixa latência.
  3. Permite evoluir o ciclo de publicação de copy/flags sem risco de quebrar layouts ou blocos visuais pré-existentes no editor de sites.
- **Consequências registradas para o Core:**
  - O editor de sites existente no Core passa a ler/editar os campos tipados de `site_public_settings` em sua interface administrativa já existente (sem criar um segundo painel).
  - As rotas de backend (`/api/leads`, endpoints de `lead_anexos`, montador de `get_published_site_snapshot`) passam a depender de uma consulta única a `site_public_settings` por `site_id`.
  - Exige migration própria (somente após aprovação futura) e rollback sem perda de dados das tabelas comerciais preexistentes.
- **Consequências registradas para o T1 (`PDN-SITE-TENANTS1`):**
  - O T1 **não** consulta `site_public_settings` diretamente e **não** aplica lógica própria de feature flag; apenas renderiza o que vier autorizado no payload de `get_published_site_snapshot`.
  - Quando uma seção estiver desativada (`false`), o snapshot omite os dados sensíveis/conteúdos daquela seção e o T1 não exibe o bloco correspondente.
- **Condição de verificação local:** o Claude-Core precisa confirmar apenas se o identificador primário da tabela de sites do Core é `site_id (uuid)` compatível com essa FK.

### 1.4 Whitelist Estrita do Snapshot Público de Features
- Quando `show_public_roadmap = true` e `visible_on_public_site = true`, o snapshot público (`get_published_site_snapshot`) pode expor **exclusivamente**:
  - `title`
  - `summary`
  - `status`
- **`acceptance_criteria` é dado estritamente interno** (nunca selecionado, serializado ou retornado no snapshot público). Também ficam fora do snapshot público: `priority`, `release_tag`, `created_by`, `updated_by`, `slug` interno, `site_id` administrativo e logs de auditoria.

### 1.5 Mapeamento Prévio de Papéis e Escopos
- **Bloqueio preventivo:** não é permitido presumir que `commercial.manage` ou a permissão do editor de sites seja suficiente para alterar feature flags de segurança (como `enable_quote_attachments` ou `show_quote_wizard`), publicar textos ou editar o roadmap.
- O Claude-Core deve inspecionar os papéis/escopos reais do `PDN-SISTEMA-CORE` antes da definição final da policy de edição.

---

## 2. Matriz de Permissões e Responsabilidades (Core × T1)

| Ação / Recurso | Visitante (`anon`) | T1 (`PDN-SITE-TENANTS1` Server/Client) | Equipe Comercial (`commercial.manage` — a confirmar) | Admin Editorial / Dono do Site (a mapear no Core) | Servidor Core (Service Role / Rota Protegida) |
|---|---|---|---|---|---|
| Ler snapshot público publicado | Sim (via site T1) | Sim (consome `get_published_site_snapshot`) | Sim | Sim | Sim |
| Ver `acceptance_criteria`, `priority`, roadmap interno | **Não** | **Não** | Somente se papel mapeado permitir | Sim (escopado por `site_id`) | Sim |
| Alterar feature flags (`enable_quote_attachments`, etc.) | **Não** | **Não** | **Pendente de mapeamento** (não presumir) | Sim (a confirmar escopo exato) | Valida permissão antes de gravar |
| Publicar alterações e incrementar `published_version` | **Não** | **Não** | **Pendente de mapeamento** | Sim (a confirmar escopo exato) | Grava snapshot + auditoria |
| Ler `site_feature_audit_log` | **Não** | **Não** | Restrito por `site_id` e papel | Sim (somente `SELECT` por `site_id`) | Escrita exclusiva (`INSERT`) |
| Alterar/Excluir `site_feature_audit_log` | **Proibido (RLS + Trigger + Grant)** | **Proibido** | **Proibido** | **Proibido** | **Proibido (trigger bloqueia)** |
| Validar flags antes de criar lead / aceitar anexo | N/A | **Não decide sozinho** (apenas UI) | N/A | N/A | **Obrigatório por requisição no Supabase** |

---

## 3. Matriz de Exposição Pública × Dados Internos

| Campo / Dado | Origem | Exposto no Snapshot Público (`T1`)? | Regra de Exposição / Proteção |
|---|---|---|---|
| `title`, `summary`, `status` (feature) | `site_features_roadmap` | **Sim (condicional)** | Somente se `show_public_roadmap = true` E `visible_on_public_site = true` |
| `acceptance_criteria` | `site_features_roadmap` | **NUNCA** | Estritamente interno; omitido na projeção SQL/RPC do snapshot |
| `priority`, `release_tag`, `display_order` interno | `site_features_roadmap` | **NUNCA** | Estritamente interno ao planejamento no Core |
| `created_by`, `updated_by`, `actor_user_id` | Roadmap / Auditoria | **NUNCA** | PII / identificador operacional interno |
| `hero_kicker`, `hero_title`, `hero_subtitle`, CTAs, `legal_banner_text` | `site_public_settings` | **Sim** | Somente versão publicada do `site_id` |
| Flags booleanas de visualização (`show_portfolio`, `show_bim_viewer_3d`, etc.) | `site_public_settings` | **Sim (somente boolean público)** | Usadas no T1 para layout; conteúdo das seções desligadas é omitido no Core |
| `site_feature_audit_log` (snapshots anterior/novo, `reason`) | Auditoria | **NUNCA** | Acesso bloqueado a `anon`; somente leitura admin por `site_id` |
| `DEFAULT_GUARANTEES` (seeds do protótipo AI Studio) | Protótipo | **NUNCA migrar como válidas** | Garantias exigem comprovação documental real no Core antes de publicação |

---

## 4. Comparação com Especificação v4 de Anexos e Contratos Atuais do Core

| Eixo de Comparação | Especificação v4 (`lead_anexos` / `handoff/`) | Especificação v2 (`Site & Features`) | Situação / Incompatibilidade Detectada |
|---|---|---|---|
| **Identificador de isolamento** | `site_id` | `site_id` | **Compatível** (alinhado após ajuste `tenant_id` → `site_id`). |
| **Escrita sensível / auditoria** | Exclusiva via servidor + auditoria append-only (`trigger` + `REVOKE UPDATE/DELETE`) | Exclusiva via servidor + `site_feature_audit_log` (`trigger` + `REVOKE UPDATE/DELETE`) | **Compatível** (padrão unificado). |
| **Controle de anexos (`enable_quote_attachments`)** | `lead_anexos` v4 define intenção, URL assinada, confirmação e estados `PENDING_SCAN`, `QUARENTENA`, `APROVADO`, `RECUSADO` | Flag `enable_quote_attachments` permite desligar novos envios de anexos pelo site | **Ponto de acoplamento obrigatório:** a rota de intenção/confirmação da v4 precisa consultar `site_public_settings.enable_quote_attachments` no servidor; se `false`, rejeitar antes de emitir URL assinada, **sem bloquear** revisão/auditoria de anexos já enviados. |
| **Controle de leads (`show_quote_wizard`)** | `leads-store.ts` e criação de lead no Core | Flag `show_quote_wizard` controla abertura de novas solicitações | **Ponto de acoplamento:** se `false`, rota pública de criação de lead deve recusar; leads existentes continuam acessíveis no painel comercial. |
| **Papéis e escopos do Core** | Usa `commercial.manage` confirmado para revisão humana de anexos | Ainda exige mapeamento dos papéis existentes para edição de flags e roadmap | **Incompatibilidade potencial / Pendente:** não reutilizar `commercial.manage` automaticamente para flags/roadmap sem confirmar a matriz de permissões real do Core. |
| **Contratos `site-features-contract.ts` (rascunho anterior)** | Usa `SiteFeatureRoadmapRecord` / `SitePublicSettingsRecord` | v2 restringe snapshot público a `{ title, summary, status }` e exige histórico imutável com trigger | **Ajuste necessário antes de qualquer implementação:** separar claramente tipo interno (`SiteFeatureRoadmapRecord`) do tipo público de snapshot (`PublicRoadmapSnapshotItem` com apenas `title`, `summary`, `status`), e alinhar `siteId` no lugar de `tenantId`. |
| **Comparação literal com texto integral da v4 e schema real do Core** | Documento integral está no ambiente local do Claude-Core | Este ambiente não tem acesso ao repo local `PDN-SISTEMA-CORE` | **Bloqueado neste workspace:** requer execução pelo **Claude-Core** localmente. |

---

## 5. Registro de Decisões Pendentes (Estado Pós-Auditoria `origin/main`)

1. **P2 — [PENDENTE — `D2.2`–`D2.6`, `D2.4` E VERIFICAÇÃO EM PRODUÇÃO] (`E2/E3`, `E7`):** **D2.1** foi reportada como aprovada arquiteturalmente na sessão local (sem alterar código, seed ou policy até conclusão do inventário). Permanecem pendentes: (a) revisão individual de `D2.2`, `D2.3`, `D2.4` (remoção de `INITIAL_ADMIN_EMAIL` / `00015` / `isAdminUser()` no Core), `D2.5` e `D2.6`; (b) confirmação de vínculos atuais e `role_permissions` (`organization_admin`); e (c) inventário vigente em `pg_policies`.
2. **P4 — [PENDENTE — INSPEÇÃO INTEGRAL V4] (`E10`):** Embora nenhuma colisão tenha sido identificada preliminarmente, permanece pendente a comparação integral campo a campo e regra a regra com a especificação v4 completa de `lead_anexos` no repositório local.
3. **P6 — [PENDENTE — CONFIRMAÇÃO FORMAL CORE × T1] (`E7`, `E8`):** Confirmar formalmente na Fase 0 que telas administrativas de garantias e features, regras de negócio, permissões e persistência ficam centralizadas no Core (desenvolvimento novo em `origin/main`), cabendo ao T1 apenas a interface pública e o consumo dos contratos do Core, sem duplicação de regras administrativas.
4. **P7 — [AGUARDANDO AUTORIZAÇÃO — `SELECT` SOMENTE LEITURA EM PRODUÇÃO] (`E11` / `P2-MATRIZ-IMPACTO` / `D2.4`):** Consulta exclusivamente `SELECT` (transação `READ ONLY`, sem expor PII) em `pg_policies`, `organization_memberships`, `site_memberships`, `membership_permission_overrides`, `role_permissions` e `auth.users` (apenas agregados/flags, sem e-mails ou dados pessoais no relatório).
5. **P8 — [PENDENTE — FORMALIZAÇÃO FAIL-CLOSED E CONTINGÊNCIA] (`E9`):** Formalizar a adoção de **fail-closed** para criação pública de orçamentos quando o Redis estiver indisponível, com plano completo de contingência antes de qualquer implementação (fallback no Postgres, limites de concorrência, resposta HTTP, monitoramento/recuperação e impacto na captação de leads).
6. **[PENDENTE — DECISÃO DE PRODUTO / INFRAESTRUTURA]:** Confirmar defaults de `show_public_roadmap` (`false` em produção), valores elegíveis de `status` no snapshot público e disponibilidade de ambiente Supabase de homologação isolado.

---

## 6. Parecer Técnico Classificado (Por Item)

> **STATUS DA FASE 0: APROVAÇÃO FORMAL PENDENTE — NENHUMA IMPLEMENTAÇÃO, MIGRATION OU ALTERAÇÃO EM CORE, T1, SUPABASE OU FIREBASE ESTÁ AUTORIZADA.**

| Item | Classificação | Justificativa Objetiva |
|---|---|---|
| Arquitetura única (`site_public_settings` por `site_id` + snapshot derivado) | **Aprovado tecnicamente** | Elimina ambiguidade, separa flags operacionais de JSONB visual e garante leitura rápida no servidor. |
| Auditoria append-only (`trigger` + `REVOKE` + testes de imutabilidade) | **Aprovado tecnicamente** | Alinhado ao padrão da especificação v4 de anexos. |
| Enforcement server-side das feature flags por requisição no Supabase | **Aprovado tecnicamente** | Bloqueia bypass de cliente; dependente apenas de integração com rotas reais do Core. |
| Restrição do snapshot público a `{ title, summary, status }` (ocultando `acceptance_criteria`) | **Aprovado tecnicamente** | Garante que critérios internos, prioridades e metadados operacionais nunca vazem ao T1/visitante. |
| Regra de não migrar `DEFAULT_GUARANTEES` como comprovadas (`E8`) | **Aprovado tecnicamente** | Mantém integridade jurídica; garantias e features no Core serão desenvolvimento novo. |
| Separação Core × T1 sem duplicação de regras administrativas (`P6`) | **Aprovado tecnicamente / Aguardando confirmação formal** | Core concentra admin/regras/persistência; T1 consome contratos públicos. |
| Modelo de permissões em 3 níveis / fonte única RBAC (`P2`: `D2.1`–`D2.6`) | **Pendente de decisão e confirmação em teste** | Direção de fonte única RBAC alinhada; falta decisão de `D2.1`–`D2.6`, inventário RLS de `has_site_permission()` e validação de `organization_admin` em `role_permissions`. |
| Política `fail-closed` + contingência de rate limit para orçamentos (`P8`) | **Pendente de decisão** | Recomendação por `fail-closed` definida; exige especificação completa da contingência antes de implementar. |
| Comparação integral com especificação v4 de `lead_anexos` (`P4`) | **Pendente de verificação** | Sem colisão preliminar (`E10`), mas comparação integral continua obrigatória. |
| Verificação de `DELETE` em produção via `pg_policies` (`P7`) | **Pendente de verificação** | Exige autorização explícita para `SELECT` somente leitura em produção (`E11`). |
| Execução de migrations / criação de branches / implementação Core e T1 | **Bloqueado** | Aguardando conclusão da consolidação da Fase 0, aprovação formal e portões das Fases seguintes. |

---

## 6.1 Evidências de `origin/main` e Revisão Consolidada de P2, P6 e P8

### 6.1.1 Quadro Consolidado de Evidências (`origin/main`)

| Evidência | Situação / Parecer | Impacto na Fase 0 |
|---|---|---|
| **E4 — Rate limit no PR #451** | **Resolvido** | Divergência anterior decorria de comparação com branch desatualizado; em `origin/main` o rate limit já existe. |
| **E9 — Redis fail-open** | **Decisão necessária (`P8`)** | Exige transição arquitetural para `fail-closed` na criação pública de orçamentos com contingência formalizada. |
| **E2/E3 — Divergência de permissões** | **Mapeado no histórico de migrations (`P2`)** | Identificados helpers no Core (`is_admin()`, `is_group_admin()`, `editor_can()`, `has_site_permission()`, `can_manage_commercial()`) com impacto atual em 6 tabelas comerciais; matriz completa depende de `SELECT` em `pg_policies`. |
| **E7 — E-mail fixo e `isAdminUser()` no Core (corrigido)** | **Remoção pendente (`D2.4`)** | **Correção:** os 21 arquivos com `isAdminUser()` pertencem ao **Core** (não apenas ao T1), incluindo `INITIAL_ADMIN_EMAIL` em `apps/site-pdn/src/lib/admin-access.ts`, `apps/editor-pdn/src/lib/admin-access.ts` e seed por e-mail na migration `00015`. |
| **E8 — Garantias e features inexistentes em `origin/main`** | **Desenvolvimento novo** | Módulos de garantias e roadmap/features serão construídos do zero no Core, com comprovação jurídica real para garantias. |
| **E10 — Anexos v4** | **Sem colisão identificada (`P4` pendente)** | Nenhum conflito imediato detectado, mantendo-se obrigatória a comparação integral em `P4`. |
| **E11 — `DELETE` e estado vigente em produção** | **Verificação pendente (`P7`)** | Histórico de migrations pode não refletir substituições posteriores; exige `SELECT` autorizado em `pg_policies` de produção. |

### 6.1.2 Revisão Consolidada — P2 (Matriz de Impacto, D2.1, D2.4 e Rastreabilidade)

*(Cópia de referência baseada exclusivamente nos achados reportados em conversa sobre `P2-REVISAO-AUTORIZACAO.md` e `P2-MATRIZ-IMPACTO.md`; conteúdo detalhado de `D2.2`, `D2.3`, `D2.5` e `D2.6` aguarda sincronização com a fonte oficial `C:\Users\Philipy\AppData\Local\Temp\especificacao-fases\`.)*

- **Impacto já existente em produção/código atual:**
  - As tabelas comerciais `leads`, `lead_interactions`, `quotes`, `quote_items`, `proposals` e `public_proposals` possuem escrita controlada por **`can_manage_commercial`**, que passa por `has_site_permission()` → `is_group_admin()`.
  - Na prática, administradores de organização **já escrevem hoje** nessas tabelas comerciais em qualquer site.
- **Inventário atual corrigido (Core + T1):**
  - `is_admin()` (Core): bypass por metadado (129 usos nas migrations).
  - `is_group_admin()` (Core): papéis de organização e metadado (54 usos).
  - `editor_can()` (Core): permissões por papel (74 usos).
  - `has_site_permission()` (Core): modelo mais completo, com negação explícita (70 usos), **porém inicia chamando `is_group_admin()`**, herdando o bypass organizacional.
  - `can_manage_commercial` (Core): controla escrita nas 6 tabelas comerciais via `has_site_permission()`.
  - `isAdminUser()` e `INITIAL_ADMIN_EMAIL` **no Core** *(corrigido — antes atribuído apenas ao T1)*: presentes em 21 arquivos do Core, explicitamente em `apps/site-pdn/src/lib/admin-access.ts`, `apps/editor-pdn/src/lib/admin-access.ts` e na migration `00015` (seed de admin por e-mail).
- **Conflito com a decisão #339:** o seed atual concede a `group_admin` e `organization_owner` todas as permissões, incluindo `commercial.manage`, reforçando o acesso comercial multi-site em desacordo com o princípio de menor privilégio.
- **Limite da varredura:** a matriz atual foi levantada a partir do histórico de migrations, não do estado vigente no banco. Policies podem ter sido substituídas posteriormente; a matriz completa exige consulta `SELECT` autorizada em `pg_policies` de produção (`P7`).
- **Ficha de Decisão — D2.1 *(APROVADA ARQUITETURALMENTE NA SESSÃO LOCAL — IMPLEMENTAÇÃO BLOQUEADA)*:**
  - **Situação atual:** `can_manage_commercial` → `has_site_permission()` → `is_group_admin()` e o seed `#339` permitem hoje que administradores de organização escrevam em `leads`, `lead_interactions`, `quotes`, `quote_items`, `proposals` e `public_proposals` de todos os sites.
  - **Decisão registrada:** restringir `commercial.manage` à concessão explícita por `site_id`; administradores de organização não recebem `commercial.manage` automaticamente.
  - **Bloqueio preservado:** nenhuma alteração em código, seed ou policy foi autorizada; execução futura continua condicionada ao inventário vigente (`pg_policies`), verificação de `role_permissions` (`organization_admin`), levantamento de usuários afetados e plano de regressão RLS.
- **Ficha de Decisão — D2.4 *(PROPOSTA — AGUARDANDO CONSULTA SOMENTE SELECT E APROVAÇÃO)*:**
  - **Situação atual:** e-mails fixos (`INITIAL_ADMIN_EMAIL`) e `isAdminUser()` existem no próprio **Core** (`apps/site-pdn/src/lib/admin-access.ts`, `apps/editor-pdn/src/lib/admin-access.ts` e migration `00015`, totalizando 21 arquivos com `isAdminUser()`).
  - **Recomendação:** remover os e-mails fixos do código e migrações, substituindo por controle RBAC/break-glass documentado.
  - **Impacto e evidência necessária:** o repositório não mostra quem está cadastrado hoje em produção com esses e-mails/papéis; exige consulta **somente `SELECT`** autorizada (sem expor PII no relatório) para mapear impacto real antes de decidir.
  - **Aprovação pendente:** **NÃO APROVADA**.

#### Rastreabilidade Obrigatória de P2 (Estado Atual)

| Item | Registro / Situação Atual | Documento / Origem |
|---|---|---|
| **E2/E3** | Divergência dos helpers + impacto atual em `can_manage_commercial` sobre 6 tabelas comerciais | `REVISAO-V2-EVIDENCIAS-CORE.md` / `P2-MATRIZ-IMPACTO.md` |
| **P2** | Helpers no Core (`is_admin`, `is_group_admin`, `editor_can`, `has_site_permission`, `can_manage_commercial`) + `isAdminUser()`/e-mail fixo em 21 arquivos do Core — **bloqueador ativo** | `P2-REVISAO-AUTORIZACAO.md` / `P2-MATRIZ-IMPACTO.md` |
| **D2.1** | **Aprovada arquiteturalmente** (restringir `commercial.manage` por `site_id`; zero alterações em código/seed/policy até inventário completo) | Sessão local / `P2-MATRIZ-IMPACTO.md` |
| **D2.4** | Remoção de e-mails fixos (`INITIAL_ADMIN_EMAIL`, `00015`, `isAdminUser()` no Core) condicionada a consulta `SELECT` sem PII — **não aprovada** | `P2-MATRIZ-IMPACTO.md` |
| **#339** | Conflito entre seed RBAC (concede todas permissões) e princípio de menor privilégio | Seed `#339` / `P2-REVISAO-AUTORIZACAO.md` |
| **RLS/RPC (`pg_policies`)** | Matriz atual veio de migrations; estado vigente real exige `SELECT` autorizado em `pg_policies` de produção | `P2-MATRIZ-IMPACTO.md` |
| **D2.2, D2.3, D2.5, D2.6** | **Aguardando envio para revisão individual** (após etapa `SELECT` ou envio pelo usuário) | `P2-REVISAO-AUTORIZACAO.md` (externo) |
| **Matriz `organization_admin`** | Não confirmada — incluir `role_permissions` na consulta `SELECT` em produção | `P2-REVISAO-AUTORIZACAO.md` |

### 6.1.3 Revisão Consolidada — P6 (Fronteira Core × T1 — Fonte Única de Verdade)

- **Responsabilidade exclusiva do `PDN-SISTEMA-CORE`:**
  - Telas administrativas de Garantias (com comprovação jurídica) e de Site & Features / Roadmap.
  - Todas as regras de negócio, validações de feature flags, controle de versão/publicação, auditoria append-only e persistência no Supabase.
  - Políticas de permissão e isolamento por `site_id`.
- **Responsabilidade exclusiva do `PDN-SITE-TENANTS1` (T1):**
  - Interface pública para o visitante e consumo dos contratos públicos disponibilizados pelo Core (ex.: `get_published_site_snapshot` e rotas públicas de captação).
  - **Zero** duplicação de telas administrativas, lógica de autorização ou regras de negócio do painel no T1.

### 6.1.4 Revisão Consolidada — P8 (Política `fail-closed` e Especificação de Contingência)

**Diretriz arquitetural:** a criação pública de orçamentos/leads deve operar em modo **`fail-closed`** quando o limitador primário em Redis estiver indisponível ou degradado — **condicionada** à especificação prévia de todos os seis itens de contingência abaixo antes de qualquer alteração de código:

1. **Comportamento quando o Redis estiver indisponível:** o endpoint não libera tráfego irrestrito (`fail-open`); aciona imediatamente o caminho de contingência controlado no servidor e registra evento de degradação.
2. **Alternativa de limitação no Postgres:** definir janela temporal, chave de contagem (ex.: IP hash / `site_id` / fingerprint sanitizado) e mecanismo leve de throttle/contagem no Postgres para absorver tráfego legítimo limitado durante falha do Redis, bloqueando excessos.
3. **Limites de concorrência:** estabelecer teto máximo de requisições simultâneas / taxa por minuto em contingência para proteger o banco principal contra exaustão de conexões.
4. **Resposta HTTP ao usuário:** quando bloqueado por proteção ou saturação da contingência, retornar resposta HTTP explícita (ex.: `429 Too Many Requests` ou `503 Service Unavailable` com `Retry-After` e mensagem orientativa clara para o cliente B2B), jamais falhar silenciosamente ou fingir envio concluído.
5. **Monitoramento e recuperação:** definir métricas/alertas operacionais de erro no Redis, ativação da contingência no Postgres, taxa de `429`/`503` e critério automático de retorno ao Redis após estabilização.
6. **Impacto na captação de leads:** documentar o volume máximo absorvido em modo degradado e o canal alternativo de contato exibido ao usuário para evitar indisponibilidade silenciosa do funil comercial.

### 6.1.5 Itens Explicitamente Mantidos como Pendentes (Sem Fechamento Nesta Consolidação)

- **P4 (Comparação integral da v4 de `lead_anexos`):** permanece **pendente** até auditoria completa documento a documento contra a especificação v4 oficial.
- **P7 (Políticas de `DELETE` em produção — `E11`):** permanece **pendente** até autorização explícita para executar `SELECT` somente leitura em `pg_policies` no ambiente de produção.

