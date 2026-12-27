import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  auth,
  saveFormConfig,
  fetchFormConfig,
  submitConsultationBatch,
  submitHireInquiryBatch,
  submitGuestIntakeBatch,
  saveVoiceConversationBatch,
  batchMarkNotificationsTaskSynced,
  FormConfigRecord,
  FormConfigScope,
  OwnerNotificationRecord,
} from './consultationStore';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.body.readonly',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/meetings.space.readonly',
  'https://www.googleapis.com/auth/meetings.space.settings',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
  'https://www.googleapis.com/auth/chat.delete',
  'https://www.googleapis.com/auth/chat.memberships',
  'https://www.googleapis.com/auth/chat.memberships.readonly',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/chat.messages.create',
  'https://www.googleapis.com/auth/chat.messages.reactions',
  'https://www.googleapis.com/auth/chat.messages.reactions.create',
  'https://www.googleapis.com/auth/chat.messages.reactions.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.spaces.create',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.users.readstate',
  'https://www.googleapis.com/auth/chat.users.readstate.readonly',
  'https://www.googleapis.com/auth/chat.users.sections',
  'https://www.googleapis.com/auth/chat.users.sections.readonly',
  'https://www.googleapis.com/auth/chat.users.spacesettings',
] as const;

const provider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Strictly in-memory OAuth access token cache (never persisted to localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedSignedInEmail: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      cachedSignedInEmail = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Workspace access token from sign-in.');
    }
    cachedAccessToken = credential.accessToken;
    cachedSignedInEmail = result.user.email || null;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
      console.warn('Google Sign-In popup closed by user.');
      return null;
    }
    console.error('Google Sign-In error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getCurrentAuthUser = (): User | null => {
  return auth.currentUser;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
  cachedSignedInEmail = null;
};

// ============================================================================
// People API (Signed-In Email + "Customers from form" Contacts Labeling)
// ============================================================================

export const getSignedInWorkspaceEmail = async (
  accessToken: string,
  fallbackEmail?: string | null
): Promise<string> => {
  if (cachedSignedInEmail) return cachedSignedInEmail;
  if (auth.currentUser?.email) {
    cachedSignedInEmail = auth.currentUser.email;
    return auth.currentUser.email;
  }
  try {
    const res = await fetch(
      'https://people.googleapis.com/v1/people/me?personFields=emailAddresses,names',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (res.ok) {
      const data = await res.json();
      const email = data?.emailAddresses?.[0]?.value;
      if (email) {
        cachedSignedInEmail = email;
        return email;
      }
    }
  } catch (err) {
    console.warn('People API email lookup fallback used:', err);
  }
  return fallbackEmail || '';
};

export const CUSTOMERS_CONTACT_LABEL = 'Customers from form';

async function getOrCreateCustomersContactGroup(accessToken: string): Promise<string> {
  const listRes = await fetch(
    'https://people.googleapis.com/v1/contactGroups?pageSize=200',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) {
    const txt = await listRes.text();
    throw new Error(`Unable to fetch Google Contact groups (${listRes.status}): ${txt}`);
  }
  const listData = await listRes.json();
  const groups: Array<{ resourceName?: string; name?: string; formattedName?: string; groupType?: string }> =
    listData.contactGroups || [];

  const existingGroup = groups.find(
    (g) =>
      g.groupType === 'USER_CONTACT_GROUP' &&
      (g.formattedName || g.name || '').trim().toLowerCase() === CUSTOMERS_CONTACT_LABEL.toLowerCase()
  );

  if (existingGroup?.resourceName) {
    return existingGroup.resourceName;
  }

  const createRes = await fetch('https://people.googleapis.com/v1/contactGroups', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contactGroup: { name: CUSTOMERS_CONTACT_LABEL },
    }),
  });

  if (!createRes.ok) {
    const txt = await createRes.text();
    throw new Error(`Failed to create "${CUSTOMERS_CONTACT_LABEL}" label (${createRes.status}): ${txt}`);
  }

  const created = await createRes.json();
  if (!created?.resourceName) {
    throw new Error(`Created contact group without resourceName.`);
  }
  return created.resourceName;
}

export interface AddCustomerContactInput {
  name: string;
  email: string;
  phone?: string;
  organization?: string;
  location?: string;
  notes?: string;
}

export interface AddCustomerContactResult {
  resourceName: string;
  groupResourceName: string;
  labelName: string;
  action: 'created' | 'labeled_existing';
}

export const addCustomerToContactsGroup = async (
  accessToken: string,
  contact: AddCustomerContactInput
): Promise<AddCustomerContactResult> => {
  const groupResourceName = await getOrCreateCustomersContactGroup(accessToken);
  const safeEmail = contact.email.trim();

  // Search existing contacts to prevent duplicates
  let existingResourceName: string | null = null;
  let alreadyLabeled = false;
  try {
    const searchRes = await fetch(
      `https://people.googleapis.com/v1/people:searchContacts?query=${encodeURIComponent(
        safeEmail
      )}&readMask=names,emailAddresses,phoneNumbers,memberships`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (searchRes.ok) {
      const searchJson = await searchRes.json();
      const firstMatch = searchJson?.results?.[0]?.person;
      if (firstMatch?.resourceName) {
        existingResourceName = firstMatch.resourceName;
        const memberships: any[] = firstMatch.memberships || [];
        alreadyLabeled = memberships.some(
          (m) => m?.contactGroupMembership?.contactGroupResourceName === groupResourceName
        );
      }
    }
  } catch (err) {
    console.warn('Contact search error, proceeding with creation:', err);
  }

  if (existingResourceName) {
    if (!alreadyLabeled) {
      const modifyRes = await fetch(
        `https://people.googleapis.com/v1/${groupResourceName}/members:modify`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            resourceNamesToAdd: [existingResourceName],
          }),
        }
      );
      if (!modifyRes.ok) {
        const txt = await modifyRes.text();
        throw new Error(`Failed to apply "${CUSTOMERS_CONTACT_LABEL}" label (${modifyRes.status}): ${txt}`);
      }
    }
    return {
      resourceName: existingResourceName,
      groupResourceName,
      labelName: CUSTOMERS_CONTACT_LABEL,
      action: 'labeled_existing',
    };
  }

  const parts = contact.name.trim().split(/\s+/);
  const givenName = parts[0] || contact.name.trim() || 'Customer';
  const familyName = parts.length > 1 ? parts.slice(1).join(' ') : '';

  const payload: Record<string, any> = {
    names: [{ givenName, ...(familyName ? { familyName } : {}) }],
    emailAddresses: [{ value: safeEmail, type: 'work' }],
    memberships: [{ contactGroupMembership: { contactGroupResourceName: groupResourceName } }],
  };

  if (contact.phone?.trim()) {
    payload.phoneNumbers = [{ value: contact.phone.trim(), type: 'mobile' }];
  }
  if (contact.organization?.trim()) {
    payload.organizations = [{ name: contact.organization.trim() }];
  }
  const bioLines = [
    contact.location?.trim() ? `Location: ${contact.location.trim()}` : '',
    contact.notes?.trim() ? contact.notes.trim() : '',
  ].filter(Boolean);
  if (bioLines.length > 0) {
    payload.biographies = [{ value: bioLines.join('\n'), contentType: 'TEXT_PLAIN' }];
  }

  const createContactRes = await fetch('https://people.googleapis.com/v1/people:createContact', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!createContactRes.ok) {
    const txt = await createContactRes.text();
    throw new Error(`Failed to create Google Contact (${createContactRes.status}): ${txt}`);
  }

  const createdPerson = await createContactRes.json();
  return {
    resourceName: createdPerson.resourceName,
    groupResourceName,
    labelName: CUSTOMERS_CONTACT_LABEL,
    action: 'created',
  };
};

// ============================================================================
// Gmail API (RFC-2822 UTF-8 Base64url Send)
// ============================================================================

