import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  collection,
  query,
  where,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ADMIN_EMAIL,
  AttachmentSecurityState,
  GuaranteeItem,
  ProjectCase,
  PublicSiteSettings,
  QuoteRequestItem,
  QuoteStatus,
  SiteFeatureItem,
  TestimonialItem,
} from './types';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function isVerifiedAdminEmail(email?: string | null, verified?: boolean): boolean {
  return Boolean(verified && email && email.toLowerCase() === ADMIN_EMAIL);
}

function serializeTimestamp(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return undefined;
}

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return cleaned || `item-${Date.now()}`;
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  return cleaned.length >= 3 ? cleaned : `item-${Date.now()}`;
}

// ============================================================================
// PROJECTS (PORTFOLIO BIM)
// ============================================================================

function mapProjectDoc(id: string, data: Record<string, unknown>): ProjectCase {
  return {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || id),
    typology: data.typology as ProjectCase['typology'],
    areaSqm: Number(data.areaSqm || 0),
    lod: data.lod as ProjectCase['lod'],
    macroCategory: data.macroCategory as ProjectCase['macroCategory'],
    disciplines: Array.isArray(data.disciplines) ? (data.disciplines as string[]) : [],
    softwares: Array.isArray(data.softwares) ? (data.softwares as string[]) : [],
    deliverables: Array.isArray(data.deliverables) ? (data.deliverables as string[]) : [],
    standardsApplied: Array.isArray(data.standardsApplied)
      ? (data.standardsApplied as string[])
      : [],
    summary: String(data.summary || ''),
    clashesResolved: Number(data.clashesResolved || 0),
    clashBefore: String(data.clashBefore || ''),
    clashAfter: String(data.clashAfter || ''),
    bimPreset: (data.bimPreset as ProjectCase['bimPreset']) || 'empresarial',
    privacyStatus: (data.privacyStatus as ProjectCase['privacyStatus']) || 'Anonimizado',
    imageUrl: String(data.imageUrl || ''),
    displayOrder:
      typeof data.displayOrder === 'number' ? Number(data.displayOrder) : 99,
    featured: Boolean(data.featured),
    published: Boolean(data.published),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export async function fetchPublishedProjects(): Promise<ProjectCase[]> {
  const path = 'projects';
  try {
    const q = query(collection(db, path), where('published', '==', true));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapProjectDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllProjectsAdmin(): Promise<ProjectCase[]> {
  const path = 'projects';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapProjectDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectAdmin(
  project: Omit<ProjectCase, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const docId = sanitizeId(project.id || project.slug || project.title);
  const path = `projects/${docId}`;
  const payload = {
    title: project.title.trim().slice(0, 140),
    slug: sanitizeSlug(project.slug || project.title),
    typology: project.typology,
    areaSqm: Math.max(1, Math.min(1000000, Number(project.areaSqm) || 100)),
    lod: project.lod,
    macroCategory: project.macroCategory,
    disciplines: project.disciplines.slice(0, 15),
    softwares: project.softwares.slice(0, 10),
    deliverables: project.deliverables.slice(0, 10),
    standardsApplied: (project.standardsApplied || []).slice(0, 10),
    summary: project.summary.trim().slice(0, 600),
    clashesResolved: Math.max(0, Math.min(100000, Math.round(Number(project.clashesResolved) || 0))),
    clashBefore: project.clashBefore.trim().slice(0, 400),
    clashAfter: project.clashAfter.trim().slice(0, 400),
    bimPreset: project.bimPreset,
    privacyStatus: project.privacyStatus,
    imageUrl: project.imageUrl.trim().slice(0, 300),
    displayOrder: Math.max(0, Math.min(999, Math.round(Number(project.displayOrder) || 0))),
    featured: Boolean(project.featured),
    published: Boolean(project.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'projects', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'projects', docId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProjectAdmin(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// TESTIMONIALS
// ============================================================================

export async function fetchPublishedTestimonials(): Promise<TestimonialItem[]> {
  const path = 'testimonials';
  try {
    const q = query(collection(db, path), where('published', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorName: String(data.authorName || ''),
        role: String(data.role || ''),
        company: String(data.company || ''),
        projectContext: String(data.projectContext || ''),
        quote: String(data.quote || ''),
        slaOutcome: String(data.slaOutcome || ''),
        published: Boolean(data.published),
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      } as TestimonialItem;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTestimonialsAdmin(): Promise<TestimonialItem[]> {
  const path = 'testimonials';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        authorName: String(data.authorName || ''),
        role: String(data.role || ''),
        company: String(data.company || ''),
        projectContext: String(data.projectContext || ''),
        quote: String(data.quote || ''),
        slaOutcome: String(data.slaOutcome || ''),
        published: Boolean(data.published),
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      } as TestimonialItem;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTestimonialAdmin(
  testimonial: Omit<TestimonialItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const docId = sanitizeId(testimonial.id || testimonial.authorName);
  const path = `testimonials/${docId}`;
  const payload = {
    authorName: testimonial.authorName.trim().slice(0, 100),
    role: testimonial.role.trim().slice(0, 100),
    company: testimonial.company.trim().slice(0, 120),
    projectContext: testimonial.projectContext.trim().slice(0, 140),
    quote: testimonial.quote.trim().slice(0, 600),
    slaOutcome: testimonial.slaOutcome.trim().slice(0, 120),
    published: Boolean(testimonial.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'testimonials', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'testimonials', docId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTestimonialAdmin(testimonialId: string): Promise<void> {
  const path = `testimonials/${testimonialId}`;
  try {
    await deleteDoc(doc(db, 'testimonials', testimonialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// PUBLIC SITE SETTINGS (CONTROLES AO VIVO DO SITE PÚBLICO)
// ============================================================================

export async function fetchPublicSiteSettings(): Promise<PublicSiteSettings | null> {
  const path = 'site_settings/public';
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      heroKicker: String(data.heroKicker || ''),
      heroTitle: String(data.heroTitle || ''),
      heroSubtitle: String(data.heroSubtitle || ''),
      primaryCtaLabel: String(data.primaryCtaLabel || ''),
      secondaryCtaLabel: String(data.secondaryCtaLabel || ''),
      legalBannerText: String(data.legalBannerText || ''),
      showPortfolio: Boolean(data.showPortfolio),
      showBimViewer3d: Boolean(data.showBimViewer3d),
      showGuarantees: Boolean(data.showGuarantees),
      showTestimonials: Boolean(data.showTestimonials),
      showQuoteWizard: Boolean(data.showQuoteWizard),
      enableQuoteAttachments: Boolean(data.enableQuoteAttachments),
      showPublicRoadmap: Boolean(data.showPublicRoadmap),
      defaultBimPreset: (data.defaultBimPreset as PublicSiteSettings['defaultBimPreset']) || 'empresarial',
      createdAt: serializeTimestamp(data.createdAt),
      updatedAt: serializeTimestamp(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettingsAdmin(
  settings: Omit<PublicSiteSettings, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = 'site_settings/public';
  const ref = doc(db, 'site_settings', 'public');
  const payload = {
    heroKicker: settings.heroKicker.trim().slice(0, 160),
    heroTitle: settings.heroTitle.trim().slice(0, 180),
    heroSubtitle: settings.heroSubtitle.trim().slice(0, 450),
    primaryCtaLabel: settings.primaryCtaLabel.trim().slice(0, 60),
    secondaryCtaLabel: settings.secondaryCtaLabel.trim().slice(0, 60),
    legalBannerText: settings.legalBannerText.trim().slice(0, 240),
    showPortfolio: Boolean(settings.showPortfolio),
    showBimViewer3d: Boolean(settings.showBimViewer3d),
    showGuarantees: Boolean(settings.showGuarantees),
    showTestimonials: Boolean(settings.showTestimonials),
    showQuoteWizard: Boolean(settings.showQuoteWizard),
    enableQuoteAttachments: Boolean(settings.enableQuoteAttachments),
    showPublicRoadmap: Boolean(settings.showPublicRoadmap),
    defaultBimPreset: settings.defaultBimPreset,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// SITE FEATURES ROADMAP & PLANNING
// ============================================================================

function mapSiteFeatureDoc(id: string, data: Record<string, unknown>): SiteFeatureItem {
  return {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || id),
    category: data.category as SiteFeatureItem['category'],
    status: data.status as SiteFeatureItem['status'],
    priority: data.priority as SiteFeatureItem['priority'],
    targetSection: data.targetSection as SiteFeatureItem['targetSection'],
    releaseTag: String(data.releaseTag || ''),
    summary: String(data.summary || ''),
    acceptanceCriteria: String(data.acceptanceCriteria || ''),
    visibleOnPublicSite: Boolean(data.visibleOnPublicSite),
    displayOrder: Number(data.displayOrder || 0),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export async function fetchVisibleSiteFeaturesPublic(): Promise<SiteFeatureItem[]> {
  const path = 'site_features';
  try {
    const q = query(collection(db, path), where('visibleOnPublicSite', '==', true));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSiteFeatureDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSiteFeaturesAdmin(): Promise<SiteFeatureItem[]> {
  const path = 'site_features';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapSiteFeatureDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSiteFeatureAdmin(
  feature: Omit<SiteFeatureItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const docId = sanitizeId(feature.id || feature.slug || feature.title);
  const path = `site_features/${docId}`;
  const payload = {
    title: feature.title.trim().slice(0, 120),
    slug: sanitizeSlug(feature.slug || feature.title),
    category: feature.category,
    status: feature.status,
    priority: feature.priority,
    targetSection: feature.targetSection,
    releaseTag: feature.releaseTag.trim().slice(0, 50),
    summary: feature.summary.trim().slice(0, 400),
    acceptanceCriteria: feature.acceptanceCriteria.trim().slice(0, 500),
    visibleOnPublicSite: Boolean(feature.visibleOnPublicSite),
    displayOrder: Math.max(0, Math.min(999, Math.round(Number(feature.displayOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'site_features', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'site_features', docId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSiteFeatureAdmin(featureId: string): Promise<void> {
  const path = `site_features/${featureId}`;
  try {
    await deleteDoc(doc(db, 'site_features', featureId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// INSTITUTIONAL GUARANTEES & COMPLIANCE
// ============================================================================

function mapGuaranteeDoc(id: string, data: Record<string, unknown>): GuaranteeItem {
  return {
    id,
    displayOrder: Number(data.displayOrder || 1),
    title: String(data.title || ''),
    description: String(data.description || ''),
    legalBasis: String(data.legalBasis || ''),
    iconKey: (data.iconKey as GuaranteeItem['iconKey']) || 'shield',
    authorizationVerified: Boolean(data.authorizationVerified),
    published: Boolean(data.published),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

export async function fetchPublishedGuaranteesPublic(): Promise<GuaranteeItem[]> {
  const path = 'guarantees';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      where('authorizationVerified', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapGuaranteeDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllGuaranteesAdmin(): Promise<GuaranteeItem[]> {
  const path = 'guarantees';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs
      .map((d) => mapGuaranteeDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveGuaranteeAdmin(
  guarantee: Omit<GuaranteeItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const docId = sanitizeId(guarantee.id || guarantee.title);
  const path = `guarantees/${docId}`;
  const payload = {
    displayOrder: Math.max(0, Math.min(999, Math.round(Number(guarantee.displayOrder) || 1))),
    title: guarantee.title.trim().slice(0, 140),
    description: guarantee.description.trim().slice(0, 500),
    legalBasis: guarantee.legalBasis.trim().slice(0, 160),
    iconKey: guarantee.iconKey,
    authorizationVerified: Boolean(guarantee.authorizationVerified),
    published: Boolean(guarantee.published),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'guarantees', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'guarantees', docId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteGuaranteeAdmin(guaranteeId: string): Promise<void> {
  const path = `guarantees/${guaranteeId}`;
  try {
    await deleteDoc(doc(db, 'guarantees', guaranteeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// QUOTE REQUESTS (LEADS B2B & ATTACHMENT SECURITY REVIEW)
// ============================================================================

export async function submitQuoteRequest(
  input: Omit<QuoteRequestItem, 'id' | 'protocol' | 'status' | 'adminNotes' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const protocolSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  const protocol = `PDN-${new Date().getFullYear()}-${protocolSuffix}`;
  const quoteId = `q-${Date.now()}-${protocolSuffix.toLowerCase()}`;
  const path = `quote_requests/${quoteId}`;

  const initialSecurityState: AttachmentSecurityState = input.attachmentName
    ? input.attachmentSecurityState && ['PENDING_SCAN', 'QUARENTENA'].includes(input.attachmentSecurityState)
      ? input.attachmentSecurityState
      : 'PENDING_SCAN'
    : 'SEM_ANEXO';

  const payload = {
    protocol,
    typology: input.typology,
    areaSqm: Math.max(1, Math.min(1000000, Number(input.areaSqm) || 100)),
    lod: input.lod,
    disciplines: input.disciplines.slice(0, 15),
    deliverables: input.deliverables.slice(0, 10),
    referenceProjectTitle: input.referenceProjectTitle.trim().slice(0, 140),
    attachmentName: input.attachmentName.trim().slice(0, 200),
    attachmentSizeBytes: Math.max(0, Math.min(52428800, Number(input.attachmentSizeBytes) || 0)),
    attachmentFormat: input.attachmentFormat.trim().slice(0, 20),
    attachmentSecurityState: initialSecurityState,
    attachmentReviewReason: '',
    contactName: input.contactName.trim().slice(0, 120),
    companyName: input.companyName.trim().slice(0, 140),
    contactEmail: input.contactEmail.trim().slice(0, 140),
    contactPhone: input.contactPhone.trim().slice(0, 40),
    ndaRequested: Boolean(input.ndaRequested),
    notes: input.notes.trim().slice(0, 1000),
    adminNotes: '',
    status: 'novo' as QuoteStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'quote_requests', quoteId), payload);
    return protocol;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllQuoteRequestsAdmin(): Promise<QuoteRequestItem[]> {
  const path = 'quote_requests';
  try {
    const snap = await getDocs(collection(db, path));
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        protocol: String(data.protocol || ''),
        typology: data.typology,
        areaSqm: Number(data.areaSqm || 0),
        lod: data.lod,
        disciplines: Array.isArray(data.disciplines) ? data.disciplines : [],
        deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
        referenceProjectTitle: String(data.referenceProjectTitle || ''),
        attachmentName: String(data.attachmentName || ''),
        attachmentSizeBytes: Number(data.attachmentSizeBytes || 0),
        attachmentFormat: String(data.attachmentFormat || ''),
        attachmentSecurityState:
          (data.attachmentSecurityState as AttachmentSecurityState) ||
          (data.attachmentName ? 'PENDING_SCAN' : 'SEM_ANEXO'),
        attachmentReviewReason: String(data.attachmentReviewReason || ''),
        contactName: String(data.contactName || ''),
        companyName: String(data.companyName || ''),
        contactEmail: String(data.contactEmail || ''),
        contactPhone: String(data.contactPhone || ''),
        ndaRequested: Boolean(data.ndaRequested),
        notes: String(data.notes || ''),
        adminNotes: String(data.adminNotes || ''),
        status: (data.status as QuoteStatus) || 'novo',
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      } as QuoteRequestItem;
    });
    return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateQuoteStatusAdmin(
  quoteId: string,
  status: QuoteStatus,
  adminNotes: string,
  attachmentSecurityState?: AttachmentSecurityState,
  attachmentReviewReason?: string
): Promise<void> {
  const path = `quote_requests/${quoteId}`;
  const updatePayload: Record<string, unknown> = {
    status,
    adminNotes: adminNotes.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };
  if (attachmentSecurityState) {
    updatePayload.attachmentSecurityState = attachmentSecurityState;
  }
  if (attachmentReviewReason !== undefined) {
    updatePayload.attachmentReviewReason = attachmentReviewReason.trim().slice(0, 400);
  }

  try {
    await updateDoc(doc(db, 'quote_requests', quoteId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuoteRequestAdmin(quoteId: string): Promise<void> {
  const path = `quote_requests/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'quote_requests', quoteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
