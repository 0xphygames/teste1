/**
 * CONTRATO DE UPLOAD SEGURO E MÁQUINA DE ESTADOS DE ANEXOS PARA O PDN-SISTEMA-CORE
 * Issues de referência: #455 (Core Storage), #261 (T1 Upload), #245 (Leads)
 *
 * Bucket dedicado: `lead_anexos` (privado, máximo 50 MB por arquivo).
 * Bucket `proposals_docs`: NÃO modificar / fora do escopo.
 */

export const LEAD_ATTACHMENTS_BUCKET = 'lead_anexos' as const;
export const MAX_ATTACHMENT_BYTES = 52_428_800; // 50 MB exatos
export const ALLOWED_ATTACHMENT_EXTENSIONS = ['pdf', 'dwg', 'rvt', 'ifc'] as const;
export type AllowedAttachmentExtension = (typeof ALLOWED_ATTACHMENT_EXTENSIONS)[number];

/**
 * Estados obrigatórios da máquina de estados de segurança do anexo:
 * - PENDING_SCAN: upload confirmado no Storage, aguardando validação/revisão
 * - QUARENTENA: extensão sem assinatura universal verificável (ex.: RVT/DWG) ou suspeito
 * - APROVADO: aprovado por revisão humana (autorização comercial existente no Core) -> download liberado
 * - RECUSADO: rejeitado ou estruturalmente inválido -> download e aprovação bloqueados
 */
export type LeadAttachmentSecurityState =
  | 'PENDING_SCAN'
  | 'QUARENTENA'
  | 'APROVADO'
  | 'RECUSADO';

export interface UploadIntentRequest {
  leadId: string;
  fileName: string;
  fileSizeBytes: number;
  declaredMimeType: string;
}

export interface UploadIntentResponse {
  intentId: string;
  intentToken: string;
  signedUploadUrl: string;
  storageObjectPath: string;
  expiresAtIso: string;
  maxBytes: number;
}

export interface ConfirmUploadRequest {
  intentId: string;
  intentToken: string;
}

export interface ConfirmUploadResponse {
  attachmentId: string;
  securityState: LeadAttachmentSecurityState;
  structuralValid: boolean;
  detectionNote: string;
}

export interface HumanReviewDecisionRequest {
  attachmentId: string;
  decision: 'APROVADO' | 'QUARENTENA' | 'RECUSADO';
  reason: string;
}

export interface LeadAttachmentAuditRecord {
  id: string;
  siteId: string;
  leadId: string;
  bucket: typeof LEAD_ATTACHMENTS_BUCKET;
  objectPath: string;
  originalFileName: string;
  extension: AllowedAttachmentExtension;
  sizeBytes: number;
  structuralValid: boolean;
  signatureMatch: 'verified' | 'partial_or_versioned' | 'invalid';
  securityState: LeadAttachmentSecurityState;
  reviewedByUserId?: string;
  reviewedAtIso?: string;
  reviewReason?: string;
  leadClosedAtIso?: string;
  retentionExpiresAtIso?: string;
  createdAtIso: string;
}

/**
 * Validação inicial de arquivo no cliente e servidor.
 * Aceita `application/octet-stream` ou MIME vazio para CAD/BIM (.dwg, .rvt, .ifc),
 * exigindo sempre validação server-side de bytes de cabeçalho após o PUT.
 */
export function validateAttachmentMetadata(
  fileName: string,
  sizeBytes: number,
  mimeType: string
): { valid: boolean; extension?: AllowedAttachmentExtension; reason?: string } {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (!(ALLOWED_ATTACHMENT_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      valid: false,
      reason: 'Formato não permitido. Envie apenas .PDF, .DWG, .RVT ou .IFC.',
    };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      reason: 'Tamanho inválido. O limite máximo por arquivo é de 50 MB.',
    };
  }

  const normalizedMime = (mimeType || '').toLowerCase().trim();
  const isGenericBinaryMime =
    normalizedMime === '' || normalizedMime === 'application/octet-stream';

  if (ext === 'pdf' && !isGenericBinaryMime && normalizedMime !== 'application/pdf') {
    return {
      valid: false,
      reason: 'Tipo MIME incompatível com arquivo PDF.',
    };
  }

  return {
    valid: true,
    extension: ext as AllowedAttachmentExtension,
  };
}

