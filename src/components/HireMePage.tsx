import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Building2,
  Code2,
  Sparkles,
  MapPin,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Cpu,
  Wrench,
  Music,
  Server,
  Award,
  UserCheck,
  ArrowRight,
  Globe,
  FileSpreadsheet,
  ListTodo,
  Calendar,
  Clock,
  Link2,
  Eye,
  LogOut,
  CheckSquare,
  Users,
  Bell,
  Settings2,
} from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { profileData } from '../data/profileData';
import { useToast } from '../context/ToastContext';
import { handleImageError } from '../utils/imageUtils';
import { User } from 'firebase/auth';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import {
  initAuth,
  googleSignIn,
  logout as googleLogout,
  listGoogleTasks,
  completeGoogleTask,
  listGoogleFormResponses,
  loadOrLinkFormConfig,
  executeWorkspaceIntake,
  getDefaultReadyFormUrl,
  GoogleTaskItem,
  GoogleFormResponseSummary,
  WorkspaceExecutionReport,
} from '../services/googleWorkspace';
import {
  fetchFormConfig,
  fetchUserHireInquiriesPage,
  isSiteOwnerEmail,
  FormConfigRecord,
  HireInquiryRecord,
} from '../services/consultationStore';
import { WorkspaceConfirmModal, GoogleSignInButton } from './WorkspaceConfirmModal';
import { MeetChatReachCard } from './MeetChatReachCard';
import { OwnerInboxModal } from './OwnerInboxModal';

export type HireInquiryType = 'employer' | 'contract' | 'portfolio_build';

interface HireMePageProps {
  currentTheme: JekyllTheme;
  initialInquiryType?: HireInquiryType;
  onNavigateTab: (tab: PortfolioTabId) => void;
}

const INQUIRY_OPTIONS: {
  id: HireInquiryType;
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'employer',
    title: 'Employer / Full-Time Role',
    subtitle: "I'm an employer or recruiter interested in hiring Nate for a technical or leadership role.",
    badge: 'Engineering / IT',
    icon: <Building2 className="w-5 h-5 text-sky-400" />,
  },
  {
    id: 'contract',
    title: 'Contract / Consulting Job',
    subtitle: 'I want to hire Nate for a contract engineering, IT infrastructure, automation, or custom build job.',
    badge: 'Project / Contract',
    icon: <Wrench className="w-5 h-5 text-amber-400" />,
  },
  {
    id: 'portfolio_build',
    title: 'Interactive Portfolio Like This One',
    subtitle: 'I want Nate to build me a custom interactive portfolio / link-in-bio site starting at $20.',
    badge: 'From $20',
    icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
  },
];