function sanitizeHeader(val: string): string {
  return val.replace(/[\r\n]+/g, ' ').trim();
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export interface SendGmailInput {
  to: string;
  subject: string;
  textBody: string;
  cc?: string;
  replyTo?: string;
}

export const sendGmailMessage = async (
  accessToken: string,
  email: SendGmailInput
): Promise<{ id: string; threadId?: string }> => {
  const headers = [
    `To: ${sanitizeHeader(email.to)}`,
    email.cc ? `Cc: ${sanitizeHeader(email.cc)}` : null,
    email.replyTo ? `Reply-To: ${sanitizeHeader(email.replyTo)}` : null,
    `Subject: ${sanitizeHeader(email.subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
  ]
    .filter(Boolean)
    .join('\r\n');

  const rawMime = `${headers}\r\n\r\n${email.textBody}`;
  const raw = toBase64Url(rawMime);

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${errTxt}`);
  }

  return res.json();
};

// ============================================================================
// Google Calendar API (30-Minute Callback / Work Event)
// ============================================================================

export interface CalendarCallbackEvent {
  id: string;
  htmlLink: string;
  summary: string;
  start: string;
  end: string;
}

export const createCallbackCalendarEvent = async (
  accessToken: string,
  params: {
    summary: string;
    description: string;
    startDateTimeLocal: string;
    attendeeEmail?: string;
    durationMinutes?: number;
  }
): Promise<CalendarCallbackEvent> => {
  const start = new Date(params.startDateTimeLocal);
  if (Number.isNaN(start.getTime())) {
    throw new Error('Invalid callback date/time selected.');
  }
  const durationMs = (params.durationMinutes ?? 30) * 60 * 1000;
  const end = new Date(start.getTime() + durationMs);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';

  const eventBody: Record<string, any> = {
    summary: params.summary,
    description: params.description,
    start: {
      dateTime: start.toISOString(),
      timeZone,
    },
    end: {
      dateTime: end.toISOString(),
      timeZone,
    },
    reminders: { useDefault: true },
  };

  if (params.attendeeEmail && params.attendeeEmail.includes('@')) {
    eventBody.attendees = [{ email: params.attendeeEmail.trim() }];
  }

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventBody),
    }
  );

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`Google Calendar event creation failed (${res.status}): ${errTxt}`);
  }

  const created = await res.json();
  return {
    id: created.id,
    htmlLink: created.htmlLink,
    summary: created.summary || params.summary,
    start: start.toISOString(),
    end: end.toISOString(),
  };
};

// ============================================================================
// Google Tasks API
// ============================================================================

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'needsAction' | 'completed';
  updated?: string;
}

export const createGoogleTask = async (
  accessToken: string,
  title: string,
  notes: string,
  dueDateStr?: string
): Promise<GoogleTaskItem | null> => {
  try {
    const body: Record<string, string> = { title, notes };
    if (dueDateStr) {
      const parsedDue = new Date(dueDateStr);
      if (!Number.isNaN(parsedDue.getTime())) {
        const yyyyMmDd = parsedDue.toISOString().split('T')[0];
        body.due = `${yyyyMmDd}T00:00:00.000Z`;
      }
    }

    const res = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Failed to create Google Task:', errText);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.error('Error creating Google Task:', err);
    return null;
  }
};

export const listGoogleTasks = async (accessToken: string): Promise<GoogleTaskItem[]> => {
  try {
    const res = await fetch('https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=true', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) {
      console.error('Failed to list Google Tasks');
      return [];
    }
    const data = await res.json();
    return data.items || [];
  } catch (err) {
    console.error('Error listing Google Tasks:', err);
    return [];
  }
};

export const completeGoogleTask = async (accessToken: string, taskId: string): Promise<boolean> => {
  try {
    const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'completed',
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('Error completing Google Task:', err);
    return false;
  }
};

// ============================================================================
// Google Forms API Helpers (Auto-Create, Link Existing, Read Responses, Submit)
// ============================================================================

export function parseGoogleFormLinkOrId(input: string): {
  formId: string;
  responderUri: string;
  isPublishedOnlyId: boolean;
} | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Published responder link: https://docs.google.com/forms/d/e/<id>/viewform
  const publishedMatch = trimmed.match(/docs\.google\.com\/forms\/d\/e\/([a-zA-Z0-9_\-]+)/i);
  if (publishedMatch) {
    return {
      formId: publishedMatch[1],
      responderUri: `https://docs.google.com/forms/d/e/${publishedMatch[1]}/viewform`,
      isPublishedOnlyId: true,
    };
  }

  // Standard form link: https://docs.google.com/forms/d/<id>/edit or /viewform
  const standardMatch = trimmed.match(/docs\.google\.com\/forms\/d\/([a-zA-Z0-9_\-]+)/i);
  if (standardMatch) {
    return {
      formId: standardMatch[1],
      responderUri: `https://docs.google.com/forms/d/${standardMatch[1]}/viewform`,
      isPublishedOnlyId: false,
    };
  }

  // forms.gle short URL
  if (/^https:\/\/forms\.gle\/[a-zA-Z0-9_\-]+/i.test(trimmed)) {
    const slug = trimmed.split('/').pop() || trimmed;
    return {
      formId: slug,
      responderUri: trimmed,
      isPublishedOnlyId: true,
    };
  }

  // Raw Form ID
  if (/^[a-zA-Z0-9_\-]{12,}$/.test(trimmed)) {
    return {
      formId: trimmed,
      responderUri: `https://docs.google.com/forms/d/${trimmed}/viewform`,
      isPublishedOnlyId: false,
    };
  }

  return null;
}

export const createServiceGoogleForm = async (
  accessToken: string
): Promise<{ formId?: string; responderUri?: string; title?: string } | null> => {
  try {
    const title = 'Pure Computers Service Request & Consultation Form';
    const res = await fetch('https://forms.googleapis.com/v1/forms', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        info: {
          title,
          documentTitle: 'Pure Computers Service Request',
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Failed to create Pure Computers Google Form:', errText);
      return null;
    }
    const data = await res.json();
    const formId = data.formId;
    if (formId) {
      const safeFormId = encodeURIComponent(formId.trim());
      await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              createItem: {
                item: {
                  title: 'Full Name',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 0 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Email Address',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 1 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Phone Number',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 2 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Do you only want remote tech support?',
                  questionItem: {
                    question: {
                      required: true,
                      choiceQuestion: {
                        type: 'RADIO',
                        options: [
                          { value: 'Yes - Remote only' },
                          { value: 'No - On-site / In-shop preferred' },
                        ],
                      },
                    },
                  },
                },
                location: { index: 3 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Service Category',
                  questionItem: {
                    question: {
                      required: true,
                      choiceQuestion: {
                        type: 'RADIO',
                        options: [
                          { value: 'Custom PC Build' },
                          { value: 'Hardware Diagnostics & Repair' },
                          { value: 'Managed IT Support' },
                          { value: 'Data Recovery' },
                        ],
                      },
                    },
                  },
                },
                location: { index: 4 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Preferred Callback / Work Date & Time',
                  questionItem: { question: { required: false, textQuestion: {} } },
                },
                location: { index: 5 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Project Details or Issue Description',
                  questionItem: { question: { required: false, textQuestion: { paragraph: true } } },
                },
                location: { index: 6 },
              },
            },
          ],
        }),
      });
    }
    return {
      formId: data.formId,
      responderUri: data.responderUri,
      title,
    };
  } catch (err) {
    console.error('Error creating Google Form:', err);
    return null;
  }
};

