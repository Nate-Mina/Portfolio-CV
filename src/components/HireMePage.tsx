import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Code2,
  Mail,
  Phone,
  ExternalLink,
  Cpu,
  Music,
  Server,
  Award,
  UserCheck,
  ArrowRight,
  FileSpreadsheet,
  ListTodo,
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
  getDefaultReadyFormUrl,
  GoogleTaskItem,
  GoogleFormResponseSummary,
} from '../services/googleWorkspace';
import { isSafeGoogleFormUrl } from '../utils/urlSafety';
import {
  fetchFormConfig,
  fetchUserHireInquiriesPage,
  isSiteOwnerEmail,
  FormConfigRecord,
  HireInquiryRecord,
} from '../services/consultationStore';
import { GoogleSignInButton } from './WorkspaceConfirmModal';
import { GuidedContactHub } from './GuidedContactHub';
import { OwnerInboxModal } from './OwnerInboxModal';

export type HireInquiryType = 'employer' | 'contract' | 'portfolio_build';

interface HireMePageProps {
  currentTheme: JekyllTheme;
  initialInquiryType?: HireInquiryType;
  onNavigateTab: (tab: PortfolioTabId) => void;
}

export const HireMePage: React.FC<HireMePageProps> = ({
  currentTheme,
  initialInquiryType = 'contract',
  onNavigateTab,
}) => {
  const { showSuccess, showWarning, showError } = useToast();

  const [inquiryType, setInquiryType] = useState<HireInquiryType>(initialInquiryType);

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
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Available for Full-Time, Contract &amp; Custom Portfolio Builds</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-ink tracking-tight">
                Contact &amp; Hire Nathaniel (Nate) Mina
              </h1>
              <p className="text-xs sm:text-sm font-sans text-ink-body max-w-2xl leading-relaxed">
                Mechanical Engineer (RIT B.S.), Systems Architect, CEO of{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">Pure Computers</strong>, and full-stack builder. Whether you&apos;re hiring for an engineering role, need a tough technical contract solved, or want a custom interactive portfolio built starting at <strong className="text-amber-800 dark:text-amber-300">$20</strong>—let&apos;s build something great.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col gap-2 shrink-0">
            <a
              href="tel:5854841764"
              className="px-4 py-2.5 rounded-xl bg-surface-inset border border-edge hover:border-emerald-500/50 text-xs font-mono text-ink-body flex items-center gap-2 transition-colors"
            >
              <Phone className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{profileData.phone}</span>
            </a>
            <a
              href="mailto:NateMina@gmail.com"
              className="px-4 py-2.5 rounded-xl bg-surface-inset border border-edge hover:border-sky-500/50 text-xs font-mono text-ink-body flex items-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4 text-sky-700 dark:text-sky-400" />
              <span>NateMina@gmail.com</span>
            </a>
          </div>
        </div>

        {/* Ready-Made Form & Optional Google Workspace Strip */}
        <div className="relative z-10 pt-4 border-t border-edge flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-mono font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                <span>
                  {user
                    ? `Workspace Connected: ${user.email}`
                    : 'Ready-Made Contact & Hire Form · Sign-In Optional'}
                </span>
              </div>
              <p className="text-[11px] font-sans text-ink-muted">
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
                    className="px-3 py-2 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                    <span>Google Form Settings</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="p-2 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body cursor-pointer"
                    title="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {user && showAdvancedFormSettings && (
            <div className="p-3.5 rounded-2xl bg-surface-inset border border-edge space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-ink-body">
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
                    className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                    <span>Paste Form Link</span>
                  </button>

                  {formConfig && (
                    <button
                      type="button"
                      onClick={handleOpenResponses}
                      className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-purple-800 dark:text-purple-300 border border-purple-500/30 font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer"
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
                    className="flex-1 px-3 py-2 rounded-xl bg-surface border border-edge-strong text-xs font-mono text-ink focus:border-purple-500 outline-none"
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

          {(formConfig?.responderUri || defaultReadyFormUrl) && isSafeGoogleFormUrl(formConfig?.responderUri || defaultReadyFormUrl) && (
            <div className="px-3.5 py-2 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs font-mono text-purple-900 dark:text-purple-200 flex flex-wrap items-center justify-between gap-2">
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
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-purple-700 dark:text-purple-400" />
                <h2 className="text-lg font-mono font-bold text-ink">
                  About Me Snapshot
                </h2>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-800 dark:text-purple-300 border border-purple-500/20">
                Polymath Profile
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm font-sans text-ink-body leading-relaxed">
              <p>
                I&apos;m a mechanical engineer turned systems architect and entrepreneur who thrives at the intersection of physical engineering, resilient IT infrastructure, and modern full-stack software.
              </p>
              <p>
                With over a decade leading <strong className="text-ink">Pure Computers</strong>, engineering marine fiber networks for <strong className="text-ink">Waveguide Communications</strong>, and designing energy systems at <strong className="text-ink">Siemens Energy</strong>, I approach every problem from first principles—and also produce original music under <strong className="text-purple-800 dark:text-purple-300">DomInNATEly</strong>.
              </p>
            </div>

            {/* Core Highlight Cards */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                <Cpu className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-ink">
                    Systems &amp; Hardware Architecture
                  </div>
                  <p className="text-[11px] font-sans text-ink-muted mt-0.5">
                    Custom multi-GPU compute nodes, liquid thermal loops, marine IT, and enterprise networking.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                <Server className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-ink">
                    Full-Stack Web, AI &amp; Automation
                  </div>
                  <p className="text-[11px] font-sans text-ink-muted mt-0.5">
                    React, TypeScript, Express, Python pipelines, Power Automate, and Gemini / local LLM workflows.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                <Award className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-ink">
                    RIT B.S. Mechanical Engineering
                  </div>
                  <p className="text-[11px] font-sans text-ink-muted mt-0.5">
                    Minor in Mathematics &amp; Computer Science • Dean&apos;s List • SolidWorks, AutoCAD &amp; FEA.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                <Music className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-ink">
                    Creative Direction &amp; Philosophy
                  </div>
                  <p className="text-[11px] font-sans text-ink-muted mt-0.5">
                    Author of{' '}
                    <a
                      href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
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
                className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-800 dark:text-purple-300 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Read Full About Me</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('resume')}
                className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>View CV &amp; Resume</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-emerald-700 dark:text-emerald-400 text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>See Works</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* $20 Custom Interactive Portfolio Promo Box */}
          <div className="p-6 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-surface via-surface to-surface-inset shadow-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-4 h-4" />
                <span>Custom Portfolio Package</span>
              </span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                From $20
              </span>
            </div>
            <h3 className="text-base font-mono font-bold text-ink">
              Want an Interactive Portfolio Like This One?
            </h3>
            <p className="text-xs font-sans text-ink-body leading-relaxed">
              Get a fast, modern, mobile-ready Link-in-Bio &amp; interactive portfolio tailored to your brand, resume, music, or business starting at <strong className="text-emerald-700 dark:text-emerald-400">$20</strong>. <strong>First, text me at 585-484-1764</strong> and I will call you as soon as possible!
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

        {/* Right Column: Unified Guided Contact Hub */}
        <div className="lg:col-span-7">
          <GuidedContactHub
            sectionId="hire-contact-hub"
            currentTheme={currentTheme}
            defaultIntent={inquiryType}
            externalIntent={inquiryType}
            user={user}
            authToken={authToken}
            isLoggingIn={isLoggingIn}
            onSignIn={handleLogin}
            formConfig={formConfig}
            contextLabel="Contact Me / Hire Me"
            onSubmitted={() => {
              if (user) {
                loadUserInquiries(user.uid, false);
                if (authToken) fetchTasks(authToken);
              }
            }}
          />
        </div>
      </div>

      {/* Signed-In User's Submitted Hire / Contact Inquiries (Cursor Paginated) */}
      {user && userInquiries.length > 0 && (
        <div
          className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-edge pb-3">
            <h3 className="text-sm font-mono font-bold text-ink">
              Your Previous Contact &amp; Hire Inquiries ({userInquiries.length})
            </h3>
            <button
              type="button"
              onClick={() => loadUserInquiries(user.uid, false)}
              className="px-3 py-1 rounded-lg bg-surface-deep hover:bg-surface-hover text-xs font-mono text-ink-body cursor-pointer"
            >
              Refresh
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {userInquiries.map((inq) => (
              <div key={inq.id} className="p-4 rounded-xl bg-surface-inset border border-edge space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold uppercase">{inq.inquiryType}</span>
                  <span className="text-sky-800 dark:text-sky-300">{inq.status}</span>
                </div>
                <p className="text-xs font-sans text-ink-body line-clamp-2">{inq.message}</p>
                {inq.preferredDateTime && (
                  <div className="text-[11px] font-mono text-sky-700 dark:text-sky-400">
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
              className="w-full py-2 rounded-xl bg-surface hover:bg-surface-hover border border-edge text-xs font-mono text-ink-body cursor-pointer"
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
            <div className="flex items-center justify-between border-b border-edge pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <ListTodo className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-mono font-bold text-ink">
                    Google Tasks Reply List
                  </h3>
                  <p className="text-xs font-mono text-ink-muted">
                    Follow-up tasks created from Contact Me / Hire Me submissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTasksModal(false)}
                className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body font-mono text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {loadingTasks ? (
                <div className="text-center py-8 text-xs font-mono text-ink-muted">Loading Google Tasks...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 text-xs font-mono text-ink-muted">
                  No tasks found yet. Submit an inquiry to create a reply task!
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 rounded-2xl bg-surface-inset border border-edge flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className={`text-xs font-mono font-bold ${task.status === 'completed' ? 'line-through text-ink-subtle' : 'text-ink'}`}>
                        {task.title}
                      </div>
                      {task.notes && (
                        <p className="text-xs font-sans text-ink-muted whitespace-pre-line leading-relaxed">
                          {task.notes}
                        </p>
                      )}
                    </div>
                    {task.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteTask(task.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-800 dark:text-emerald-300 hover:text-white font-mono text-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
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
            <div className="flex items-center justify-between border-b border-edge pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-purple-500/15 text-purple-700 dark:text-purple-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-mono font-bold text-ink">
                    Google Form Responses ({formResponses.length})
                  </h3>
                  <p className="text-xs font-mono text-ink-muted truncate max-w-md">
                    {formConfig?.title || 'Hire Me / Contact Me Google Form'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResponsesModal(false)}
                className="px-3 py-1.5 rounded-xl bg-surface-deep hover:bg-surface-hover text-ink-body font-mono text-xs cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {loadingResponses ? (
                <div className="text-center py-8 text-xs font-mono text-ink-muted">Loading Google Form responses...</div>
              ) : formResponses.length === 0 ? (
                <div className="text-center py-8 text-xs font-mono text-ink-muted">
                  No responses recorded on this Google Form yet.
                </div>
              ) : (
                formResponses.map((resp) => (
                  <div key={resp.responseId} className="p-4 rounded-2xl bg-surface-inset border border-edge space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
                      <span>{resp.respondentEmail || 'Form Respondent'}</span>
                      <span>{resp.createTime ? new Date(resp.createTime).toLocaleString() : ''}</span>
                    </div>
                    <div className="space-y-1 text-xs">
                      {resp.answers.map((a, idx) => (
                        <div key={idx} className="font-sans text-ink-body">
                          <span className="font-mono text-ink-muted">{a.question}: </span>
                          <span className="text-ink">{a.value}</span>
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
    </div>
  );
};