/**
 * Verificação de assinatura binária/cabeçalho para uso server-side após leitura
 * dos primeiros bytes do objeto no bucket `lead_anexos`.
 * - PDF: `%PDF-`
 * - IFC: `ISO-10303-21`
 * - DWG: prefixos conhecidos `AC10` (outras versões vão para QUARENTENA, não RECUSADO automático)
 * - RVT: OLE2 (`D0 CF 11 E0`) ou ZIP (`50 4B 03 04`) dependendo da versão; sem presunção universal -> QUARENTENA
 */
export function inspectFileHeaderBytes(
  extension: AllowedAttachmentExtension,
  headerBytes: Uint8Array
): {
  structuralValid: boolean;
  signatureMatch: 'verified' | 'partial_or_versioned' | 'invalid';
  initialState: LeadAttachmentSecurityState;
  note: string;
} {
  const asciiPrefix = new TextDecoder('ascii', { fatal: false }).decode(
    headerBytes.slice(0, 32)
  );

  if (extension === 'pdf') {
    if (asciiPrefix.startsWith('%PDF-')) {
      return {
        structuralValid: true,
        signatureMatch: 'verified',
        initialState: 'PENDING_SCAN',
        note: 'Assinatura %PDF- confirmada. Aguardando liberação comercial.',
      };
    }
    return {
      structuralValid: false,
      signatureMatch: 'invalid',
      initialState: 'RECUSADO',
      note: 'Cabeçalho PDF inválido (%PDF- ausente).',
    };
  }

  if (extension === 'ifc') {
    if (asciiPrefix.includes('ISO-10303-21')) {
      return {
        structuralValid: true,
        signatureMatch: 'verified',
        initialState: 'PENDING_SCAN',
        note: 'Cabeçalho STEP ISO-10303-21 confirmado. Aguardando liberação comercial.',
      };
    }
    return {
      structuralValid: false,
      signatureMatch: 'invalid',
      initialState: 'RECUSADO',
      note: 'Cabeçalho STEP ISO-10303-21 ausente.',
    };
  }

  if (extension === 'dwg') {
    if (asciiPrefix.startsWith('AC10')) {
      return {
        structuralValid: true,
        signatureMatch: 'partial_or_versioned',
        initialState: 'QUARENTENA',
        note: 'Assinatura DWG AC10 identificada; mantido em quarentena para revisão humana.',
      };
    }
    return {
      structuralValid: true,
      signatureMatch: 'partial_or_versioned',
      initialState: 'QUARENTENA',
      note: 'Versão DWG sem assinatura AC10 padrão; encaminhado para quarentena.',
    };
  }

  // .rvt (Autodesk Revit: OLE Compound File ou ZIP conforme versão)
  const isOle2 =
    headerBytes.length >= 4 &&
    headerBytes[0] === 0xd0 &&
    headerBytes[1] === 0xcf &&
    headerBytes[2] === 0x11 &&
    headerBytes[3] === 0xe0;
  const isZip =
    headerBytes.length >= 4 &&
    headerBytes[0] === 0x50 &&
    headerBytes[1] === 0x4b &&
    headerBytes[2] === 0x03 &&
    headerBytes[3] === 0x04;

  if (isOle2 || isZip) {
    return {
      structuralValid: true,
      signatureMatch: 'partial_or_versioned',
      initialState: 'QUARENTENA',
      note: 'Contêiner RVT compatível (OLE2/ZIP); mantido em quarentena para revisão humana.',
    };
  }

  return {
    structuralValid: true,
    signatureMatch: 'partial_or_versioned',
    initialState: 'QUARENTENA',
    note: 'Formato RVT sem assinatura universal confirmada; retido em quarentena.',
  };
}
