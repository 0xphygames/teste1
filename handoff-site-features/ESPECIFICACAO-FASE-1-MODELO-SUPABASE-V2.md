# ESPECIFICAÇÃO — FASE 1: MODELO SUPABASE, RLS E CRITÉRIOS DE SEGURANÇA (v2)

> **STATUS: ESPECIFICAÇÃO CONCEITUAL v2 — EXCLUSIVAMENTE DOCUMENTAL (SEM SQL EXECUTÁVEL / SEM MIGRATIONS / NÃO APROVADA PARA IMPLEMENTAÇÃO).**
>
> As definições abaixo descrevem a estrutura lógica, invariantes de RLS, proteção de imutabilidade e plano de testes exigidos antes que qualquer migration venha a ser autorizada em etapa futura.

---

## 1. Estrutura Conceitual das Entidades por `site_id`

### 1.1 `site_public_settings` (Configurações e Feature Flags Definitivas)
- **Cardinalidade:** 1 registro por `site_id` (FK referenciando o identificador oficial de site do Core).
- **Atributos conceituais:**
  - Identificação e isolamento: `id`, `site_id` (único, `NOT NULL`).
  - Copy pública do Hero/aviso: `hero_kicker`, `hero_title`, `hero_subtitle`, `primary_cta_label`, `secondary_cta_label`, `legal_banner_text`, `default_bim_preset`.
  - Feature flags operacionais (booleanos `NOT NULL` com defaults seguros):
    - `show_portfolio`
    - `show_bim_viewer_3d`
    - `show_guarantees`
    - `show_testimonials`
    - `show_quote_wizard`
    - `enable_quote_attachments`
    - `show_public_roadmap` (`false` por padrão até aprovação explícita)
  - Controle de versão e publicação: `published_version`, `published_at`, `published_by`, `updated_at`.
- **Invariante de leitura no servidor:** toda API protegida do Core que dependa de flag (`enable_quote_attachments`, `show_quote_wizard`) lê o valor diretamente de `site_public_settings` por `site_id` no servidor em tempo de requisição.

### 1.2 `site_features_roadmap` (Planejamento Interno de Funcionalidades)
- **Cardinalidade:** N registros por `site_id`, chave única composta `(site_id, slug)`.
- **Atributos conceituais:**
  - `id`, `site_id` (`NOT NULL`), `slug`, `title`, `summary`.
  - Classificação: `category`, `status` (`ativo`, `em_homologacao`, `planejado`, `pausado`), `priority` (`alta`, `media`, `baixa`), `target_section`, `release_tag`.
  - Governança interna: `acceptance_criteria` (**estritamente interno** — proibido em qualquer projeção pública).
  - Controle de exibição pública: `visible_on_public_site` (`boolean NOT NULL DEFAULT false`), `display_order`.
  - Rastreabilidade: `created_by`, `updated_by`, `created_at`, `updated_at`.

### 1.3 `site_feature_audit_log` (Auditoria Append-Only Imutável)
- **Cardinalidade:** N registros append-only por `site_id`.
- **Atributos conceituais:**
  - `id`, `site_id` (`NOT NULL`), `entity_type`, `entity_id`, `action` (`CREATE`, `UPDATE`, `PUBLISH`, `TOGGLE_FLAG`, `ARCHIVE`).
  - Rastreamento: `previous_snapshot` (`jsonb`), `next_snapshot` (`jsonb`), `changed_fields` (`text[]`), `reason`, `actor_user_id`, `created_at`.
- **Garantias obrigatórias de imutabilidade (mesmo padrão da v4 de anexos):**
  1. **Trigger de bloqueio:** trigger `BEFORE UPDATE OR DELETE` que interrompe qualquer modificação ou exclusão com erro explícito de integridade.
  2. **Revogação de grants:** revogação explícita de `UPDATE`, `DELETE` e `TRUNCATE` sobre `site_feature_audit_log` para `anon`, `authenticated` e roles de aplicação; `INSERT` permitido apenas pelo fluxo server-side/trigger autorizado.
  3. **Políticas RLS:** `RLS ENABLED` com ausência total de policies de `UPDATE` e `DELETE`; `SELECT` permitido somente a usuários autenticados autorizados do mesmo `site_id`.

---

## 2. Regras de Exposição no Snapshot Público (`get_published_site_snapshot`)

1. **Projeção fechada (Whitelist) para `site_features_roadmap`:**
   - Somente seleciona linhas onde `site_id = <target_site_id>` E `visible_on_public_site = true` E `settings.show_public_roadmap = true`.
   - Projeta **exclusivamente** os campos `{ title, summary, status }` ordenados por `display_order`.
   - **Proibição expressa:** `acceptance_criteria`, `priority`, `release_tag`, `created_by`, `updated_by` e `id` administrativo nunca compõem a saída da função/RPC pública.
