import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  getDocFromServer,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  writeBatch,
  increment,
  serverTimestamp,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const PROVISIONED_FIRESTORE_DB_ID = 'ai-studio-nathanielminalin-4ddc3e10-71ec-4e9d-a061-f6073928ae3a';
const configuredDbId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  PROVISIONED_FIRESTORE_DB_ID;
export const db = getFirestore(app, configuredDbId);
export const auth = getAuth(app);

export const SITE_OWNER_EMAILS = [
  'furtheraptitudes@gmail.com',
  'natemina@gmail.com',
  'dominnately@gmail.com',
] as const;
export const PRIMARY_OWNER_INBOX = 'furtheraptitudes@gmail.com';

export function isSiteOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return SITE_OWNER_EMAILS.includes(email.trim().toLowerCase() as (typeof SITE_OWNER_EMAILS)[number]);
}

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (Firestore offline).');
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}

// Validation helpers synchronized with firebase-blueprint.json & firestore.rules
const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function assertValidUid(uid: string): string {
  const clean = clampStr(uid, 128);
  if (!clean || !ID_PATTERN.test(clean)) {
    throw new Error('Authenticated verified user ID is required for Firestore persistence.');
  }
  return clean;
}

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export type FormConfigScope = 'pure_computers' | 'hire_me';

export interface FormConfigRecord {
  id?: string;
  userId: string;
  scope: FormConfigScope;
  formId: string;
  responderUri: string;
  title: string;
  createdByEmail: string;
  sourceType: 'auto_created' | 'linked_existing';
  createdAt?: any;
  updatedAt?: any;
}