export const HireMePage: React.FC<HireMePageProps> = ({
  currentTheme,
  initialInquiryType = 'contract',
  onNavigateTab,
}) => {
  const { showSuccess, showWarning, showError } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [organization, setOrganization] = useState('');
  const [inquiryType, setInquiryType] = useState<HireInquiryType>(initialInquiryType);
  const [budgetOrTimeline, setBudgetOrTimeline] = useState('');
  const [preferredDateTime, setPreferredDateTime] = useState('');
  const [message, setMessage] = useState('');

  // Google Workspace State (Optional)
  const defaultReadyFormUrl = getDefaultReadyFormUrl('hire_me');
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [formConfig, setFormConfig] = useState<FormConfigRecord | null>(null);
  const [showAdvancedFormSettings, setShowAdvancedFormSettings] = useState(false);
  const [creatingForm, setCreatingForm] = useState(false);
  const [showLinkFormBox, setShowLinkFormBox] = useState(false);
  const [pasteFormInput, setPasteFormInput] = useState('');
  const [linkingForm, setLinkingForm] = useState(false);
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [showResponsesModal, setShowResponsesModal] = useState(false);
  const [formResponses, setFormResponses] = useState<GoogleFormResponseSummary[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [showOwnerInbox, setShowOwnerInbox] = useState(false);

  // Cursor-paginated submitted inquiries for signed-in users
  const [userInquiries, setUserInquiries] = useState<HireInquiryRecord[]>([]);
  const [inquiriesCursor, setInquiriesCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [inquiriesHasMore, setInquiriesHasMore] = useState(false);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  // Explicit Confirmation & Submission State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<{
    mailtoUrl: string;
    plainText: string;
    emailDispatched: boolean;
    report?: WorkspaceExecutionReport;
  } | null>(null);
  const [copiedEmailText, setCopiedEmailText] = useState(false);

  useEffect(() => {
    setInquiryType(initialInquiryType);
  }, [initialInquiryType]);

  const loadUserInquiries = async (userId: string, append = false) => {
    setLoadingInquiries(true);
    try {
      const page = await fetchUserHireInquiriesPage(
        userId,
        10,
        append ? inquiriesCursor : null
      );
      setUserInquiries((prev) => (append ? [...prev, ...page.items] : page.items));
      setInquiriesCursor(page.lastDoc);
      setInquiriesHasMore(page.hasMore);
    } catch {
      // Non-blocking
    } finally {
      setLoadingInquiries(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAuthToken(token);
        fetchTasks(token);
        loadUserInquiries(currentUser.uid, false);
        fetchFormConfig(currentUser.uid, 'hire_me')
          .then((cfg) => setFormConfig(cfg))
          .catch(() => {});
      },
      () => {
        setUser(null);
        setAuthToken(null);
        setTasks([]);
        setUserInquiries([]);
        setInquiriesCursor(null);
        setInquiriesHasMore(false);
        setFormConfig(null);
      }
    );
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTasks = async (token: string) => {
    setLoadingTasks(true);
    try {
      const items = await listGoogleTasks(token);
      setTasks(items);
    } catch {
      // Non-blocking
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAuthToken(res.accessToken);
        fetchTasks(res.accessToken);
        loadUserInquiries(res.user.uid, false);
        fetchFormConfig(res.user.uid, 'hire_me')
          .then((cfg) => setFormConfig(cfg))
          .catch(() => {});
        showSuccess(
          'Connected to Google Workspace',
          `Signed in as ${res.user.displayName || res.user.email}. Forms, Gmail, Tasks, Calendar & Contacts ready.`
        );
      } else {
        showWarning('Sign-In Cancelled', 'Google sign-in popup was closed before completion.');
      }
    } catch (err: any) {
      showError('Google Sign-In Failed', err?.message || 'Unable to sign in with Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await googleLogout();
    setUser(null);
    setAuthToken(null);
    setTasks([]);
    setFormConfig(null);
    showSuccess('Signed Out', 'Disconnected from Google Workspace.');
  };

  const handleCompleteTask = async (taskId: string) => {
    if (!authToken) return;
    const ok = await completeGoogleTask(authToken, taskId);
    if (ok) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: 'completed' } : t)));
      showSuccess('Task Completed', 'Google Task marked as resolved.');
    }
  };

  const handleCreateGoogleForm = async () => {
    if (!authToken || !user) {
      showWarning('Google Sign-In Required', 'Sign in with Google first to create or link a form.');
      return;
    }
    setCreatingForm(true);
    try {
      const saved = await loadOrLinkFormConfig({
        user,
        accessToken: authToken,
        scope: 'hire_me',
        autoCreate: true,
        existingCreatedAt: formConfig?.createdAt,
      });
      if (saved) {
        setFormConfig(saved);
        showSuccess(
          'Contact & Hire Google Form Created!',
          'Form saved in Google Drive and connected for Hire Me & Contact Me responses.'
        );
      }
    } catch (err: any) {
      showError('Google Form Error', err?.message || 'Unable to create Google Form.');
    } finally {
      setCreatingForm(false);
    }
  };

  const handleLinkExistingForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !user) {
      showWarning('Google Sign-In Required', 'Sign in with Google first.');
      return;
    }
    if (!pasteFormInput.trim()) return;
    setLinkingForm(true);
    try {
      const saved = await loadOrLinkFormConfig({
        user,
        accessToken: authToken,
        scope: 'hire_me',
        urlOrId: pasteFormInput.trim(),
        existingCreatedAt: formConfig?.createdAt,
      });
      if (saved) {
        setFormConfig(saved);
        setPasteFormInput('');
        setShowLinkFormBox(false);
        showSuccess('Existing Google Form Linked', `Connected "${saved.title}".`);
      }
    } catch (err: any) {
      showError('Link Form Failed', err?.message || 'Invalid Google Form link or ID.');
    } finally {
      setLinkingForm(false);
    }
  };

  const handleOpenResponses = async () => {
    if (!authToken || !formConfig?.formId) {
      showWarning('No Linked Form', 'Create or link a Google Form first.');
      return;
    }
    setShowResponsesModal(true);
    setLoadingResponses(true);
    try {
      const rows = await listGoogleFormResponses(authToken, formConfig.formId);
      setFormResponses(rows);
    } finally {
      setLoadingResponses(false);
    }
  };

  const selectedOption = INQUIRY_OPTIONS.find((opt) => opt.id === inquiryType);
  const selectedTypeLabel = selectedOption ? selectedOption.title : inquiryType;

  const buildEmailPayload = () => {
    const formattedSchedule = preferredDateTime
      ? new Date(preferredDateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
      : '';
    const subject = `[Contact / Hire Nate: ${selectedTypeLabel}] Inquiry from ${name} (${location})`;
    const bodyLines = [
      `Hi Nate,`,
      ``,
      `I reached out via the Contact Me / Hire Me page on your portfolio.`,
      ``,
      `--- Contact & Background ---`,
      `Who I am: ${name}${organization ? ` (${organization})` : ''}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      `Where I'm from: ${location}`,
      `Inquiry Category: ${selectedTypeLabel}`,
      budgetOrTimeline ? `Role / Timeline / Budget: ${budgetOrTimeline}` : null,
      formattedSchedule ? `Preferred 30-Min Callback / Work Time: ${formattedSchedule}` : null,
      ``,
      `--- Details ---`,
      message.trim() || 'Looking forward to connecting!',
    ].filter((line): line is string => line !== null);

    const plainText = bodyLines.join('\n');
    const primaryEmail = 'NateMina@gmail.com';
    const ccEmail = 'nate@purecomp.onmicrosoft.com';
    const mailtoUrl = `mailto:${primaryEmail}?cc=${encodeURIComponent(ccEmail)}&subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(plainText)}`;

    return { mailtoUrl, plainText };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !location.trim()) {
      showError('Missing Fields', 'Please enter your name, email address, and where you are from.');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmWorkspaceSubmit = async () => {
    setSubmitting(true);
    const { mailtoUrl, plainText } = buildEmailPayload();
    let emailDispatched = false;

    try {
      const report = await executeWorkspaceIntake({
        user,
        accessToken: authToken,
        formConfig,
        intake: {
          scope: 'hire_me',
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          location: location.trim(),
          organization: organization.trim(),
          category: inquiryType,
          categoryLabel: selectedTypeLabel,
          budgetOrTimeline: budgetOrTimeline.trim(),
          details: message.trim() || 'Looking forward to connecting!',
          preferredDateTime: preferredDateTime.trim() || undefined,
          sendDirectEmailToNate: true,
        },
      });

      if (user) {
        loadUserInquiries(user.uid, false);
      }

      if (report.taskItem) {
        setTasks((prev) => [report.taskItem!, ...prev]);
      }

      emailDispatched = report.gmailAlertSent;

      // Also persist server backup log
      fetch('/api/hire-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          location: location.trim(),
          organization: organization.trim(),
          inquiryType,
          budgetOrTimeline: budgetOrTimeline.trim(),
          message: message.trim(),
        }),
      }).catch(() => {});

      setSubmittedData({ mailtoUrl, plainText, emailDispatched, report });
      setShowConfirmModal(false);

      showSuccess(
        report.isGuestSubmission ? 'Inquiry Saved & Nate Notified!' : 'Contact & Hire Inquiry Synced!',
        report.isGuestSubmission
          ? 'Saved to Firebase, dispatched webhook alert to Nate, and queued a follow-up task (no sign-in required).'
          : `Saved to Google Workspace, Gmail alert sent to ${report.signedInAlertEmail}, follow-up Task created, and contact added under "Customers from form".`
      );

      if (report.warnings.length > 0) {
        showWarning('Submission Notices', report.warnings.join(' | '));
      }
    } catch (err: any) {
      showError('Submission Failed', err?.message || 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = () => {
    if (!submittedData) return;
    navigator.clipboard?.writeText(submittedData.plainText).catch(() => {});
    setCopiedEmailText(true);
    setTimeout(() => setCopiedEmailText(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Hero Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl relative overflow-hidden space-y-6`}
      >
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <img
              src={profileData.avatarUrl}
              alt={profileData.name}
              data-filename="MAIN.jpg"
              onError={(e) => handleImageError(e, 'MAIN.jpg')}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-emerald-500/50 shadow-xl shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Available for Full-Time, Contract &amp; Custom Portfolio Builds</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-slate-100 tracking-tight">
                Contact &amp; Hire Nathaniel (Nate) Mina
              </h1>
              <p className="text-xs sm:text-sm font-sans text-slate-300 max-w-2xl leading-relaxed">
                Mechanical Engineer (RIT B.S.), Systems Architect, CEO of{' '}
                <strong className="text-emerald-400">Pure Computers</strong>, and full-stack builder. Whether you&apos;re hiring for an engineering role, need a tough technical contract solved, or want a custom interactive portfolio built starting at <strong className="text-amber-300">$20</strong>—let&apos;s build something great.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2 shrink-0">
            <a
              href="tel:5854841764"
              className="px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-emerald-500/50 text-xs font-mono text-slate-200 flex items-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-emerald-400" />
              <span>{profileData.phone}</span>
            </a>
            <a
              href="mailto:NateMina@gmail.com"
              className="px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-sky-500/50 text-xs font-mono text-slate-200 flex items-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4 text-sky-400" />
              <span>NateMina@gmail.com</span>
            </a>
          </div>
        </div>

        {/* Ready-Made Form & Optional Google Workspace Strip */}
        <div className="relative z-10 pt-4 border-t border-slate-800/80 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-mono font-bold text-sky-300 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                <span>
                  {user
                    ? `Workspace Connected: ${user.email}`
                    : 'Ready-Made Contact & Hire Form · Sign-In Optional'}
                </span>
              </div>
              <p className="text-[11px] font-sans text-slate-400">
                Submit directly without signing in — saves to Firebase, notifies Nate via webhook, and queues a follow-up task. Sign in with Google for optional Calendar invites, Gmail alerts, and Contacts labeling.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!user ? (
                <GoogleSignInButton
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Connecting...' : 'Sign in (Optional)'}
                />
              ) : (
                <>
                  {isSiteOwnerEmail(user.email) && (
                    <button
                      type="button"
                      onClick={() => setShowOwnerInbox(true)}
                      className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Owner Alerts &amp; Voice Logs</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowTasksModal(true)}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ListTodo className="w-3.5 h-3.5" />
                    <span className="tabular-nums">
                      Tasks ({tasks.filter((t) => t.status === 'needsAction').length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedFormSettings((v) => !v)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5 text-sky-400" />
                    <span>Google Form Settings</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    title="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {user && showAdvancedFormSettings && (
            <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-300">
                  Optional: Link an existing Google Form or create one in Drive
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateGoogleForm}
                    disabled={creatingForm}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{creatingForm ? 'Creating...' : formConfig ? 'Recreate Google Form' : 'Create Google Form'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLinkFormBox((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-purple-400" />
                    <span>Paste Form Link</span>
                  </button>

                  {formConfig && (
                    <button
                      type="button"
                      onClick={handleOpenResponses}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Responses</span>
                    </button>
                  )}
                </div>
              </div>

              {showLinkFormBox && (
                <form
                  onSubmit={handleLinkExistingForm}
                  className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
                >
                  <input
                    type="text"
                    value={pasteFormInput}
                    onChange={(e) => setPasteFormInput(e.target.value)}
                    placeholder="Paste existing Google Form URL (https://docs.google.com/forms/d/...) or Form ID"
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 focus:border-purple-500 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={linkingForm}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {linkingForm ? 'Linking...' : 'Save Linked Form'}
                  </button>
                </form>
              )}
            </div>
          )}

          {(formConfig?.responderUri || defaultReadyFormUrl) && (
            <div className="px-3.5 py-2 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs font-mono text-purple-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                Connected Google Form: <strong>{formConfig?.title || 'Hire Me / Contact Me Form'}</strong>
              </span>
              <a
                href={formConfig?.responderUri || defaultReadyFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white flex items-center gap-1 font-bold"
              >
                <span>Open Form</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Main Split Grid: Left About Me Info | Right Email Contact Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: About Me Summary & Capabilities */}
        <div className="lg:col-span-5 space-y-6">
          <div
            className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-5`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-mono font-bold text-slate-100">
                  About Me Snapshot
                </h2>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                Polymath Profile
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm font-sans text-slate-300 leading-relaxed">
              <p>
                I&apos;m a mechanical engineer turned systems architect and entrepreneur who thrives at the intersection of physical engineering, resilient IT infrastructure, and modern full-stack software.
              </p>
              <p>
                With over a decade leading <strong className="text-slate-100">Pure Computers</strong>, engineering marine fiber networks for <strong className="text-slate-100">Waveguide Communications</strong>, and designing energy systems at <strong className="text-slate-100">Siemens Energy</strong>, I approach every problem from first principles—and also produce original music under <strong className="text-purple-300">DomInNATEly</strong>.
              </p>
            </div>

            {/* Core Highlight Cards */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                <Cpu className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    Systems &amp; Hardware Architecture
                  </div>
                  <p className="text-[11px] font-sans text-slate-400 mt-0.5">
                    Custom multi-GPU compute nodes, liquid thermal loops, marine IT, and enterprise networking.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                <Server className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    Full-Stack Web, AI &amp; Automation
                  </div>
                  <p className="text-[11px] font-sans text-slate-400 mt-0.5">
                    React, TypeScript, Express, Python pipelines, Power Automate, and Gemini / local LLM workflows.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                <Award className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    RIT B.S. Mechanical Engineering
                  </div>
                  <p className="text-[11px] font-sans text-slate-400 mt-0.5">
                    Minor in Mathematics &amp; Computer Science • Dean&apos;s List • SolidWorks, AutoCAD &amp; FEA.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-start gap-3">
                <Music className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-slate-100">
                    Creative Direction &amp; Philosophy
                  </div>
                  <p className="text-[11px] font-sans text-slate-400 mt-0.5">
                    Author of{' '}
                    <a
                      href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline font-medium"
                    >
                      <em>&ldquo;The System &amp; The Soul&rdquo;</em>
                    </a>{' '}
                    (book about Elon Musk) and electronic/alt-rock artist as @DomInNATEly.
                  </p>
                </div>
              </div>
            </div>

            {/* Deep Links to Explore More */}
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('about')}
                className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Read Full About Me</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('resume')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>View CV &amp; Resume</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>See Works</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* $20 Custom Interactive Portfolio Promo Box */}
          <div className="p-6 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/50 via-slate-900 to-sky-950/40 shadow-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-4 h-4" />
                <span>Custom Portfolio Package</span>
              </span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                From $20
              </span>
            </div>
            <h3 className="text-base font-mono font-bold text-slate-100">
              Want an Interactive Portfolio Like This One?
            </h3>
            <p className="text-xs font-sans text-slate-300 leading-relaxed">
              Get a fast, modern, mobile-ready Link-in-Bio &amp; interactive portfolio tailored to your brand, resume, music, or business starting at <strong className="text-emerald-400">$20</strong>. <strong>First, text me at 585-484-1764</strong> and I will call you as soon as possible!
            </p>
            <button
              type="button"
              onClick={() => setInquiryType('portfolio_build')}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
            >
              Select &ldquo;$20+ Portfolio Build&rdquo; in Form &rarr;
            </button>
          </div>
        </div>

        {/* Right Column: Contact & Hire Form */}
        <div className="lg:col-span-7">
          <div
            className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl space-y-6`}
          >
            <div className="border-b border-slate-800 pb-4 space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider">
                <Mail className="w-4 h-4" />
                <span>Direct Email Inquiry</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-mono font-bold text-slate-100">
                Tell Me About You &amp; Your Project
              </h2>
              <p className="text-xs font-sans text-slate-400">
                Fill out who you are, where you&apos;re from, and what you&apos;re looking to hire me for—this will record your inquiry and open a pre-addressed email straight to Nate.
              </p>
            </div>

            {submittedData ? (
              <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-base font-mono font-bold text-emerald-300">
                      {submittedData.report?.isGuestSubmission
                        ? 'Inquiry Saved & Alert Sent to Nate!'
                        : 'Inquiry Synced to Google Workspace!'}
                    </h3>
                    <p className="text-xs font-sans text-slate-300 leading-relaxed">
                      {submittedData.report?.isGuestSubmission
                        ? 'Your inquiry was stored safely in Firebase, dispatched via webhook notification, and queued for a Google Task follow-up (no sign-in required).'
                        : (
                          <>
                            Your message was processed across Google Workspace and alerted to{' '}
                            <strong>{submittedData.report?.signedInAlertEmail || 'your Workspace Gmail'}</strong>.
                          </>
                        )}
                    </p>
                  </div>
                </div>

                {submittedData.report && (
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className={`px-2.5 py-1 rounded-lg border ${submittedData.report.firestoreDocId ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                      Firebase: {submittedData.report.firestoreDocId ? 'Saved' : 'Logged'}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg border ${submittedData.report.gmailAlertSent || submittedData.report.webhookDispatched ? 'bg-sky-500/20 border-sky-500/40 text-sky-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                      Owner Alert: {submittedData.report.gmailAlertSent ? 'Gmail + Webhook Sent' : submittedData.report.webhookDispatched ? 'Webhook Sent' : 'Logged'}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg border ${submittedData.report.googleTaskCreated ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                      Follow-Up Task: {submittedData.report.googleTaskCreated ? 'Reply Added' : 'Queued for Owner'}
                    </span>
                    {!submittedData.report.isGuestSubmission && (
                      <span className={`px-2.5 py-1 rounded-lg border ${submittedData.report.contactLabeled ? 'bg-amber-500/20 border-amber-500/40 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                        Contacts (&ldquo;Customers from form&rdquo;): {submittedData.report.contactLabeled ? 'Saved' : 'Skipped'}
                      </span>
                    )}
                    {submittedData.report.calendarEvent && (
                      <a
                        href={submittedData.report.calendarEvent.htmlLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg border bg-sky-600/20 border-sky-400/40 text-sky-200 hover:text-white inline-flex items-center gap-1"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>30-Min Calendar Event</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {submittedData.plainText}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={submittedData.mailtoUrl}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Open Email Client</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedEmailText ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied Email Body!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubmittedData(null)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-mono transition-colors cursor-pointer ml-auto"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Step 1: Inquiry Type Selection */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-mono font-bold text-slate-200">
                    1. How are you looking to hire me? <span className="text-rose-400">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    {INQUIRY_OPTIONS.map((opt) => {
                      const active = inquiryType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setInquiryType(opt.id)}
                          className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                            active
                              ? 'bg-emerald-500/10 border-emerald-500 shadow-md shadow-emerald-950/30'
                              : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                            {opt.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`text-xs sm:text-sm font-mono font-bold ${
                                  active ? 'text-emerald-300' : 'text-slate-100'
                                }`}
                              >
                                {opt.title}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                                {opt.badge}
                              </span>
                            </div>
                            <p className="text-[11px] font-sans text-slate-400 mt-1 leading-relaxed">
                              {opt.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Who they are */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200">
                      2. Who are you? (Your Name) <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sarah Jenkins"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200">
                      Company / Organization (Optional)
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Acme Engineering / Independent"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>
                </div>

                {/* Step 3: Where they're from & Contact info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        3. Where are you from? <span className="text-rose-400">*</span>
                      </span>
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Rochester, NY / Austin, TX / Remote"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200">
                      Your Email Address <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 123-4567"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-mono font-bold text-slate-200">
                      {inquiryType === 'employer'
                        ? 'Role / Position Title'
                        : inquiryType === 'portfolio_build'
                        ? 'Target Budget / Style Preference'
                        : 'Project Timeline / Budget'}
                    </label>
                    <input
                      type="text"
                      value={budgetOrTimeline}
                      onChange={(e) => setBudgetOrTimeline(e.target.value)}
                      placeholder={
                        inquiryType === 'employer'
                          ? 'e.g. Senior Systems Engineer'
                          : inquiryType === 'portfolio_build'
                          ? 'e.g. $20 Starter / Custom Theme + Links'
                          : 'e.g. 2 weeks / Flexible'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                    />
                  </div>
                </div>

                {/* Step 4: Optional Callback / Work Date Picker + Details */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono font-bold text-slate-200 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-sky-400" />
                      <span>Preferred Callback / Work Date &amp; Time (Optional — 30-Min Calendar Event)</span>
                    </label>
                    {preferredDateTime && (
                      <button
                        type="button"
                        onClick={() => setPreferredDateTime('')}
                        className="text-[11px] font-mono text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    value={preferredDateTime}
                    onChange={(e) => setPreferredDateTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 focus:border-sky-500 outline-none"
                  />
                  <p className="text-[10px] font-sans text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sky-400" />
                    <span>Books a 30-minute Google Calendar event on your primary calendar &amp; emails the alert.</span>
                  </p>
                </div>

                {/* Step 5: Details */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono font-bold text-slate-200">
                    4. Project, Job, or Portfolio Details
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      inquiryType === 'employer'
                        ? 'Share details about the team, role responsibilities, and location/remote setup...'
                        : inquiryType === 'portfolio_build'
                        ? 'Tell me about the links, sections, colors, or features you want in your custom interactive portfolio...'
                        : 'Describe the contract scope, technical stack, hardware needs, or goals...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      {user
                        ? 'Syncs Forms, Gmail, Tasks, Contacts & Calendar'
                        : 'No Sign-In Needed · Instant Firebase Save & Owner Alert'}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white text-xs font-mono font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Submitting...' : user ? 'Send & Sync to Workspace' : 'Send & Notify Nate'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Live Reach: Google Meet or Google Chat */}
      <MeetChatReachCard
        currentTheme={currentTheme}
        user={user}
        authToken={authToken}
        contextLabel="Contact Me / Hire Me"
      />

      {/* Signed-In User's Submitted Hire / Contact Inquiries (Cursor Paginated) */}
      {user && userInquiries.length > 0 && (
        <div
          className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-mono font-bold text-slate-100">
              Your Previous Contact &amp; Hire Inquiries ({userInquiries.length})
            </h3>
            <button
              type="button"
              onClick={() => loadUserInquiries(user.uid, false)}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 cursor-pointer"
            >
              Refresh
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {userInquiries.map((inq) => (
              <div key={inq.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-400 font-bold uppercase">{inq.inquiryType}</span>
                  <span className="text-sky-300">{inq.status}</span>
                </div>
                <p className="text-xs font-sans text-slate-300 line-clamp-2">{inq.message}</p>
                {inq.preferredDateTime && (
                  <div className="text-[11px] font-mono text-sky-400">
                    Callback: {inq.preferredDateTime}
                  </div>
                )}
              </div>
            ))}
          </div>
          {inquiriesHasMore && (
            <button
              type="button"
              disabled={loadingInquiries}
              onClick={() => loadUserInquiries(user.uid, true)}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 cursor-pointer"
            >
              {loadingInquiries ? 'Loading more...' : 'Load More Inquiries'}
            </button>
          )}
        </div>
      )}

      {/* Google Tasks Drawer */}
      {showTasksModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl p-6 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-5 shadow-2xl`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ListTodo className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-mono font-bold text-slate-100">
                    Google Tasks Reply List
                  </h3>
                  <p className="text-xs font-mono text-slate-400">
                    Follow-up tasks created from Contact Me / Hire Me submissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTasksModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {loadingTasks ? (
                <div className="text-center py-8 text-xs font-mono text-slate-400">Loading Google Tasks...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 text-xs font-mono text-slate-400">
                  No tasks found yet. Submit an inquiry to create a reply task!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className={`text-xs font-mono font-bold ${task.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {task.title}
                      </div>
                      {task.notes && (
                        <p className="text-xs font-sans text-slate-400 whitespace-pre-line leading-relaxed">
                          {task.notes}
                        </p>
                      )}
                    </div>
                    {task.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(task.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-mono text-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>Complete</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Google Form Responses Drawer */}
      {showResponsesModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl p-6 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-5 shadow-2xl`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-mono font-bold text-slate-100">
                    Google Form Responses ({formResponses.length})
                  </h3>
                  <p className="text-xs font-mono text-slate-400 truncate max-w-md">
                    {formConfig?.title || 'Hire Me / Contact Me Google Form'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResponsesModal(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {loadingResponses ? (
                <div className="text-center py-8 text-xs font-mono text-slate-400">Loading Google Form responses...</div>
              ) : formResponses.length === 0 ? (
                <div className="text-center py-8 text-xs font-mono text-slate-400">
                  No responses recorded on this Google Form yet.
                </div>
              ) : (
                formResponses.map((resp) => (
                  <div key={resp.responseId} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>{resp.respondentEmail || 'Form Respondent'}</span>
                      <span>{resp.createTime ? new Date(resp.createTime).toLocaleString() : ''}</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      {resp.answers.map((a, idx) => (
                        <div key={idx} className="font-sans text-slate-300">
                          <span className="font-mono text-slate-400">{a.question}: </span>
                          <span className="text-slate-100">{a.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner Inbox & Queued Tasks Modal */}
      <OwnerInboxModal
        isOpen={showOwnerInbox}
        onClose={() => setShowOwnerInbox(false)}
        authToken={authToken}
        currentTheme={currentTheme}
        onTasksSynced={() => {
          if (authToken) fetchTasks(authToken);
        }}
      />

      {/* Explicit Workspace Action Confirmation Modal */}
      <WorkspaceConfirmModal
        isOpen={showConfirmModal}
        onClose={() => !submitting && setShowConfirmModal(false)}
        onConfirm={handleConfirmWorkspaceSubmit}
        onSignIn={handleLogin}
        isSignedIn={Boolean(user && authToken)}
        isSigningIn={isLoggingIn}
        isExecuting={submitting}
        signedInEmail={user?.email}
        currentTheme={currentTheme}
        scopeLabel="Hire Me / Contact Me"
        customerName={name}
        customerEmail={email}
        categoryLabel={selectedTypeLabel}
        preferredDateTime={preferredDateTime}
        hasLinkedForm={Boolean(formConfig?.responderUri || defaultReadyFormUrl)}
        formTitle={formConfig?.title || 'Hire Me / Contact Me Ready Form'}
      />
    </div>
  );
};
