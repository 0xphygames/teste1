# Security Specification — PDN Projetos B2B & Admin System

## 1. Data Invariants
1. **Public vs. Draft Isolation**: Unauthenticated visitors can only `get` or `list` documents in `/projects` and `/testimonials` where `published == true`, and in `/site_features` where `visibleOnPublicSite == true`. Unpublished drafts are strictly visible only to verified administrators.
2. **Verified Guarantees Gate (`/guarantees`)**: Institutional NDA, White-Label, and ART guarantees are publicly readable only when BOTH `published == true` and `authorizationVerified == true`.
3. **Public Site Feature Controls (`/site_settings`)**: Visitors may read (`get`) `/site_settings/public` to render live toggles and copy, while `create`, `update`, and `delete` are strictly restricted to `isAdmin()`.
4. **PII Isolation (`/quote_requests`)**: Contact names, corporate emails, phone numbers, and NDA requests are stored in `/quote_requests`. Public visitors may `create` a new quote request only with `status == 'novo'`, `adminNotes == ''`, safe initial `attachmentSecurityState` (`'SEM_ANEXO'`, `'PENDING_SCAN'`, or `'QUARENTENA'`), `attachmentReviewReason == ''`, and `createdAt == request.time`, `updatedAt == request.time`. Public visitors can NEVER `get`, `list`, `update`, or `delete` any document in `/quote_requests`.
5. **Admin Privilege Integrity**: Admin access requires `request.auth != null`, `request.auth.token.email_verified == true`, and either `request.auth.token.email == 'philipy.dias@gmail.com'` or an existing `/admins/{uid}` document. Users cannot self-assign admin roles in `/admins/{uid}`.
6. **Strict Schema & Bounds**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)`, strict `.size()` bounds on every string and array, `isValidId()` regex (`^[a-zA-Z0-9_-]+$`) on single-document IDs, and server-side `request.time` timestamp enforcement.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Quote**: `create /quote_requests/{id}` with extra field `isApproved: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
2. **Spoofed Status on Quote Create**: `create /quote_requests/{id}` with `status: "fechado"` -> `PERMISSION_DENIED` (`status == 'novo'` enforced).
3. **Spoofed Attachment Approval on Quote Create**: `create /quote_requests/{id}` with `attachmentSecurityState: "APROVADO"` -> `PERMISSION_DENIED`.
4. **Client Timestamp Forgery**: `create /quote_requests/{id}` with `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED` (`createdAt == request.time`).
5. **PII Scraping (`list /quote_requests`)**: Unauthenticated or non-admin user calls `list /quote_requests` -> `PERMISSION_DENIED`.
6. **PII Single-Doc Read (`get /quote_requests/{id}`)**: Authenticated non-admin user calls `get /quote_requests/{id}` -> `PERMISSION_DENIED`.
7. **Oversized File Claim (>50MB)**: `create /quote_requests/{id}` with `attachmentSizeBytes: 999999999` -> `PERMISSION_DENIED` (`<= 52428800`).
8. **Unverified Admin Email Spoof**: User with `email: 'philipy.dias@gmail.com'` and `email_verified: false` tries to write `/site_settings/public` -> `PERMISSION_DENIED`.
9. **Self-Assigned Admin Escalation**: Non-admin user tries `setDoc('/admins/' + uid, { role: 'admin' })` -> `PERMISSION_DENIED`.
10. **Unauthorized Site Settings Mutation**: Non-admin authenticated user tries to toggle `showQuoteWizard: false` in `/site_settings/public` -> `PERMISSION_DENIED`.
11. **Unverified Guarantee Exfiltration**: Public `get /guarantees/{id}` where `authorizationVerified == false` -> `PERMISSION_DENIED`.
12. **Hidden Roadmap Feature Exfiltration**: Public `get /site_features/{id}` where `visibleOnPublicSite == false` -> `PERMISSION_DENIED`.