export interface ConsultationRequest {
  id?: string;
  userId: string;
  userEmail: string;
  userName: string;
  serviceCategory: 'build' | 'repair' | 'it' | 'data';
  remoteOnly: boolean;
  details: string;
  phone: string;
  status: 'Pending Review' | 'Scheduled' | 'In Progress' | 'Completed';
  preferredDateTime?: string;
  googleFormSubmitted?: boolean;
  gmailAlertSent?: boolean;
  googleTaskCreated?: boolean;
  calendarEventLink?: string;
  contactLabeled?: boolean;
  webhookNotified?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface HireInquiryRecord {
  id?: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  location: string;
  organization?: string;
  inquiryType: 'employer' | 'contract' | 'portfolio_build';
  budgetOrTimeline?: string;
  message: string;
  status: 'New' | 'Contacted' | 'Scheduled' | 'Archived';
  preferredDateTime?: string;
  googleFormSubmitted?: boolean;
  gmailAlertSent?: boolean;
  googleTaskCreated?: boolean;
  calendarEventLink?: string;
  contactLabeled?: boolean;
  webhookNotified?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface GuestIntakeRecord {
  id?: string;
  scope: 'pure_computers' | 'hire_me' | 'meet_chat_request';
  name: string;
  email: string;
  phone?: string;
  location?: string;
  organization?: string;
  category: string;
  categoryLabel: string;
  remoteOnly: boolean;
  budgetOrTimeline?: string;
  preferredDateTime?: string;
  details: string;
  channel?: 'form' | 'meet' | 'chat';
  meetUri?: string;
  status: 'Pending Review' | 'Reviewed' | 'Scheduled' | 'Archived';
  googleFormSubmitted?: boolean;
  webhookNotified?: boolean;
  ownerTaskSynced?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface VoiceSessionRecord {
  id?: string;
  ownerUid: string;
  isGuest: boolean;
  visitorName?: string;
  visitorEmail?: string;
  visitorPhone?: string;
  durationSeconds: number;
  turnCount: number;
  escalationSuggested: boolean;
  summary: string;
  transcript: string[];
  status: 'New' | 'Reviewed' | 'Archived';
  webhookNotified?: boolean;
  ownerTaskSynced?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export type LeadStatus = 'New' | 'Contacted' | 'Scheduled' | 'Closed';

export interface OwnerNotificationRecord {
  id?: string;
  recipientEmail: 'furtheraptitudes@gmail.com' | 'natemina@gmail.com' | 'dominnately@gmail.com';
  sourceCollection: 'consultations' | 'hireInquiries' | 'guestSubmissions' | 'voiceSessions';
  sourceDocId: string;
  sourceType: 'pure_computers' | 'hire_me' | 'ai_voice' | 'meet_chat';
  title: string;
  summary: string;
  visitorName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  suggestedTaskTitle: string;
  needsGoogleTask: boolean;
  taskSynced: boolean;
  googleTaskId?: string;
  webhookDispatched: boolean;
  read: boolean;
  leadStatus?: LeadStatus;
  createdByUid: string;
  createdAt?: any;
  updatedAt?: any;
}

// ============================================================================
// Form Configuration (Eliminates unnecessary pre-write getDoc when cached)
// ============================================================================

export const saveFormConfig = async (
  input: Omit<FormConfigRecord, 'id' | 'updatedAt'> & { existingCreatedAt?: any }
): Promise<FormConfigRecord> => {
  const userId = assertValidUid(input.userId);
  const scope: FormConfigScope = input.scope === 'hire_me' ? 'hire_me' : 'pure_computers';
  const docId = `${userId}_${scope}`;
  const path = `formConfigs/${docId}`;
  const docRef = doc(db, 'formConfigs', docId);

  const sanitizedFormId = clampStr(input.formId, 256).replace(/[^a-zA-Z0-9_\-]/g, '_');
  if (sanitizedFormId.length < 3) {
    throw new Error('Invalid Google Form ID.');
  }

  const responderUri = clampStr(input.responderUri, 512);
  const title = clampStr(input.title, 200) || 'Google Form';
  const createdByEmail = clampStr(input.createdByEmail, 150) || 'unknown@google.com';
  const sourceType = input.sourceType === 'linked_existing' ? 'linked_existing' : 'auto_created';

  try {
    let createdAtValue = input.existingCreatedAt || input.createdAt;
    if (!createdAtValue) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        createdAtValue = existingSnap.data()?.createdAt;
      }
    }

    if (createdAtValue) {
      await updateDoc(docRef, {
        formId: sanitizedFormId,
        responderUri,
        title,
        createdByEmail,
        sourceType,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        userId,
        scope,
        formId: sanitizedFormId,
        responderUri,
        title,
        createdByEmail,
        sourceType,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: docId,
      userId,
      scope,
      formId: sanitizedFormId,
      responderUri,
      title,
      createdByEmail,
      sourceType,
      createdAt: createdAtValue || new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const fetchFormConfig = async (
  userId: string,
  scope: FormConfigScope
): Promise<FormConfigRecord | null> => {
  if (!userId || !ID_PATTERN.test(userId)) return null;
  const docId = `${userId}_${scope}`;
  const path = `formConfigs/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'formConfigs', docId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as FormConfigRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
};

// ============================================================================
// Batched Atomic Submissions (Record + OwnerNotification in 1 writeBatch)
// ============================================================================

export interface BatchNotificationMeta {
  title: string;
  summary: string;
  suggestedTaskTitle: string;
  googleTaskId?: string;
  webhookDispatched: boolean;
  sourceType?: 'pure_computers' | 'hire_me' | 'ai_voice' | 'meet_chat';
}

export const submitConsultationBatch = async (
  req: Omit<ConsultationRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
  notifMeta?: BatchNotificationMeta
): Promise<{ docId: string; notificationId: string }> => {
  const userId = assertValidUid(req.userId);
  const validCategories = ['build', 'repair', 'it', 'data'] as const;
  const serviceCategory = validCategories.includes(req.serviceCategory)
    ? req.serviceCategory
    : 'repair';

  const ticketRef = doc(collection(db, 'consultations'));
  const notifRef = doc(collection(db, 'ownerNotifications'));
  const batch = writeBatch(db);

  const cleanUserEmail = clampStr(req.userEmail, 150);
  const safeUserEmail = cleanUserEmail.length >= 3 ? cleanUserEmail : 'no-email@visitor.local';
  const cleanUserName = clampStr(req.userName, 150) || 'Visitor';
  const cleanPhone = clampStr(req.phone, 50);
  const safePhone = cleanPhone.length >= 3 ? cleanPhone : 'Not provided';
  const cleanPreferredDateTime = clampStr(req.preferredDateTime, 64);

  const ticketPayload: Record<string, unknown> = {
    userId,
    userEmail: safeUserEmail,
    userName: cleanUserName,
    serviceCategory,
    remoteOnly: Boolean(req.remoteOnly),
    details: clampStr(req.details, 4000),
    phone: safePhone,
    status: cleanPreferredDateTime ? 'Scheduled' : 'Pending Review',
    googleFormSubmitted: Boolean(req.googleFormSubmitted),
    gmailAlertSent: Boolean(req.gmailAlertSent),
    googleTaskCreated: Boolean(req.googleTaskCreated),
    contactLabeled: Boolean(req.contactLabeled),
    webhookNotified: Boolean(req.webhookNotified ?? notifMeta?.webhookDispatched),
    createdAt: serverTimestamp(),
  };

  if (cleanPreferredDateTime) {
    ticketPayload.preferredDateTime = cleanPreferredDateTime;
  }
  if (req.calendarEventLink) {
    ticketPayload.calendarEventLink = clampStr(req.calendarEventLink, 512);
  }

  batch.set(ticketRef, ticketPayload);

  const notifPayload: Record<string, unknown> = {
    recipientEmail: PRIMARY_OWNER_INBOX,
    sourceCollection: 'consultations',
    sourceDocId: ticketRef.id,
    sourceType: notifMeta?.sourceType || 'pure_computers',
    title:
      clampStr(notifMeta?.title, 200) ||
      clampStr(`New Pure Computers Request (${serviceCategory})`, 200),
    summary: clampStr(notifMeta?.summary || req.details || 'Service inquiry', 1000),
    visitorName: cleanUserName,
    visitorEmail: safeUserEmail,
    visitorPhone: safePhone,
    suggestedTaskTitle:
      clampStr(notifMeta?.suggestedTaskTitle, 220) ||
      clampStr(`Reply to ${cleanUserName} — Pure Computers`, 220),
    needsGoogleTask: true,
    taskSynced: Boolean(req.googleTaskCreated || notifMeta?.googleTaskId),
    webhookDispatched: Boolean(notifMeta?.webhookDispatched),
    read: false,
    createdByUid: userId,
    createdAt: serverTimestamp(),
  };
  const cleanTaskId = clampStr(notifMeta?.googleTaskId, 128);
  if (cleanTaskId) {
    notifPayload.googleTaskId = cleanTaskId;
  }

  batch.set(notifRef, notifPayload);

  try {
    await batch.commit();
    return { docId: ticketRef.id, notificationId: notifRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `consultations/${ticketRef.id}`);
  }
};

export const saveConsultationRequest = async (
  req: Omit<ConsultationRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> => {
  const { docId } = await submitConsultationBatch(req);
  return docId;
};

export const submitHireInquiryBatch = async (
  req: Omit<HireInquiryRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
  notifMeta?: BatchNotificationMeta
): Promise<{ docId: string; notificationId: string }> => {
  const userId = assertValidUid(req.userId);
  const validTypes = ['employer', 'contract', 'portfolio_build'] as const;
  const inquiryType = validTypes.includes(req.inquiryType) ? req.inquiryType : 'contract';

  const inquiryRef = doc(collection(db, 'hireInquiries'));
  const notifRef = doc(collection(db, 'ownerNotifications'));
  const batch = writeBatch(db);

  const cleanName = clampStr(req.name, 150) || 'Visitor';
  const cleanEmail = clampStr(req.email, 150);
  const safeEmail = cleanEmail.length >= 3 ? cleanEmail : 'no-email@visitor.local';
  const cleanLocation = clampStr(req.location, 150) || 'Unspecified';
  const cleanPreferredDateTime = clampStr(req.preferredDateTime, 64);

  const payload: Record<string, unknown> = {
    userId,
    name: cleanName,
    email: safeEmail,
    location: cleanLocation,
    inquiryType,
    message: clampStr(req.message, 4000),
    status: cleanPreferredDateTime ? 'Scheduled' : 'New',
    googleFormSubmitted: Boolean(req.googleFormSubmitted),
    gmailAlertSent: Boolean(req.gmailAlertSent),
    googleTaskCreated: Boolean(req.googleTaskCreated),
    contactLabeled: Boolean(req.contactLabeled),
    webhookNotified: Boolean(req.webhookNotified ?? notifMeta?.webhookDispatched),
    createdAt: serverTimestamp(),
  };

  if (req.phone) payload.phone = clampStr(req.phone, 50);
  if (req.organization) payload.organization = clampStr(req.organization, 150);
  if (req.budgetOrTimeline) payload.budgetOrTimeline = clampStr(req.budgetOrTimeline, 150);
  if (cleanPreferredDateTime) payload.preferredDateTime = cleanPreferredDateTime;
  if (req.calendarEventLink) payload.calendarEventLink = clampStr(req.calendarEventLink, 512);

  batch.set(inquiryRef, payload);

  const notifPayload: Record<string, unknown> = {
    recipientEmail: PRIMARY_OWNER_INBOX,
    sourceCollection: 'hireInquiries',
    sourceDocId: inquiryRef.id,
    sourceType: notifMeta?.sourceType || 'hire_me',
    title:
      clampStr(notifMeta?.title, 200) ||
      clampStr(`New Contact / Hire Inquiry (${inquiryType})`, 200),
    summary: clampStr(notifMeta?.summary || req.message || 'Hire / Contact inquiry', 1000),
    visitorName: cleanName,
    visitorEmail: safeEmail,
    visitorPhone: clampStr(req.phone || '', 50),
    suggestedTaskTitle:
      clampStr(notifMeta?.suggestedTaskTitle, 220) ||
      clampStr(`Reply to ${cleanName} — Hire / Contact Me`, 220),
    needsGoogleTask: true,
    taskSynced: Boolean(req.googleTaskCreated || notifMeta?.googleTaskId),
    webhookDispatched: Boolean(notifMeta?.webhookDispatched),
    read: false,
    createdByUid: userId,
    createdAt: serverTimestamp(),
  };
  const cleanTaskId = clampStr(notifMeta?.googleTaskId, 128);
  if (cleanTaskId) {
    notifPayload.googleTaskId = cleanTaskId;
  }

  batch.set(notifRef, notifPayload);

  try {
    await batch.commit();
    return { docId: inquiryRef.id, notificationId: notifRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `hireInquiries/${inquiryRef.id}`);
  }
};

export const saveHireInquiry = async (
  req: Omit<HireInquiryRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> => {
  const { docId } = await submitHireInquiryBatch(req);
  return docId;
};

export const submitGuestIntakeBatch = async (
  req: Omit<GuestIntakeRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
  notifMeta?: BatchNotificationMeta
): Promise<{ docId: string; notificationId: string }> => {
  const guestRef = doc(collection(db, 'guestSubmissions'));
  const notifRef = doc(collection(db, 'ownerNotifications'));
  const batch = writeBatch(db);

  const scope =
    req.scope === 'pure_computers' || req.scope === 'hire_me' || req.scope === 'meet_chat_request'
      ? req.scope
      : 'pure_computers';

  const cleanName = clampStr(req.name, 150) || 'Guest Visitor';
  const cleanEmail = clampStr(req.email, 150);
  const safeEmail = cleanEmail.length >= 3 ? cleanEmail : 'guest@visitor.local';
  const cleanCategory = clampStr(req.category, 64) || 'general';
  const cleanCategoryLabel = clampStr(req.categoryLabel, 150) || 'General Inquiry';
  const cleanPreferredDateTime = clampStr(req.preferredDateTime, 64);

  const guestPayload: Record<string, unknown> = {
    scope,
    name: cleanName,
    email: safeEmail,
    category: cleanCategory,
    categoryLabel: cleanCategoryLabel,
    remoteOnly: Boolean(req.remoteOnly),
    details: clampStr(req.details, 4000),
    status: cleanPreferredDateTime ? 'Scheduled' : 'Pending Review',
    googleFormSubmitted: Boolean(req.googleFormSubmitted),
    webhookNotified: Boolean(req.webhookNotified ?? notifMeta?.webhookDispatched),
    ownerTaskSynced: Boolean(req.ownerTaskSynced),
    createdAt: serverTimestamp(),
  };

  const cleanPhone = clampStr(req.phone, 50);
  if (cleanPhone) guestPayload.phone = cleanPhone;
  const cleanLocation = clampStr(req.location, 150);
  if (cleanLocation) guestPayload.location = cleanLocation;
  const cleanOrg = clampStr(req.organization, 150);
  if (cleanOrg) guestPayload.organization = cleanOrg;
  const cleanBudget = clampStr(req.budgetOrTimeline, 150);
  if (cleanBudget) guestPayload.budgetOrTimeline = cleanBudget;
  if (cleanPreferredDateTime) guestPayload.preferredDateTime = cleanPreferredDateTime;
  if (req.channel === 'form' || req.channel === 'meet' || req.channel === 'chat') {
    guestPayload.channel = req.channel;
  }
  const cleanMeetUri = clampStr(req.meetUri, 512);
  if (cleanMeetUri) guestPayload.meetUri = cleanMeetUri;

  batch.set(guestRef, guestPayload);

  const notifSourceType =
    notifMeta?.sourceType || (scope === 'meet_chat_request' ? 'meet_chat' : scope);

  const notifPayload: Record<string, unknown> = {
    recipientEmail: PRIMARY_OWNER_INBOX,
    sourceCollection: 'guestSubmissions',
    sourceDocId: guestRef.id,
    sourceType: notifSourceType,
    title:
      clampStr(notifMeta?.title, 200) ||
      clampStr(`New Guest Submission — ${cleanCategoryLabel}`, 200),
    summary: clampStr(notifMeta?.summary || req.details || 'Guest submission', 1000),
    visitorName: cleanName,
    visitorEmail: safeEmail,
    visitorPhone: cleanPhone,
    suggestedTaskTitle:
      clampStr(notifMeta?.suggestedTaskTitle, 220) ||
      clampStr(`Follow up with ${cleanName} (${cleanCategoryLabel})`, 220),
    needsGoogleTask: true,
    taskSynced: Boolean(notifMeta?.googleTaskId),
    webhookDispatched: Boolean(notifMeta?.webhookDispatched),
    read: false,
    createdByUid: 'guest',
    createdAt: serverTimestamp(),
  };
  const cleanTaskId = clampStr(notifMeta?.googleTaskId, 128);
  if (cleanTaskId) {
    notifPayload.googleTaskId = cleanTaskId;
  }

  batch.set(notifRef, notifPayload);

  try {
    await batch.commit();
    return { docId: guestRef.id, notificationId: notifRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `guestSubmissions/${guestRef.id}`);
  }
};

export const saveVoiceConversationBatch = async (
  input: {
    userId?: string | null;
    emailVerified?: boolean;
    visitorName?: string;
    visitorEmail?: string;
    visitorPhone?: string;
    durationSeconds: number;
    escalationSuggested: boolean;
    summary: string;
    transcript: string[];
    webhookNotified?: boolean;
    googleTaskId?: string;
  }
): Promise<{ docId: string; notificationId: string }> => {
  const canUseAuthUid =
    Boolean(input.userId) &&
    Boolean(input.emailVerified) &&
    ID_PATTERN.test(String(input.userId));

  const isGuest = !canUseAuthUid;
  const ownerUid = isGuest ? 'guest' : assertValidUid(String(input.userId));

  const cleanLines = input.transcript
    .map((line) => clampStr(line, 680))
    .filter(Boolean)
    .slice(0, 80);

  if (cleanLines.length === 0) {
    cleanLines.push('[AI Voice] Session started');
  }

  const sessionRef = doc(collection(db, 'voiceSessions'));
  const notifRef = doc(collection(db, 'ownerNotifications'));
  const batch = writeBatch(db);

  const durationSeconds = Math.max(0, Math.min(86400, Math.round(input.durationSeconds || 0)));
  const turnCount = Math.max(1, Math.min(80, Math.round(cleanLines.length)));
  const summary = clampStr(input.summary, 1000) || 'AI Voice Troubleshooting Session';

  const voicePayload: Record<string, unknown> = {
    ownerUid,
    isGuest,
    durationSeconds,
    turnCount,
    escalationSuggested: Boolean(input.escalationSuggested),
    summary,
    transcript: cleanLines,
    status: 'New',
    webhookNotified: Boolean(input.webhookNotified),
    ownerTaskSynced: Boolean(input.googleTaskId),
    createdAt: serverTimestamp(),
  };

  if (input.visitorName) voicePayload.visitorName = clampStr(input.visitorName, 150);
  if (input.visitorEmail) voicePayload.visitorEmail = clampStr(input.visitorEmail, 150);
  if (input.visitorPhone) voicePayload.visitorPhone = clampStr(input.visitorPhone, 50);

  batch.set(sessionRef, voicePayload);

  const callerLabel = clampStr(input.visitorName || input.visitorEmail || 'AI Voice Visitor', 150);
  const notifPayload: Record<string, unknown> = {
    recipientEmail: PRIMARY_OWNER_INBOX,
    sourceCollection: 'voiceSessions',
    sourceDocId: sessionRef.id,
    sourceType: 'ai_voice',
    title: clampStr(
      `AI Voice Conversation (${turnCount} turn${turnCount === 1 ? '' : 's'}, ${durationSeconds}s)`,
      200
    ),
    summary,
    visitorName: callerLabel,
    visitorEmail: clampStr(input.visitorEmail || '', 150),
    visitorPhone: clampStr(input.visitorPhone || '', 50),
    suggestedTaskTitle: clampStr(
      `Follow up AI Voice chat with ${callerLabel} (${durationSeconds}s)`,
      220
    ),
    needsGoogleTask: true,
    taskSynced: Boolean(input.googleTaskId),
    webhookDispatched: Boolean(input.webhookNotified),
    read: false,
    createdByUid: ownerUid,
    createdAt: serverTimestamp(),
  };
  if (input.googleTaskId) {
    notifPayload.googleTaskId = clampStr(input.googleTaskId, 128);
  }

  batch.set(notifRef, notifPayload);

  try {
    await batch.commit();
    return { docId: sessionRef.id, notificationId: notifRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `voiceSessions/${sessionRef.id}`);
  }
};

// ============================================================================
// Cursor-Paginated Server-Ordered Queries (Composite Index + Safe Fallback)
// ============================================================================

async function runPaginatedQuery<T extends { createdAt?: any }>(
  path: string,
  filterConstraints: any[],
  pageSize: number,
  cursor: QueryDocumentSnapshot<DocumentData> | null
): Promise<PaginatedResult<T>> {
  try {
    const constraints: any[] = [
      ...filterConstraints,
      orderBy('createdAt', 'desc'),
      limit(pageSize + 1),
    ];
    if (cursor) {
      constraints.push(startAfter(cursor));
    }
    const q = query(collection(db, path), ...constraints);
    const snapshot = await getDocs(q);
    const docs = snapshot.docs;
    const hasMore = docs.length > pageSize;
    const sliced = hasMore ? docs.slice(0, pageSize) : docs;
    return {
      items: sliced.map((d) => ({ id: d.id, ...d.data() } as unknown as T)),
      lastDoc: sliced.length > 0 ? sliced[sliced.length - 1] : null,
      hasMore,
    };
  } catch (error: any) {
    const msg = error instanceof Error ? error.message : String(error);
    if (error?.code === 'failed-precondition' || msg.toLowerCase().includes('requires an index')) {
      console.warn(`Firestore composite index pending for ${path}; falling back to bounded query.`, msg);
      const fallbackQ = query(collection(db, path), ...filterConstraints, limit(pageSize));
      const fallbackSnap = await getDocs(fallbackQ);
      const items = fallbackSnap.docs
        .map((d) => ({ id: d.id, ...d.data() } as unknown as T))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });
      return { items, lastDoc: null, hasMore: false };
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export const fetchUserConsultationsPage = async (
  userId: string,
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<ConsultationRequest>> => {
  if (!userId || !ID_PATTERN.test(userId)) {
    return { items: [], lastDoc: null, hasMore: false };
  }
  return runPaginatedQuery<ConsultationRequest>(
    'consultations',
    [where('userId', '==', userId)],
    pageSize,
    cursor
  );
};

export const fetchUserConsultations = async (userId: string): Promise<ConsultationRequest[]> => {
  const page = await fetchUserConsultationsPage(userId, 10, null);
  return page.items;
};

export const fetchUserHireInquiriesPage = async (
  userId: string,
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<HireInquiryRecord>> => {
  if (!userId || !ID_PATTERN.test(userId)) {
    return { items: [], lastDoc: null, hasMore: false };
  }
  return runPaginatedQuery<HireInquiryRecord>(
    'hireInquiries',
    [where('userId', '==', userId)],
    pageSize,
    cursor
  );
};

export const fetchUserHireInquiries = async (userId: string): Promise<HireInquiryRecord[]> => {
  const page = await fetchUserHireInquiriesPage(userId, 10, null);
  return page.items;
};

export const fetchUserVoiceSessionsPage = async (
  userId: string,
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<VoiceSessionRecord>> => {
  if (!userId || !ID_PATTERN.test(userId)) {
    return { items: [], lastDoc: null, hasMore: false };
  }
  return runPaginatedQuery<VoiceSessionRecord>(
    'voiceSessions',
    [where('ownerUid', '==', userId)],
    pageSize,
    cursor
  );
};

export const fetchOwnerGuestVoiceSessionsPage = async (
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<VoiceSessionRecord>> => {
  return runPaginatedQuery<VoiceSessionRecord>(
    'voiceSessions',
    [where('ownerUid', '==', 'guest')],
    pageSize,
    cursor
  );
};

export const fetchOwnerNotificationsPage = async (
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<OwnerNotificationRecord>> => {
  return runPaginatedQuery<OwnerNotificationRecord>(
    'ownerNotifications',
    [where('recipientEmail', '==', PRIMARY_OWNER_INBOX)],
    pageSize,
    cursor
  );
};

export const fetchOwnerGuestSubmissionsPage = async (
  pageSize = 10,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null
): Promise<PaginatedResult<GuestIntakeRecord>> => {
  return runPaginatedQuery<GuestIntakeRecord>('guestSubmissions', [], pageSize, cursor);
};

export const batchMarkNotificationsTaskSynced = async (
  updates: Array<{ notificationId: string; googleTaskId: string }>
): Promise<void> => {
  if (updates.length === 0) return;
  const batch = writeBatch(db);
  for (const item of updates.slice(0, 50)) {
    if (!item.notificationId || !ID_PATTERN.test(item.notificationId)) continue;
    batch.update(doc(db, 'ownerNotifications', item.notificationId), {
      taskSynced: true,
      read: true,
      googleTaskId: clampStr(item.googleTaskId, 128),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'ownerNotifications');
  }
};

export const markOwnerNotificationRead = async (notificationId: string): Promise<void> => {
  if (!notificationId || !ID_PATTERN.test(notificationId)) return;
  const path = `ownerNotifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'ownerNotifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const updateOwnerNotificationLeadStatus = async (
  notificationId: string,
  leadStatus: LeadStatus
): Promise<void> => {
  if (!notificationId || !ID_PATTERN.test(notificationId)) return;
  const path = `ownerNotifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'ownerNotifications', notificationId), {
      leadStatus,
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const updateGuestSubmissionStatus = async (
  submissionId: string,
  status: GuestIntakeRecord['status']
): Promise<void> => {
  if (!submissionId || !ID_PATTERN.test(submissionId)) return;
  const path = `guestSubmissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'guestSubmissions', submissionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const updateVoiceSessionStatus = async (
  sessionId: string,
  status: VoiceSessionRecord['status']
): Promise<void> => {
  if (!sessionId || !ID_PATTERN.test(sessionId)) return;
  const path = `voiceSessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'voiceSessions', sessionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const fetchSiteVisits = async (): Promise<number | null> => {
  const ref = doc(db, 'siteMetrics', 'visitors');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return 0;
    const raw = snap.data()?.count;
    return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
  } catch (error) {
    console.warn('Unable to fetch site visits:', error);
    return null;
  }
};

export const incrementSiteVisits = async (): Promise<number | null> => {
  const ref = doc(db, 'siteMetrics', 'visitors');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        count: 1,
        updatedAt: serverTimestamp(),
      });
      return 1;
    }
    await updateDoc(ref, {
      count: increment(1),
      updatedAt: serverTimestamp(),
    });
    const current = snap.data()?.count;
    return typeof current === 'number' && Number.isFinite(current) ? current + 1 : null;
  } catch (error) {
    console.warn('Unable to increment site visits:', error);
    return null;
  }
};
