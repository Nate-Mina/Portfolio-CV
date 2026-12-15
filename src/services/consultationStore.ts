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
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const configuredDbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = configuredDbId ? getFirestore(app, configuredDbId) : getFirestore(app);
export const auth = getAuth(app);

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
  createdAt?: any;
  updatedAt?: any;
}

export const saveFormConfig = async (
  input: Omit<FormConfigRecord, 'id' | 'createdAt' | 'updatedAt'>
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
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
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

export const saveConsultationRequest = async (
  req: Omit<ConsultationRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> => {
  const userId = assertValidUid(req.userId);
  const validCategories = ['build', 'repair', 'it', 'data'] as const;
  const serviceCategory = validCategories.includes(req.serviceCategory)
    ? req.serviceCategory
    : 'repair';

  const newDocRef = doc(collection(db, 'consultations'));
  const path = `consultations/${newDocRef.id}`;

  const payload: Record<string, unknown> = {
    userId,
    userEmail: clampStr(req.userEmail, 150),
    userName: clampStr(req.userName, 150),
    serviceCategory,
    remoteOnly: Boolean(req.remoteOnly),
    details: clampStr(req.details, 4000),
    phone: clampStr(req.phone, 50) || 'Not provided',
    status: req.preferredDateTime ? 'Scheduled' : 'Pending Review',
    googleFormSubmitted: Boolean(req.googleFormSubmitted),
    gmailAlertSent: Boolean(req.gmailAlertSent),
    googleTaskCreated: Boolean(req.googleTaskCreated),
    contactLabeled: Boolean(req.contactLabeled),
    createdAt: serverTimestamp(),
  };

  if (req.preferredDateTime) {
    payload.preferredDateTime = clampStr(req.preferredDateTime, 64);
  }
  if (req.calendarEventLink) {
    payload.calendarEventLink = clampStr(req.calendarEventLink, 512);
  }

  try {
    await setDoc(newDocRef, payload);
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const fetchUserConsultations = async (userId: string): Promise<ConsultationRequest[]> => {
  if (!userId || !ID_PATTERN.test(userId)) return [];
  const path = 'consultations';
  try {
    const q = query(collection(db, path), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const results: ConsultationRequest[] = [];
    snapshot.forEach((d) => {
      results.push({ id: d.id, ...d.data() } as ConsultationRequest);
    });
    return results.sort((a, b) => {
      const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};

export const saveHireInquiry = async (
  req: Omit<HireInquiryRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> => {
  const userId = assertValidUid(req.userId);
  const validTypes = ['employer', 'contract', 'portfolio_build'] as const;
  const inquiryType = validTypes.includes(req.inquiryType) ? req.inquiryType : 'contract';

  const newDocRef = doc(collection(db, 'hireInquiries'));
  const path = `hireInquiries/${newDocRef.id}`;

  const payload: Record<string, unknown> = {
    userId,
    name: clampStr(req.name, 150),
    email: clampStr(req.email, 150),
    location: clampStr(req.location, 150),
    inquiryType,
    message: clampStr(req.message, 4000),
    status: req.preferredDateTime ? 'Scheduled' : 'New',
    googleFormSubmitted: Boolean(req.googleFormSubmitted),
    gmailAlertSent: Boolean(req.gmailAlertSent),
    googleTaskCreated: Boolean(req.googleTaskCreated),
    contactLabeled: Boolean(req.contactLabeled),
    createdAt: serverTimestamp(),
  };

  if (req.phone) payload.phone = clampStr(req.phone, 50);
  if (req.organization) payload.organization = clampStr(req.organization, 150);
  if (req.budgetOrTimeline) payload.budgetOrTimeline = clampStr(req.budgetOrTimeline, 150);
  if (req.preferredDateTime) payload.preferredDateTime = clampStr(req.preferredDateTime, 64);
  if (req.calendarEventLink) payload.calendarEventLink = clampStr(req.calendarEventLink, 512);

  try {
    await setDoc(newDocRef, payload);
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const fetchUserHireInquiries = async (userId: string): Promise<HireInquiryRecord[]> => {
  if (!userId || !ID_PATTERN.test(userId)) return [];
  const path = 'hireInquiries';
  try {
    const q = query(collection(db, path), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const results: HireInquiryRecord[] = [];
    snapshot.forEach((d) => {
      results.push({ id: d.id, ...d.data() } as HireInquiryRecord);
    });
    return results.sort((a, b) => {
      const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
};