export const createHireMeGoogleForm = async (
  accessToken: string
): Promise<{ formId?: string; responderUri?: string; title?: string } | null> => {
  try {
    const title = 'Nathaniel Mina — Contact & Hire Inquiry Form';
    const res = await fetch('https://forms.googleapis.com/v1/forms', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        info: {
          title,
          documentTitle: 'Hire & Contact Nathaniel Mina',
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Failed to create Hire Me Google Form:', errText);
      return null;
    }
    const data = await res.json();
    const formId = data.formId;
    if (formId) {
      const safeFormId = encodeURIComponent(formId.trim());
      await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              createItem: {
                item: {
                  title: 'Your Full Name',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 0 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Email Address',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 1 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Phone Number',
                  questionItem: { question: { required: false, textQuestion: {} } },
                },
                location: { index: 2 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Location (Where are you from?)',
                  questionItem: { question: { required: true, textQuestion: {} } },
                },
                location: { index: 3 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Company / Organization',
                  questionItem: { question: { required: false, textQuestion: {} } },
                },
                location: { index: 4 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Inquiry Category',
                  questionItem: {
                    question: {
                      required: true,
                      choiceQuestion: {
                        type: 'RADIO',
                        options: [
                          { value: 'Employer / Full-Time Role' },
                          { value: 'Contract / Consulting Job' },
                          { value: 'Interactive Portfolio Like This One ($20+)' },
                        ],
                      },
                    },
                  },
                },
                location: { index: 5 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Role / Timeline / Target Budget',
                  questionItem: { question: { required: false, textQuestion: {} } },
                },
                location: { index: 6 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Preferred Callback / Work Date & Time',
                  questionItem: { question: { required: false, textQuestion: {} } },
                },
                location: { index: 7 },
              },
            },
            {
              createItem: {
                item: {
                  title: 'Project, Job, or Contact Details',
                  questionItem: { question: { required: false, textQuestion: { paragraph: true } } },
                },
                location: { index: 8 },
              },
            },
          ],
        }),
      });
    }
    return {
      formId: data.formId,
      responderUri: data.responderUri,
      title,
    };
  } catch (err) {
    console.error('Error creating Hire Me Google Form:', err);
    return null;
  }
};

export interface GoogleFormResponseSummary {
  responseId: string;
  createTime: string;
  respondentEmail?: string;
  answers: Array<{ question: string; value: string }>;
}

export const inspectGoogleForm = async (
  accessToken: string,
  formId: string
): Promise<{ formId: string; title: string; responderUri: string } | null> => {
  try {
    const safeFormId = encodeURIComponent(formId.trim());
    const res = await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      formId: data.formId || formId,
      title: data.info?.title || data.info?.documentTitle || 'Linked Google Form',
      responderUri: data.responderUri || `https://docs.google.com/forms/d/${safeFormId}/viewform`,
    };
  } catch {
    return null;
  }
};

export const listGoogleFormResponses = async (
  accessToken: string,
  formId: string
): Promise<GoogleFormResponseSummary[]> => {
  try {
    const safeFormId = encodeURIComponent(formId.trim());
    const [formRes, respRes] = await Promise.all([
      fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
      fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses?pageSize=20`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    ]);

    if (!respRes.ok) return [];

    const questionTitleMap = new Map<string, string>();
    if (formRes.ok) {
      const formJson = await formRes.json();
      for (const item of formJson.items || []) {
        const qId = item?.questionItem?.question?.questionId;
        if (qId) {
          questionTitleMap.set(qId, item.title || `Question ${qId}`);
        }
      }
    }

    const respJson = await respRes.json();
    const rawResponses: any[] = respJson.responses || [];
    return rawResponses
      .map((r) => {
        const answerEntries: Array<{ question: string; value: string }> = [];
        const answersObj = r.answers || {};
        for (const [qId, ansVal] of Object.entries<any>(answersObj)) {
          const textVals = (ansVal?.textAnswers?.answers || [])
            .map((a: any) => a?.value)
            .filter(Boolean)
            .join(', ');
          if (textVals) {
            answerEntries.push({
              question: questionTitleMap.get(qId) || qId,
              value: textVals,
            });
          }
        }
        return {
          responseId: r.responseId,
          createTime: r.createTime || r.lastSubmittedTime || '',
          respondentEmail: r.respondentEmail,
          answers: answerEntries,
        };
      })
      .sort((a, b) => b.createTime.localeCompare(a.createTime));
  } catch (err) {
    console.warn('Unable to list Google Form responses:', err);
    return [];
  }
};

export const getDefaultReadyFormUrl = (scope: FormConfigScope): string => {
  const envUrl =
    scope === 'pure_computers'
      ? import.meta.env.VITE_DEFAULT_PURE_COMP_FORM_URL
      : import.meta.env.VITE_DEFAULT_HIRE_ME_FORM_URL;
  return typeof envUrl === 'string' ? envUrl.trim() : '';
};

export const loadOrLinkFormConfig = async (params: {
  user: User;
  accessToken: string;
  scope: FormConfigScope;
  urlOrId?: string;
  autoCreate?: boolean;
  existingCreatedAt?: any;
}): Promise<FormConfigRecord | null> => {
  const { user, accessToken, scope, urlOrId, autoCreate, existingCreatedAt } = params;
  const email = await getSignedInWorkspaceEmail(accessToken, user.email);

  if (autoCreate) {
    const created =
      scope === 'pure_computers'
        ? await createServiceGoogleForm(accessToken)
        : await createHireMeGoogleForm(accessToken);
    if (!created?.formId || !created?.responderUri) {
      throw new Error('Could not create Google Form in your Drive. Check Forms & Drive permissions.');
    }
    return saveFormConfig({
      userId: user.uid,
      scope,
      formId: created.formId,
      responderUri: created.responderUri,
      title: created.title || 'Google Form',
      createdByEmail: email,
      sourceType: 'auto_created',
      existingCreatedAt,
    });
  }

  if (urlOrId) {
    const parsed = parseGoogleFormLinkOrId(urlOrId);
    if (!parsed) {
      throw new Error('Please paste a valid Google Form URL (docs.google.com/forms/...) or Form ID.');
    }
    let title = scope === 'pure_computers' ? 'Linked Pure Computers Google Form' : 'Linked Hire Me / Contact Google Form';
    let finalResponderUri = parsed.responderUri;
    let finalFormId = parsed.formId;

    if (!parsed.isPublishedOnlyId) {
      const inspected = await inspectGoogleForm(accessToken, parsed.formId);
      if (inspected) {
        title = inspected.title;
        finalResponderUri = inspected.responderUri;
        finalFormId = inspected.formId;
      }
    }

    return saveFormConfig({
      userId: user.uid,
      scope,
      formId: finalFormId,
      responderUri: finalResponderUri,
      title,
      createdByEmail: email,
      sourceType: 'linked_existing',
      existingCreatedAt,
    });
  }

  return fetchFormConfig(user.uid, scope);
};

// ============================================================================
// Server Webhook Relay & Google Meet / Chat Reachability
// ============================================================================

export interface WebhookDispatchInput {
  eventType: 'pure_computers' | 'hire_me' | 'ai_voice' | 'meet_chat';
  scope?: string;
  title: string;
  summary: string;
  assembledSummary?: string;
  visitorName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  suggestedTaskTitle: string;
  meetUri?: string;
  preferredDateTime?: string;
  transcriptExcerpt?: string[];
  sourceDocId?: string;
}

export const dispatchWebhookNotification = async (
  payload: WebhookDispatchInput
): Promise<{
  recorded: boolean;
  webhookDispatched: boolean;
  chatDispatched: boolean;
  emailDispatched: boolean;
}> => {
  try {
    const res = await fetch('/api/notifications/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return {
        recorded: false,
        webhookDispatched: false,
        chatDispatched: false,
        emailDispatched: false,
      };
    }
    const json = await res.json();
    return {
      recorded: Boolean(json?.recorded),
      webhookDispatched: Boolean(json?.webhookDispatched),
      chatDispatched: Boolean(json?.chatDispatched),
      emailDispatched: Boolean(json?.emailDispatched),
    };
  } catch (err) {
    console.warn('Webhook relay error:', err);
    return {
      recorded: false,
      webhookDispatched: false,
      chatDispatched: false,
      emailDispatched: false,
    };
  }
};

export interface GoogleMeetSpaceResult {
  name: string;
  meetingUri: string;
  meetingCode?: string;
}

export const createGoogleMeetSpace = async (
  accessToken: string
): Promise<GoogleMeetSpaceResult> => {
  let res = await fetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      config: {
        accessType: 'OPEN',
      },
    }),
  });

  if (!res.ok) {
    res = await fetch('https://meet.googleapis.com/v2/spaces', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Meet API ${res.status}: ${text || res.statusText}`);
  }

  const data = await res.json();
  return {
    name: data.name || '',
    meetingUri: data.meetingUri || 'https://meet.google.com/new',
    meetingCode: data.meetingCode,
  };
};

// ============================================================================
// Google Chat API Helpers (Requires Business/Enterprise Workspace + Chat App Setup)
// ============================================================================

export const GOOGLE_CHAT_CONSOLE_CONFIG_URL =
  'https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=pure-computers';

export interface GoogleChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
  threaded?: boolean;
  singleUserBotDm?: boolean;
}

