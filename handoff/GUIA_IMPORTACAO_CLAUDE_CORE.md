# Guia de Incorporação, Merge e Importação — `PDN-SISTEMA-CORE` & `PDN-SITE-TENANTS1`

Este pacote está **100% livre de Firebase** e alinhado à arquitetura real em produção:
- **`PDN-SISTEMA-CORE` (`apps/editor-pdn`):** Painel administrativo hospedado em `https://beige-fox-906027.hostingersite.com` (deploy automático via `main`). Não atende o domínio público `pdnprojetos.com.br`.
- **`PDN-SITE-TENANTS1` (`T1`):** Site público real hospedado em `https://pdnprojetos.com.br` (`/portfolio`, resolução por host para slug `pdn-projetos`), consumindo `public.get_published_site_snapshot(p_site_slug)`.
- **Supabase Produção (`edagotuvgrqeynjotafb`):** Migrations `20261124100000` (revoga `anon` em colunas comerciais) e `20261125100000` (triggers de publicação) já aplicadas; `private.portfolio_snapshot_payload` ainda está **SEM_WHITELIST** até a execução do Gate 1 (PR #462).

---

## 1. Estrutura do Pacote (`/handoff`)

```text
handoff/
├── GUIA_IMPORTACAO_CLAUDE_CORE.md          # Este roteiro de merge e incorporação (Gates 1 → 2 → 3)
├── core-backend/                           # Contratos alinhados ao PDN-SISTEMA-CORE (Supabase)
│   ├── portfolio-contract.ts               # Whitelist PR #462 (14 chaves técnicas) + shapes do Core
│   ├── lead-attachments-spec.ts            # Máquina de estados `lead_anexos` 50MB (trilha separada)
│   └── admin-fields-reference.md           # Campos para incorporar ao editor existente do Core
└── tenants1-frontend/                      # Componentes prontos para PDN-SITE-TENANTS1
    ├── types.ts                            # `sanitizePublicEditorProps` (2ª barreira) + `mapSnapshotPortfolioToPublic`
    ├── PortfolioSection.tsx                # Galeria + filtros multidisciplinares (compatível com 16 legados)
    ├── CaseStudyModal.tsx                  # Ficha técnica + ABNT + clash ilustrativo (sem privacyStatus)
    ├── BimViewer3D.tsx                     # Visualizador Three.js paramétrico desacoplado
    ├── SocialProofSection.tsx              # Opcional para depoimentos; manter `guarantees={[]}` (bloqueado)
    └── QuoteWizard.tsx                     # Trilha separada `lead_anexos` v4 (50 MB via URL assinada)
```

---

## 2. O que NÃO deve ser importado

* Qualquer arquivo/pacote de Firebase (`lib/firebase.ts`, `FirebaseProvider.tsx`, `firebase-*`, `firestore.rules*`, `firebase`).
* `app/admin/page.tsx` como rota autônoma (usar apenas `admin-fields-reference.md` dentro do editor já existente do Core).
* `components/TopNavbar.tsx` (preservar integralmente a navbar e o `TenantContext` do `T1`).
* **Módulos bloqueados fora do escopo de Portfólio:**
  * `P2` (RBAC de 3 níveis, `is_admin`, `is_group_admin`, `editor_can`, `has_site_permission`, `can_manage_commercial`, `#339`).
  * `Garantias` (`CoreInstitutionalGuarantee` / `#459`) — passar sempre `guarantees={[]}` no `T1` até liberação da Fase 0/1 e evidência jurídica.
  * `Site & Features` (`handoff-site-features/`) — rascunho de especificação bloqueado até aprovação explícita das Fases 0 e 1.

---

## 3. Ordem Obrigatória de Merge e Importação (Portfólio BIM)

### Gate 1 — Banco & Segurança (`PDN-SISTEMA-CORE` — PR #462, Staging Primeiro)
1. **Somente staging nesta etapa (sem tocar em produção):** aguardar indicação expressa do projeto Supabase Free-tier de staging e da respectiva chave `anon` (nunca usar chave de produção em testes de staging).
2. Aplicar **apenas no staging** as migrations `20261124100000`, `20261125100000` e `20261126100000` (branch `fix/portfolio-whitelist-client-roi` / PR #462).
3. Validar em staging com `SET ROLE anon` que `get_published_site_snapshot('pdn-projetos')`:
   * **NÃO** expõe `client`, `roi`, `value_brl`, `duration_months`, `roi_percent`, `esg_co2_tons`, `privacyStatus`, `clientAuthorizationRecorded` nem `displayOrder`.
   * Mantém os 16 projetos legados (`editor_props = {}`) ordenados por `portfolio_projects.sort_order`.
4. **Trava de produção:** o merge da PR #462 e a aplicação da `20261126100000` em produção (`edagotuvgrqeynjotafb`, onde a migration já foi revertida anteriormente) só podem ocorrer após **autorização expressa do usuário**.

### Gate 2 — Contrato Vigente no `PDN-SISTEMA-CORE` (`apps/editor-pdn`)
1. Manter o contrato vigente no Core alinhado a `handoff/core-backend/portfolio-contract.ts` e `admin-fields-reference.md`:
   * **Ordenação:** reutilizar `portfolio_projects.sort_order` (não criar `displayOrder` em `editor_props`).
   * **Tipologia e Entregáveis:** manter o padrão já implementado pela PR #461 (`'Comercial/Empresarial'`, `'.RVT'`, `'.IFC'`, `'.DWG'`, `'Pranchas .PDF'`, `'Memoriais'`, `'Planilhas .XLSX'`).
   * **`clashBefore` e `clashAfter` (PR #464):** manter como **inteiros (`>= 0`)** conforme o revert já mesclado na PR #464. Não reabrir alteração para texto descritivo sem autorização explícita do usuário para o Gate 2.
   * **Governança interna:** `privacyStatus` e `clientAuthorizationRecorded` continuam apenas no editor/admin e nunca aparecem no snapshot público.
   * **Higiene do `editor-pdn`:** como `apps/editor-pdn` é somente admin em `beige-fox`, não manter rotas públicas lendo `portfolio_projects` com colunas negadas ao `anon` pela `20261124100000`.
2. **Verificação em produção (`beige-fox`):** confirmar com o usuário / painel da Hostinger qual commit está no ar após o redeploy da PR #461 antes de liberar o Gate 3.

### Gate 3 — Importação no Site Público `PDN-SITE-TENANTS1` (`pdnprojetos.com.br/portfolio`)
> Nota: os arquivos `lib/public-snapshot-cache.ts`, `app/api/public/site-snapshot/route.ts`, `node_modules` e o lockfile de execução residem **nos repositórios de destino** (`PDN-SISTEMA-CORE` e `PDN-SITE-TENANTS1`), não neste pacote `/handoff`. Validar `tsc` / `next build` / `eslint` dentro de cada repositório após importar os arquivos.

1. Verificar no `package.json` do `T1` as dependências: `three`, `@types/three` e `lucide-react`.
2. Copiar de `handoff/tenants1-frontend/` para os diretórios equivalentes do `T1`:
   * `types.ts`
   * `PortfolioSection.tsx`
   * `CaseStudyModal.tsx`
   * `BimViewer3D.tsx` (carregar sob demanda / dynamic import sem bloquear SSR)
3. **Segunda barreira no T1 (obrigatória):** nos arquivos já existentes do repositório `PDN-SITE-TENANTS1` (`lib/public-snapshot-cache.ts` e `app/api/public/site-snapshot/route.ts`), sanitizar `editor_props` usando `sanitizePublicEditorProps` (`handoff/tenants1-frontend/types.ts`) antes de devolver o snapshot ao cliente.
4. **Adaptador na página `/portfolio` do T1:** converter `payload.portfolio` com `mapSnapshotPortfolioToPublic(snapshot.portfolio)`. Esse adaptador:
   * Preserva `sort_order`.
   * Aceita `clashBefore` e `clashAfter` inteiros vindos da PR #461/#464 (formatando em texto amigável para o `CaseStudyModal`).
   * Garante renderização limpa e sem erros dos **16 projetos legados** (`editor_props = {}`, `area_m2` nulo/existente, `category` legado como `'Instalações'`, `'Estrutura Metálica'`, `'BIM'`, `'Estrutural'`).
   * Não exibe `privacyStatus`, `client` ou `roi` em nenhum card ou modal.
5. Testar e compilar (`next build` + `lint`) dentro do próprio repositório `PDN-SITE-TENANTS1` com os **16 projetos legados + 1 projeto completo preenchido no Core** antes de pedir autorização para merge na `main`.

---

## 4. Trilha Comercial Separada — `lead_anexos` v4 (`#455`, `#261`, `#245`)

Implementar em PR separada da entrega de Portfólio, sem depender de `P2`:
1. **Core (`PDN-SISTEMA-CORE`):**
   * Criar bucket privado `lead_anexos` (limite `52.428.800` bytes / 50 MB). **Não alterar `proposals_docs`.**
   * Reutilizar `validateAttachmentMetadata` e `inspectFileHeaderBytes` (`handoff/core-backend/lead-attachments-spec.ts`) nas rotas de intenção/URL assinada curta/confirmação idempotente.
   * Aplicar estados `PENDING_SCAN` → `QUARENTENA` → `APROVADO` | `RECUSADO`, exigindo a autorização comercial **já existente** no servidor do Core para liberação de download e registro de auditoria.
2. **T1 (`PDN-SITE-TENANTS1`):**
   * Acoplar `QuoteWizard.tsx` (passando `key={prefillProject?.id ?? 'default'}`) ou o upload via URL assinada no `LeadForm.tsx` existente do T1.

---

## 5. Checklist Final de Validação

- [ ] Zero imports de `firebase/*` no Core ou no T1.
- [ ] Gate 1 validado em **staging** com `SET ROLE anon` (sem uso de chave de produção) e produção autorizada expressamente antes de aplicar `20261126100000`.
- [ ] Gate 2 validado mantendo `clashBefore`/`clashAfter` como inteiros (PR #464) e com deploy da `main` confirmado em `beige-fox`.
- [ ] Gate 3 validado no repo `PDN-SITE-TENANTS1` (`next build` + `lint` no próprio repo), `sanitizePublicEditorProps` ativo em `lib/public-snapshot-cache.ts` e `/api/public/site-snapshot`, e **16 projetos legados** preservados sem exposição de `privacyStatus`/`client`/`roi`.
- [ ] `SocialProofSection` com `guarantees={[]}` enquanto `#459` / Fase 0/1 estiverem bloqueados.
- [ ] Comparativo ilustrativo do `CaseStudyModal` exibe o aviso padrão de que não representa clash detection automatizado.