2. **Projeção fechada para seções desativadas:**
   - Se `show_portfolio = false`, o snapshot retorna lista vazia/nula para portfólio.
   - Se `show_guarantees = false`, o snapshot omite garantias (e quando `true`, retorna apenas garantias com comprovação documental real registrada no Core).
   - Se `show_testimonials = false`, o snapshot omite depoimentos.
3. **Visitante (`anon`) sem acesso direto às tabelas:**
   - `anon` não recebe `SELECT` direto em `site_features_roadmap` nem em `site_feature_audit_log`. Todo consumo do `PDN-SITE-TENANTS1` ocorre via contrato publicado do snapshot.

---

## 3. Modelo de Permissões e Isolamento por `site_id` (P2 / E7)

- **Princípio de menor privilégio:** acesso administrativo exige verificação em banco de que o usuário pertence ao mesmo `site_id` (ou grupo) **e** possui papel, escopo e permissão para a operação solicitada, estruturados em **três níveis separados**:
  1. Administração geral do grupo.
  2. Administração comercial do tenant (`site_id`).
  3. Edição de conteúdo e configurações do site.
- **Proibições explícitas:** não ampliar `editor_can` indiscriminadamente para feature flags críticas ou fluxos comerciais, e **não transportar** listas fixas de e-mails nem `isAdminUser()` do T1 (`E7`).
- **Pendências bloqueantes antes da migration:** formalização de **P2** no Core, comparação integral da v4 (**P4**) e consulta `SELECT` autorizada em `pg_policies` de produção (**P7** / `E11`).

---

## 4. Critérios de Aceite e Plano de Testes de Segurança (Para Homologação Isolada)

Nenhum item desta especificação pode ser considerado homologado sem passar integralmente pelos testes abaixo em ambiente Supabase isolado:

### 4.1 Testes de Imutabilidade da Auditoria
1. Usuário `authenticated` (mesmo administrador do `site_id`) executa `UPDATE` em `site_feature_audit_log` → **deve falhar** (RLS + revogação de grant + trigger).
2. Usuário `authenticated` executa `DELETE` em `site_feature_audit_log` → **deve falhar**.
3. Role de serviço / conexão direta executa `UPDATE` ou `DELETE` em `site_feature_audit_log` → **deve falhar via trigger `BEFORE UPDATE OR DELETE`**.
4. Toda alteração de flag ou publicação em `site_public_settings` gera obrigatoriamente novo registro correspondente em `site_feature_audit_log` com `actor_user_id`, `previous_snapshot` e `next_snapshot`.

### 4.2 Testes de Feature Flags no Servidor e Rate Limit `fail-closed` (Anti-Bypass / P8)
5. Com `enable_quote_attachments = false` no banco, chamada direta `POST` à rota de intenção/URL assinada de `lead_anexos` (mesmo simulando payload/headers alterados no cliente) → **deve ser rejeitada pelo servidor (`FEATURE_DISABLED`)** antes de gerar URL assinada.
6. Com `show_quote_wizard = false` no banco, chamada direta `POST` à rota pública de criação de lead → **deve ser rejeitada pelo servidor (`FEATURE_DISABLED`)**.
7. Alteração da flag no Supabase reflete imediatamente na próxima requisição protegida (sem depender de cache de cliente).
8. Com Redis indisponível na criação pública de orçamento, a rota opera em modo **`fail-closed` com contingência no Postgres**: respeita os limites de concorrência/taxa definidos, retorna HTTP explícito (`429`/`503`) ao exceder ou saturar, emite evento de monitoramento e nunca falha silenciosamente.

### 4.3 Testes de Vazamento de Dados e Exposição Pública
9. Usuário `anon` consulta `get_published_site_snapshot` com `show_public_roadmap = true` → resposta contém exclusivamente `title`, `summary` e `status`; **zero ocorrência** de `acceptance_criteria`, `priority`, `release_tag` ou dados de autor.
10. Usuário `anon` tenta `SELECT` direto em `site_features_roadmap` ou `site_feature_audit_log` via PostgREST → **deve ser bloqueado (`401`/`403` ou 0 linhas por ausência de grant/policy)**.
11. Usuário autenticado do `site_id = A` tenta ler ou alterar `site_public_settings`, `site_features_roadmap` ou `site_feature_audit_log` do `site_id = B` → **deve falhar por isolamento RLS de `site_id`**.
12. Usuário de nível editorial (`editor_can`) ou comercial sem o escopo adequado tenta alternar `enable_quote_attachments` → **deve ser bloqueado no banco (RLS) e na rota server-side**.