export interface GoogleChatListSpacesResult {
  spaces: GoogleChatSpace[];
  errorCode?: number;
  errorMessage?: string;
  isChatAppNotConfigured?: boolean;
  isConsumerAccountUnsupported?: boolean;
}

export interface GoogleChatMessageItem {
  name: string;
  text: string;
  createTime?: string;
  senderName?: string;
}

function parseGoogleChatApiError(status: number, rawText: string): {
  message: string;
  isChatAppNotConfigured: boolean;
  isConsumerAccountUnsupported: boolean;
} {
  let message = rawText;
  try {
    const parsed = JSON.parse(rawText);
    if (parsed?.error?.message) {
      message = String(parsed.error.message);
    }
  } catch {
    // Keep rawText
  }

  const lower = message.toLowerCase();
  const isChatAppNotConfigured =
    status === 404 ||
    lower.includes('google chat app not found') ||
    lower.includes('configure the app in the google cloud console');
  const isConsumerAccountUnsupported =
    !isChatAppNotConfigured &&
    (status === 400 ||
      status === 403 ||
      lower.includes('workspace') ||
      lower.includes('consumer') ||
      lower.includes('not available for this account') ||
      lower.includes('insufficient authentication scopes') ||
      lower.includes('chat api has not been used'));

  return {
    message:
      message ||
      `Google Chat API error (${status}).`,
    isChatAppNotConfigured,
    isConsumerAccountUnsupported,
  };
}

export function buildGoogleChatSpaceUrl(spaceName?: string): string {
  if (!spaceName) return 'https://chat.google.com/';
  const spaceId = spaceName.replace(/^spaces\//, '').trim();
  if (!spaceId) return 'https://chat.google.com/';
  return `https://chat.google.com/room/${encodeURIComponent(spaceId)}`;
}

export const listGoogleChatSpaces = async (
  accessToken: string
): Promise<GoogleChatListSpacesResult> => {
  try {
    const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=25', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) {
      const rawText = await res.text().catch(() => '');
      const parsed = parseGoogleChatApiError(res.status, rawText);
      return {
        spaces: [],
        errorCode: res.status,
        errorMessage: parsed.message,
        isChatAppNotConfigured: parsed.isChatAppNotConfigured,
        isConsumerAccountUnsupported: parsed.isConsumerAccountUnsupported,
      };
    }
    const data = await res.json();
    return {
      spaces: Array.isArray(data?.spaces) ? data.spaces : [],
    };
  } catch (err: any) {
    return {
      spaces: [],
      errorMessage: err?.message || 'Network error while reaching Google Chat API.',
    };
  }
};

export const listGoogleChatMessages = async (
  accessToken: string,
  spaceName: string,
  pageSize = 15
): Promise<{ messages: GoogleChatMessageItem[]; errorMessage?: string }> => {
  const spaceId = spaceName.replace(/^spaces\//, '').trim();
  if (!spaceId) {
    return { messages: [], errorMessage: 'Invalid Google Chat space selected.' };
  }
  try {
    const res = await fetch(
      `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(
        spaceId
      )}/messages?pageSize=${pageSize}&orderBy=createTime%20desc`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (!res.ok) {
      const rawText = await res.text().catch(() => '');
      const parsed = parseGoogleChatApiError(res.status, rawText);
      return { messages: [], errorMessage: parsed.message };
    }
    const data = await res.json();
    const rawMessages: any[] = Array.isArray(data?.messages) ? data.messages : [];
    const messages: GoogleChatMessageItem[] = rawMessages
      .map((m) => ({
        name: m.name || '',
        text: m.text || m.formattedText || '(Attachment or card message)',
        createTime: m.createTime,
        senderName: m.sender?.displayName || m.sender?.name || 'Workspace User',
      }))
      .reverse();
    return { messages };
  } catch (err: any) {
    return {
      messages: [],
      errorMessage: err?.message || 'Unable to load Google Chat messages.',
    };
  }
};

export const createGoogleChatSpace = async (
  accessToken: string,
  displayName: string
): Promise<GoogleChatSpace> => {
  const cleanDisplay = displayName.trim();
  if (!cleanDisplay) {
    throw new Error('Please enter a name for the Google Chat space.');
  }
  const res = await fetch('https://chat.googleapis.com/v1/spaces', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      spaceType: 'SPACE',
      displayName: cleanDisplay,
    }),
  });
  if (!res.ok) {
    const rawText = await res.text().catch(() => '');
    const parsed = parseGoogleChatApiError(res.status, rawText);
    const err = new Error(parsed.message) as Error & {
      isChatAppNotConfigured?: boolean;
      isConsumerAccountUnsupported?: boolean;
    };
    err.isChatAppNotConfigured = parsed.isChatAppNotConfigured;
    err.isConsumerAccountUnsupported = parsed.isConsumerAccountUnsupported;
    throw err;
  }
  return res.json();
};

export const sendGoogleChatSpaceMessage = async (
  accessToken: string,
  spaceName: string,
  text: string
): Promise<{ name: string; text?: string; createTime?: string; spaceUrl: string }> => {
  const spaceId = spaceName.replace(/^spaces\//, '').trim();
  if (!spaceId) {
    throw new Error('Invalid Google Chat space selected.');
  }
  const res = await fetch(
    `https://chat.googleapis.com/v1/spaces/${encodeURIComponent(spaceId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    }
  );
  if (!res.ok) {
    const rawText = await res.text().catch(() => '');
    const parsed = parseGoogleChatApiError(res.status, rawText);
    const err = new Error(parsed.message) as Error & {
      isChatAppNotConfigured?: boolean;
      isConsumerAccountUnsupported?: boolean;
    };
    err.isChatAppNotConfigured = parsed.isChatAppNotConfigured;
    err.isConsumerAccountUnsupported = parsed.isConsumerAccountUnsupported;
    throw err;
  }
  const data = await res.json();
  return {
    name: data.name || '',
    text: data.text,
    createTime: data.createTime,
    spaceUrl: buildGoogleChatSpaceUrl(spaceId),
  };
};

export interface MeetOrChatReachResult {
  channelUsed: 'meet_api' | 'chat_api' | 'meet_fallback' | 'chat_fallback';
  launchUrl: string;
  meetingCode?: string;
  chatSpaceName?: string;
  chatMessageId?: string;
  chatConfigNotice?: {
    message: string;
    consoleUrl: string;
    isChatAppNotConfigured?: boolean;
    isConsumerAccountUnsupported?: boolean;
  };
  firestoreDocId?: string | null;
  notificationId?: string | null;
  googleTaskCreated: boolean;
  gmailAlertSent: boolean;
  webhookDispatched: boolean;
  warnings: string[];
}

export const initiateMeetOrChatReach = async (params: {
  preferredChannel: 'meet' | 'chat';
  name: string;
  email: string;
  phone?: string;
  message: string;
  user?: User | null;
  accessToken?: string | null;
  selectedChatSpaceName?: string;
  confirmedChatPost?: boolean;
}): Promise<MeetOrChatReachResult> => {
  const {
    preferredChannel,
    name,
    email,
    phone,
    message,
    user,
    accessToken,
    selectedChatSpaceName,
    confirmedChatPost,
  } = params;
  const warnings: string[] = [];
  let channelUsed: 'meet_api' | 'chat_api' | 'meet_fallback' | 'chat_fallback' =
    preferredChannel === 'chat' ? 'chat_fallback' : 'meet_fallback';
  let launchUrl =
    preferredChannel === 'chat'
      ? buildGoogleChatSpaceUrl(selectedChatSpaceName)
      : 'https://meet.google.com/new';
  let meetingCode: string | undefined;
  let chatSpaceName: string | undefined = selectedChatSpaceName;
  let chatMessageId: string | undefined;
  let chatConfigNotice: MeetOrChatReachResult['chatConfigNotice'];

  // Try real Google Meet Space creation via Meet API if requested & signed in
  if (preferredChannel === 'meet' && accessToken) {
    try {
      const space = await createGoogleMeetSpace(accessToken);
      if (space.meetingUri) {
        launchUrl = space.meetingUri;
        meetingCode = space.meetingCode;
        channelUsed = 'meet_api';
      }
    } catch (err: any) {
      warnings.push(
        `Google Meet API space unavailable (${err?.message || 'falling back to Google Chat'}).`
      );
      channelUsed = 'chat_fallback';
      launchUrl = buildGoogleChatSpaceUrl(selectedChatSpaceName);
    }
  } else if (
    preferredChannel === 'chat' &&
    accessToken &&
    selectedChatSpaceName &&
    confirmedChatPost
  ) {
    try {
      const chatPayloadText = [
        `Live Outreach from ${name} (${email}${phone ? `, ${phone}` : ''})`,
        message,
      ]
        .filter(Boolean)
        .join('\n\n');
      const sent = await sendGoogleChatSpaceMessage(
        accessToken,
        selectedChatSpaceName,
        chatPayloadText
      );
      channelUsed = 'chat_api';
      chatSpaceName = selectedChatSpaceName;
      chatMessageId = sent.name;
      launchUrl = sent.spaceUrl;
    } catch (err: any) {
      const noticeMsg =
        err?.message ||
        'Google Chat API is unavailable for this account; using direct Google Chat link + webhook fallback.';
      chatConfigNotice = {
        message: noticeMsg,
        consoleUrl: GOOGLE_CHAT_CONSOLE_CONFIG_URL,
        isChatAppNotConfigured: Boolean(err?.isChatAppNotConfigured),
        isConsumerAccountUnsupported: Boolean(err?.isConsumerAccountUnsupported),
      };
      warnings.push(noticeMsg);
      channelUsed = 'chat_fallback';
      launchUrl = 'https://chat.google.com/';
    }
  } else if (preferredChannel === 'chat') {
    channelUsed = 'chat_fallback';
    launchUrl = buildGoogleChatSpaceUrl(selectedChatSpaceName);
  }

  let googleTaskCreated = false;
  let googleTaskId: string | undefined;
  let gmailAlertSent = false;

  const taskTitle =
    channelUsed === 'meet_api'
      ? `Join Google Meet with ${name}${meetingCode ? ` (${meetingCode})` : ''}`
      : channelUsed === 'chat_api' || preferredChannel === 'chat'
      ? `Reply to ${name} via Google Chat (${email})`
      : `Follow up Google Meet request from ${name}`;

  if (accessToken && user) {
    try {
      const createdTask = await createGoogleTask(
        accessToken,
        taskTitle,
        [
          `Visitor: ${name}`,
          `Email: ${email}`,
          phone ? `Phone: ${phone}` : '',
          `Channel Link: ${launchUrl}`,
          `Message: ${message}`,
        ]
          .filter(Boolean)
          .join('\n')
      );
      googleTaskCreated = Boolean(createdTask?.id);
      googleTaskId = createdTask?.id;
    } catch (err: any) {
      warnings.push(`Google Task queued: ${err?.message || 'Sign in with Tasks scope to auto-push'}`);
    }

    try {
      const ownerEmail = await getSignedInWorkspaceEmail(accessToken, user.email);
      if (ownerEmail) {
        await sendGmailMessage(accessToken, {
          to: ownerEmail,
          replyTo: email,
          subject: `[Live ${
            channelUsed === 'chat_api' || channelUsed === 'chat_fallback'
              ? 'Google Chat'
              : 'Google Meet'
          } Request] ${name}`,
          textBody: [
            `Visitor ${name} initiated ${
              channelUsed === 'meet_api'
                ? 'a Google Meet room'
                : channelUsed === 'chat_api'
                ? `a Google Chat message in ${chatSpaceName}`
                : 'a Chat / Meet outreach'
            }`,
            `Email: ${email}`,
            phone ? `Phone: ${phone}` : '',
            `Direct Link: ${launchUrl}`,
            ``,
            `Message:`,
            message,
          ]
            .filter(Boolean)
            .join('\n'),
        });
        gmailAlertSent = true;
      }
    } catch {
      // Webhook relay handles notification when Gmail send isn't active
    }
  }

  const webhookResult = await dispatchWebhookNotification({
    eventType: 'meet_chat',
    scope: 'meet_chat_request',
    title:
      channelUsed === 'meet_api'
        ? `Google Meet Created: ${name}`
        : channelUsed === 'chat_api'
        ? `Google Chat Message Posted: ${name}`
        : `Google Chat / Meet Message from ${name}`,
    summary: message || `Visitor wants to connect via ${preferredChannel === 'meet' ? 'Google Meet' : 'Google Chat'}.`,
    visitorName: name,
    visitorEmail: email,
    visitorPhone: phone,
    suggestedTaskTitle: taskTitle,
    meetUri: launchUrl,
  });

  // Always save atomically in Firestore (`guestSubmissions` + `ownerNotifications`) so owner inbox tracks it
  let firestoreDocId: string | null = null;
  let notificationId: string | null = null;
  try {
    const batchRes = await submitGuestIntakeBatch(
      {
        scope: 'meet_chat_request',
        name,
        email,
        phone,
        location: 'Live Outreach',
        category: preferredChannel,
        categoryLabel:
          channelUsed === 'meet_api'
            ? 'Google Meet Space'
            : channelUsed === 'chat_api'
            ? 'Google Chat Space Message'
            : preferredChannel === 'chat'
            ? 'Google Chat Message'
            : 'Google Meet / Chat Request',
        remoteOnly: true,
        details: message || `Requested live session via ${preferredChannel}. Link: ${launchUrl}`,
        channel: preferredChannel,
        meetUri: launchUrl,
        googleFormSubmitted: false,
        webhookNotified: webhookResult.webhookDispatched || webhookResult.emailDispatched,
        ownerTaskSynced: googleTaskCreated,
      },
      {
        sourceType: 'meet_chat',
        title:
          channelUsed === 'meet_api'
            ? `Google Meet Room Ready — ${name}`
            : channelUsed === 'chat_api'
            ? `Google Chat Message Sent — ${name}`
            : `Google Chat / Meet Outreach — ${name}`,
        summary: message || `Connect link: ${launchUrl}`,
        suggestedTaskTitle: taskTitle,
        googleTaskId,
        webhookDispatched: webhookResult.webhookDispatched || webhookResult.emailDispatched,
      }
    );
    firestoreDocId = batchRes.docId;
    notificationId = batchRes.notificationId;
  } catch (err: any) {
    warnings.push(`Firestore log warning: ${err?.message || 'Unable to log outreach'}`);
  }

  return {
    channelUsed,
    launchUrl,
    meetingCode,
    chatSpaceName,
    chatMessageId,
    chatConfigNotice,
    firestoreDocId,
    notificationId,
    googleTaskCreated,
    gmailAlertSent,
    webhookDispatched: webhookResult.webhookDispatched || webhookResult.emailDispatched,
    warnings,
  };
};

// ============================================================================
// AI Voice Conversation Recording + Batched Notification + Task Sync
// ============================================================================

export const recordAndNotifyVoiceSession = async (params: {
  user?: User | null;
  accessToken?: string | null;
  visitorName?: string;
  visitorEmail?: string;
  visitorPhone?: string;
  durationSeconds: number;
  escalationSuggested: boolean;
  transcriptEntries: Array<{ role: 'user' | 'assistant'; text: string; timestamp?: string }>;
}): Promise<{
  sessionId: string | null;
  notificationId: string | null;
  webhookDispatched: boolean;
  googleTaskCreated: boolean;
}> => {
  const {
    user,
    accessToken,
    visitorName,
    visitorEmail,
    visitorPhone,
    durationSeconds,
    escalationSuggested,
    transcriptEntries,
  } = params;

  const formattedLines = transcriptEntries
    .filter((entry) => entry.text && entry.text.trim().length > 0)
    .slice(-80)
    .map((entry) => {
      const ts = entry.timestamp || new Date().toLocaleTimeString([], { hour12: false });
      const speaker = entry.role === 'user' ? 'VISITOR' : 'NATE_AI';
      return `[${ts}] [${speaker}] ${entry.text.trim()}`;
    });

  if (formattedLines.length === 0) {
    return {
      sessionId: null,
      notificationId: null,
      webhookDispatched: false,
      googleTaskCreated: false,
    };
  }

  const userTurns = transcriptEntries.filter((e) => e.role === 'user').map((e) => e.text.trim());
  const firstTopic = userTurns[0] || transcriptEntries[0]?.text || 'Voice troubleshooting session';
  const summary = `(${formattedLines.length} turns · ${Math.round(durationSeconds)}s${escalationSuggested ? ' · Escalation suggested' : ''}) First prompt: ${firstTopic}`.slice(
    0,
    950
  );

  const callerLabel = visitorName?.trim() || user?.displayName || visitorEmail?.trim() || 'AI Voice Visitor';
  const taskTitle = `Follow up AI Voice session with ${callerLabel} (${Math.round(durationSeconds)}s)`;

  let googleTaskId: string | undefined;
  let googleTaskCreated = false;
  if (accessToken && user) {
    try {
      const taskRes = await createGoogleTask(
        accessToken,
        taskTitle,
        [
          `Visitor: ${callerLabel}`,
          visitorEmail ? `Email: ${visitorEmail}` : '',
          visitorPhone ? `Phone: ${visitorPhone}` : '',
          `Duration: ${Math.round(durationSeconds)}s (${formattedLines.length} turns)`,
          ``,
          `Transcript:`,
          formattedLines.slice(0, 20).join('\n'),
        ]
          .filter(Boolean)
          .join('\n')
      );
      if (taskRes?.id) {
        googleTaskId = taskRes.id;
        googleTaskCreated = true;
      }
    } catch {
      // Queued cleanly in ownerNotifications for 1-click owner sync
    }
  }

  const hookRes = await dispatchWebhookNotification({
    eventType: 'ai_voice',
    scope: 'ai_voice',
    title: `AI Voice Session Recorded (${formattedLines.length} turns)`,
    summary,
    visitorName: callerLabel,
    visitorEmail: visitorEmail || user?.email || undefined,
    visitorPhone,
    suggestedTaskTitle: taskTitle,
    transcriptExcerpt: formattedLines.slice(0, 20),
  });

  let sessionId: string | null = null;
  let notificationId: string | null = null;
  try {
    const saved = await saveVoiceConversationBatch({
      userId: user?.uid || null,
      emailVerified: Boolean(user?.emailVerified),
      visitorName: callerLabel,
      visitorEmail: visitorEmail || user?.email || undefined,
      visitorPhone,
      durationSeconds,
      escalationSuggested,
      summary,
      transcript: formattedLines,
      webhookNotified: hookRes.webhookDispatched || hookRes.emailDispatched,
      googleTaskId,
    });
    sessionId = saved.docId;
    notificationId = saved.notificationId;
  } catch (err) {
    console.warn('Unable to persist AI voice session in Firestore:', err);
  }

  return {
    sessionId,
    notificationId,
    webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
    googleTaskCreated,
  };
};

// ============================================================================
// One-Click Batch Sync of Queued Guest/Voice Notifications into Google Tasks
// ============================================================================

export const syncPendingOwnerTasks = async (
  accessToken: string,
  notifications: OwnerNotificationRecord[]
): Promise<{ syncedCount: number }> => {
  const pending = notifications.filter((n) => n.id && n.needsGoogleTask && !n.taskSynced);
  if (pending.length === 0) return { syncedCount: 0 };

  const completed: Array<{ notificationId: string; googleTaskId: string }> = [];
  for (const item of pending.slice(0, 20)) {
    try {
      const created = await createGoogleTask(
        accessToken,
        item.suggestedTaskTitle || `Follow up: ${item.visitorName}`,
        [
          `Source: ${item.sourceType}`,
          `Visitor: ${item.visitorName}`,
          item.visitorEmail ? `Email: ${item.visitorEmail}` : '',
          item.visitorPhone ? `Phone: ${item.visitorPhone}` : '',
          ``,
          item.summary,
        ]
          .filter(Boolean)
          .join('\n')
      );
      if (created?.id && item.id) {
        completed.push({ notificationId: item.id, googleTaskId: created.id });
      }
    } catch (err) {
      console.warn('Error creating queued Google Task:', err);
    }
  }

  if (completed.length > 0) {
    await batchMarkNotificationsTaskSynced(completed);
  }
  return { syncedCount: completed.length };
};

// ============================================================================
// Unified Ready-Made Intake Orchestrator (Optional Sign-In + Batched + Webhook)
// ============================================================================

export interface WorkspaceIntakePayload {
  scope: FormConfigScope;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  organization?: string;
  category: string;
  categoryLabel: string;
  remoteOnly?: boolean;
  budgetOrTimeline?: string;
  details: string;
  preferredDateTime?: string; // YYYY-MM-DDTHH:mm local string
  sendDirectEmailToNate?: boolean;
}

export interface WorkspaceExecutionReport {
  signedInAlertEmail: string;
  isGuestSubmission: boolean;
  googleFormSubmitted: boolean;
  googleFormResponderUri?: string;
  gmailAlertSent: boolean;
  gmailMessageId?: string;
  chatDispatched: boolean;
  googleTaskCreated: boolean;
  taskItem?: GoogleTaskItem | null;
  contactLabeled: boolean;
  contactAction?: 'created' | 'labeled_existing';
  calendarEvent?: CalendarCallbackEvent | null;
  firestoreDocId?: string | null;
  notificationId?: string | null;
  webhookDispatched: boolean;
  assembledSummary: string;
  warnings: string[];
}

export function buildAssembledIntakePacket(
  intake: WorkspaceIntakePayload,
  formattedSchedule: string,
  calendarLink?: string
): string {
  const scopeTitle = intake.scope === 'pure_computers' ? 'Pure Computers' : 'Hire Me / Contact Me';
  return [
    `${scopeTitle} — Assembled Request Summary`,
    `==================================================`,
    `Category / Topic: ${intake.categoryLabel}`,
    `Name: ${intake.name}${intake.organization ? ` (${intake.organization})` : ''}`,
    `Email: ${intake.email}`,
    intake.phone ? `Phone: ${intake.phone}` : '',
    intake.location ? `Location: ${intake.location}` : '',
    intake.scope === 'pure_computers'
      ? `Support Mode: ${intake.remoteOnly ? 'Remote Tech Support Only' : 'On-Site / Drop-Off'}`
      : '',
    intake.budgetOrTimeline ? `Role / Budget / Timeline: ${intake.budgetOrTimeline}` : '',
    formattedSchedule ? `Preferred Callback (30-min): ${formattedSchedule}` : '',
    calendarLink ? `Google Calendar Event: ${calendarLink}` : '',
    `Timestamp: ${new Date().toLocaleString()}`,
    ``,
    `Details / Notes:`,
    intake.details?.trim() || '(No additional details provided)',
  ]
    .filter(Boolean)
    .join('\n');
}

export const dispatchChatConversationSummary = async (params: {
  visitorName?: string;
  visitorEmail?: string;
  visitorPhone?: string;
  transcript: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<{
  assembledSummary: string;
  webhookDispatched: boolean;
  chatDispatched: boolean;
  emailDispatched: boolean;
  recorded: boolean;
}> => {
  const cleanName = params.visitorName?.trim() || 'Website Visitor';
  const cleanEmail = params.visitorEmail?.trim() || '';
  const cleanPhone = params.visitorPhone?.trim() || '';

  const formattedTranscript = params.transcript
    .filter((m) => m.text?.trim())
    .map((m) => `${m.role === 'user' ? 'Visitor' : 'Nate AI'}: ${m.text.trim()}`);

  const assembledSummary = [
    `Pure Computers — Assembled AI Chat Summary`,
    `==================================================`,
    `Name: ${cleanName}`,
    cleanEmail ? `Email: ${cleanEmail}` : '',
    cleanPhone ? `Phone: ${cleanPhone}` : '',
    `Captured: ${new Date().toLocaleString()}`,
    ``,
    `--- Conversation Transcript ---`,
    ...formattedTranscript,
  ]
    .filter(Boolean)
    .join('\n');

  const firstUserMessage =
    params.transcript.find((m) => m.role === 'user' && m.text?.trim())?.text.trim() ||
    'AI chat troubleshooting inquiry';

  const hookRes = await dispatchWebhookNotification({
    eventType: 'ai_voice',
    scope: 'ai_chat_summary',
    title: `Assembled AI Chat Summary — ${cleanName}`,
    summary: firstUserMessage.slice(0, 600),
    assembledSummary,
    visitorName: cleanName,
    visitorEmail: cleanEmail || undefined,
    visitorPhone: cleanPhone || undefined,
    suggestedTaskTitle: `Follow up AI Chat: ${cleanName}`,
    transcriptExcerpt: formattedTranscript.slice(-20),
  });

  return {
    assembledSummary,
    recorded: hookRes.recorded,
    webhookDispatched: hookRes.webhookDispatched,
    chatDispatched: hookRes.chatDispatched,
    emailDispatched: hookRes.emailDispatched,
  };
};

export const executeGuestIntake = async (params: {
  intake: WorkspaceIntakePayload;
  formConfig?: FormConfigRecord | null;
}): Promise<WorkspaceExecutionReport> => {
  const { intake } = params;
  const warnings: string[] = [];

  const formattedSchedule = intake.preferredDateTime
    ? new Date(intake.preferredDateTime).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

  // 1. Assemble full structured summary packet (no Google Form submission needed)
  const assembledSummary = buildAssembledIntakePacket(intake, formattedSchedule);

  // 2. Push assembled packet directly to Nate via Google Chat webhook & Email relay (Resend)
  const scopeTitle = intake.scope === 'pure_computers' ? 'Pure Computers' : 'Hire Me / Contact Me';
  const taskTitle = `Reply to ${intake.name} — ${scopeTitle} (${intake.categoryLabel})`;
  const hookRes = await dispatchWebhookNotification({
    eventType: intake.scope,
    scope: intake.scope,
    title: `New ${scopeTitle} Packet (${intake.categoryLabel})`,
    summary: intake.details || 'Assembled request summary',
    assembledSummary,
    visitorName: intake.name,
    visitorEmail: intake.email,
    visitorPhone: intake.phone,
    preferredDateTime: formattedSchedule || undefined,
    suggestedTaskTitle: taskTitle,
  });

  // 3. Atomic Batched Write (`guestSubmissions` + `ownerNotifications`)
  let firestoreDocId: string | null = null;
  let notificationId: string | null = null;
  try {
    const batchResult = await submitGuestIntakeBatch(
      {
        scope: intake.scope,
        name: intake.name,
        email: intake.email,
        phone: intake.phone,
        location: intake.location,
        organization: intake.organization,
        category: intake.category,
        categoryLabel: intake.categoryLabel,
        remoteOnly: Boolean(intake.remoteOnly),
        budgetOrTimeline: intake.budgetOrTimeline,
        preferredDateTime: formattedSchedule || undefined,
        details: intake.details || 'Assembled request summary',
        channel: 'form',
        googleFormSubmitted: false,
        webhookNotified: hookRes.webhookDispatched || hookRes.emailDispatched,
        ownerTaskSynced: false,
      },
      {
        sourceType: intake.scope,
        title: `New ${scopeTitle} Packet — ${intake.name}`,
        summary: `${intake.categoryLabel}${formattedSchedule ? ` · Preferred: ${formattedSchedule}` : ''}\n${intake.details || ''}`.trim(),
        suggestedTaskTitle: taskTitle,
        webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
      }
    );
    firestoreDocId = batchResult.docId;
    notificationId = batchResult.notificationId;
  } catch (err: any) {
    warnings.push(`Firestore persistence notice: ${err?.message || 'Unable to store guest submission'}`);
  }

  return {
    signedInAlertEmail: 'Furtheraptitudes@gmail.com',
    isGuestSubmission: true,
    googleFormSubmitted: false,
    gmailAlertSent: hookRes.emailDispatched,
    chatDispatched: hookRes.chatDispatched,
    googleTaskCreated: false,
    taskItem: null,
    contactLabeled: false,
    calendarEvent: null,
    firestoreDocId,
    notificationId,
    webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
    assembledSummary,
    warnings,
  };
};

export const executeWorkspaceIntake = async (params: {
  user?: User | null;
  accessToken?: string | null;
  intake: WorkspaceIntakePayload;
  formConfig: FormConfigRecord | null;
}): Promise<WorkspaceExecutionReport> => {
  const { user, accessToken, intake } = params;

  // Optional sign-in: seamlessly assemble & push directly via Email / Google Chat webhook + Firestore
  if (!user || !accessToken) {
    return executeGuestIntake({ intake });
  }

  const warnings: string[] = [];
  const signedInAlertEmail = await getSignedInWorkspaceEmail(accessToken, user.email);
  const formattedSchedule = intake.preferredDateTime
    ? new Date(intake.preferredDateTime).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '';

  // 1. Create 30-min Google Calendar Event if preferredDateTime was provided
  let calendarEvent: CalendarCallbackEvent | null = null;
  if (intake.preferredDateTime) {
    try {
      const scopeTag = intake.scope === 'pure_computers' ? 'Pure Computers' : 'Hire / Contact Me';
      calendarEvent = await createCallbackCalendarEvent(accessToken, {
        summary: `Callback / Work: ${intake.name} — ${scopeTag} (${intake.categoryLabel})`,
        description: [
          `Source: ${scopeTag}`,
          `Customer: ${intake.name}`,
          `Email: ${intake.email}`,
          intake.phone ? `Phone: ${intake.phone}` : '',
          intake.location ? `Location: ${intake.location}` : '',
          intake.organization ? `Organization: ${intake.organization}` : '',
          `Service / Topic: ${intake.categoryLabel}`,
          ``,
          `Details:`,
          intake.details || '(No extra notes)',
        ]
          .filter(Boolean)
          .join('\n'),
        startDateTimeLocal: intake.preferredDateTime,
        attendeeEmail: intake.email,
        durationMinutes: 30,
      });
    } catch (err: any) {
      warnings.push(`Google Calendar event not created: ${err?.message || 'Check Calendar permissions'}`);
    }
  }

  // 2. Assemble full structured summary packet (no Google Forms filling required)
  const assembledSummary = buildAssembledIntakePacket(
    intake,
    formattedSchedule,
    calendarEvent?.htmlLink
  );

  // 3. Push assembled packet directly via Gmail to Nate (Furtheraptitudes@gmail.com, CC NateMina@gmail.com)
  let gmailAlertSent = false;
  let gmailMessageId: string | undefined;
  const scopeTitle = intake.scope === 'pure_computers' ? 'Pure Computers' : 'Hire Me / Contact Me';
  const ownerPrimary = 'Furtheraptitudes@gmail.com';
  const ownerSecondary = 'NateMina@gmail.com';
  try {
    const ccList: string[] = [];
    if (
      signedInAlertEmail &&
      signedInAlertEmail.toLowerCase() !== ownerPrimary.toLowerCase() &&
      signedInAlertEmail.toLowerCase() !== ownerSecondary.toLowerCase()
    ) {
      ccList.push(signedInAlertEmail);
    }
    if (signedInAlertEmail?.toLowerCase() !== ownerSecondary.toLowerCase()) {
      ccList.push(ownerSecondary);
    }

    const sent = await sendGmailMessage(accessToken, {
      to: ownerPrimary,
      cc: ccList.length > 0 ? ccList.join(', ') : undefined,
      replyTo: intake.email,
      subject: `[${scopeTitle}${calendarEvent ? ' + 30m Callback' : ''}] ${intake.name} — ${intake.categoryLabel}`,
      textBody: assembledSummary,
    });
    gmailAlertSent = true;
    gmailMessageId = sent.id;
  } catch (err: any) {
    warnings.push(`Gmail notification failed: ${err?.message || 'Check Gmail permissions'}`);
  }

  // 4. Create follow-up "Reply to ..." Google Task
  let taskItem: GoogleTaskItem | null = null;
  let googleTaskCreated = false;
  const taskTitle = `Reply to ${intake.name} — ${scopeTitle} (${intake.categoryLabel})`;
  try {
    const taskNotes = [
      `Email: ${intake.email}`,
      intake.phone ? `Phone: ${intake.phone}` : '',
      intake.location ? `Location: ${intake.location}` : '',
      formattedSchedule ? `30-min Callback / Work: ${formattedSchedule}` : '',
      calendarEvent?.htmlLink ? `Calendar: ${calendarEvent.htmlLink}` : '',
      ``,
      intake.details || '',
    ]
      .filter(Boolean)
      .join('\n');

    taskItem = await createGoogleTask(accessToken, taskTitle, taskNotes, intake.preferredDateTime);
    googleTaskCreated = Boolean(taskItem);
    if (!googleTaskCreated) {
      warnings.push('Google Task follow-up could not be created.');
    }
  } catch (err: any) {
    warnings.push(`Google Task error: ${err?.message || 'Unknown error'}`);
  }

  // 5. Add / Label customer in Google Contacts under "Customers from form"
  let contactLabeled = false;
  let contactAction: 'created' | 'labeled_existing' | undefined;
  try {
    const contactResult = await addCustomerToContactsGroup(accessToken, {
      name: intake.name,
      email: intake.email,
      phone: intake.phone,
      organization: intake.organization,
      location: intake.location,
      notes: `${scopeTitle} inquiry (${intake.categoryLabel}): ${intake.details || 'Submitted via portfolio'}`,
    });
    contactLabeled = true;
    contactAction = contactResult.action;
  } catch (err: any) {
    warnings.push(`Google Contacts labeling failed: ${err?.message || 'Check Contacts permissions'}`);
  }

  // 6. Push assembled packet to Google Chat webhook & Resend email relay
  const hookRes = await dispatchWebhookNotification({
    eventType: intake.scope,
    scope: intake.scope,
    title: `New ${scopeTitle} Packet (${intake.categoryLabel})`,
    summary: intake.details || 'Assembled request summary',
    assembledSummary,
    visitorName: intake.name,
    visitorEmail: intake.email,
    visitorPhone: intake.phone,
    preferredDateTime: formattedSchedule || undefined,
    suggestedTaskTitle: taskTitle,
  });

  // 7. Save verified record + OwnerNotification atomically via writeBatch
  let firestoreDocId: string | null = null;
  let notificationId: string | null = null;
  try {
    if (intake.scope === 'pure_computers') {
      const validCats = ['build', 'repair', 'it', 'data'] as const;
      const cat = validCats.includes(intake.category as any)
        ? (intake.category as 'build' | 'repair' | 'it' | 'data')
        : 'repair';
      const batchRes = await submitConsultationBatch(
        {
          userId: user.uid,
          userEmail: intake.email,
          userName: intake.name,
          serviceCategory: cat,
          remoteOnly: Boolean(intake.remoteOnly),
          details: intake.details || 'Custom service quote request',
          phone: intake.phone || 'Not provided',
          preferredDateTime: formattedSchedule || undefined,
          googleFormSubmitted: false,
          gmailAlertSent: gmailAlertSent || hookRes.emailDispatched,
          googleTaskCreated,
          calendarEventLink: calendarEvent?.htmlLink,
          contactLabeled,
          webhookNotified: hookRes.webhookDispatched || hookRes.emailDispatched,
        },
        {
          sourceType: 'pure_computers',
          title: `New Pure Computers Packet — ${intake.name}`,
          summary: `${intake.categoryLabel}${formattedSchedule ? ` · Preferred: ${formattedSchedule}` : ''}\n${intake.details || ''}`.trim(),
          suggestedTaskTitle: taskTitle,
          googleTaskId: taskItem?.id,
          webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
        }
      );
      firestoreDocId = batchRes.docId;
      notificationId = batchRes.notificationId;
    } else {
      const validTypes = ['employer', 'contract', 'portfolio_build'] as const;
      const inquiryType = validTypes.includes(intake.category as any)
        ? (intake.category as 'employer' | 'contract' | 'portfolio_build')
        : 'contract';
      const batchRes = await submitHireInquiryBatch(
        {
          userId: user.uid,
          name: intake.name,
          email: intake.email,
          phone: intake.phone,
          location: intake.location || 'Unspecified',
          organization: intake.organization,
          inquiryType,
          budgetOrTimeline: intake.budgetOrTimeline,
          message: intake.details || 'Assembled inquiry via Hire Me / Contact Me',
          preferredDateTime: formattedSchedule || undefined,
          googleFormSubmitted: false,
          gmailAlertSent: gmailAlertSent || hookRes.emailDispatched,
          googleTaskCreated,
          calendarEventLink: calendarEvent?.htmlLink,
          contactLabeled,
          webhookNotified: hookRes.webhookDispatched || hookRes.emailDispatched,
        },
        {
          sourceType: 'hire_me',
          title: `New Hire / Contact Packet — ${intake.name}`,
          summary: `${intake.categoryLabel}${formattedSchedule ? ` · Preferred: ${formattedSchedule}` : ''}\n${intake.details || ''}`.trim(),
          suggestedTaskTitle: taskTitle,
          googleTaskId: taskItem?.id,
          webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
        }
      );
      firestoreDocId = batchRes.docId;
      notificationId = batchRes.notificationId;
    }
  } catch (err: any) {
    warnings.push(`Firestore sync notice: ${err?.message || 'Unable to save record'}`);
  }

  return {
    signedInAlertEmail: ownerPrimary,
    isGuestSubmission: false,
    googleFormSubmitted: false,
    gmailAlertSent: gmailAlertSent || hookRes.emailDispatched,
    gmailMessageId,
    chatDispatched: hookRes.chatDispatched,
    googleTaskCreated,
    taskItem,
    contactLabeled,
    contactAction,
    calendarEvent,
    firestoreDocId,
    notificationId,
    webhookDispatched: hookRes.webhookDispatched || hookRes.emailDispatched,
    assembledSummary,
    warnings,
  };
};
