import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Wrench,
  ShieldCheck,
  Zap,
  Phone,
  Mail,
  MapPin,
  Globe,
  CheckCircle2,
  ChevronRight,
  HardDrive,
  Activity,
  Award,
  Sparkles,
  Layers,
  Send,
  Check,
  Laptop,
  Server,
  Droplet,
  ExternalLink,
  Calculator,
  ListTodo,
  FileSpreadsheet,
  LogOut,
  CheckSquare,
  HelpCircle,
  ChevronDown,
  Calendar,
  Clock,
  Link2,
  Eye,
  Users,
  Bell,
  Mic,
  Settings2,
} from 'lucide-react';
import { JekyllTheme } from '../types';
import { profileData } from '../data/profileData';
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
import { User } from 'firebase/auth';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { useToast } from '../context/ToastContext';
import { GoogleFormModal, GoogleFormModalSubmission } from './GoogleFormModal';
import { WorkspaceConfirmModal, GoogleSignInButton } from './WorkspaceConfirmModal';
import { MeetChatReachCard } from './MeetChatReachCard';
import { OwnerInboxModal } from './OwnerInboxModal';
import {
  fetchFormConfig,
  fetchUserConsultationsPage,
  fetchUserVoiceSessionsPage,
  isSiteOwnerEmail,
  ConsultationRequest,
  FormConfigRecord,
  VoiceSessionRecord,
} from '../services/consultationStore';

interface PureComputersPageProps {
  currentTheme: JekyllTheme;
  onOpenTerminal: () => void;
}

type FaqCategory = 'all' | 'builds' | 'pricing' | 'consulting';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  categoryLabel: string;
  question: string;
  answer: string;
}

const PURE_COMPUTERS_FAQS: FaqItem[] = [
  {
    id: 'build-included',
    category: 'builds',
    categoryLabel: 'Custom Builds',
    question: 'What is included in every custom Pure Computers build?',
    answer:
      'Every system includes silicon/component compatibility validation, custom cable management, BIOS & memory XMP/EXPO tuning, optimized fan and pump curves, OS & driver configuration, and a 48-hour continuous thermal and stability burn-in test before handoff—backed by our Pure Computers workmanship warranty.',
  },
  {
    id: 'build-turnaround',
    category: 'builds',
    categoryLabel: 'Custom Builds',
    question: 'How long does a custom workstation or liquid-cooled build take?',
    answer:
      'Standard air-cooled and 360mm AIO builds typically ship or complete within 5–10 business days after components arrive. Bespoke hardline copper/acrylic loops and multi-GPU AI compute nodes take 2–3 weeks to allow for precision tube bending, thermal pad calibration, 24-hour pressure leak testing, and sustained full-load validation.',
  },
  {
    id: 'build-byo-parts',
    category: 'builds',
    categoryLabel: 'Custom Builds',
    question: 'Can I supply my own parts, or do you source everything?',
    answer:
      'Both options are supported. Pure Computers can source vetted retail/enterprise components at transparent market pricing, or you can bring/ship components you already own for professional mechanical assembly, custom loop integration, BIOS tuning, and diagnostics.',
  },
  {
    id: 'pricing-structure',
    category: 'pricing',
    categoryLabel: 'Pricing & Quotes',
    question: 'How is pricing structured for custom compute builds vs. repairs?',
    answer:
      'Custom compute builds pair transparent component cost with a flat engineering and assembly fee scaled by build complexity (air/AIO vs. custom hardline or multi-GPU clusters). Diagnostics and hardware repairs use upfront flat-rate evaluation fees that are credited directly toward approved repair work.',
  },
  {
    id: 'pricing-estimates',
    category: 'pricing',
    categoryLabel: 'Pricing & Quotes',
    question: 'Are the Configurator numbers above final, and are there hidden fees?',
    answer:
      'The Build Configurator provides realistic budget ranges based on workload, cooling architecture, and hardware tier. Once you request a quote, you receive an itemized parts list and fixed labor estimate locked in before any order is placed—with zero surprise add-ons.',
  },
  {
    id: 'pricing-milestones',
    category: 'pricing',
    categoryLabel: 'Pricing & Quotes',
    question: 'How does billing work for high-density multi-GPU or enterprise orders?',
    answer:
      'For larger compute nodes and commercial deployments, hardware procurement is covered via an initial parts deposit, while the engineering, assembly, and validation balance is billed upon completion of 48-hour stress testing and benchmark sign-off.',
  },
  {
    id: 'consulting-scope',
    category: 'consulting',
    categoryLabel: 'Infrastructure Consulting',
    question: 'What does Pure Computers infrastructure & IT consulting cover?',
    answer:
      'We design and maintain resilient small-business and enterprise environments: firewall and VLAN network segmentation, secure VPN remote access, automated 3-2-1 backup strategies, fiber optic splicing/termination, workstation fleet standardization, and Microsoft Power Automate workflow automation.',
  },
  {
    id: 'consulting-local-ai',
    category: 'consulting',
    categoryLabel: 'Infrastructure Consulting',
    question: 'Can you deploy private on-prem AI / LLM compute nodes for sensitive data?',
    answer:
      'Yes. We architect VLAN-isolated or air-gapped multi-GPU workstations and rack servers tuned for local LLM inference and computer vision pipelines—keeping proprietary engineering, financial, legal, or medical data completely off third-party cloud APIs.',
  },
  {
    id: 'consulting-remote',
    category: 'consulting',
    categoryLabel: 'Infrastructure Consulting',
    question: 'Do you offer remote consulting outside Rochester & Pittsford, NY?',
    answer:
      'Yes. On-site hardware installations, fiber work, and in-person drop-offs cover Greater Rochester, NY (plus insured shipping nationwide for custom builds), while IT architecture consulting, software/AI pipelines, and remote troubleshooting are available anywhere.',
  },
];

export const PureComputersPage: React.FC<PureComputersPageProps> = ({ currentTheme }) => {
  // Configurator state for custom PC estimate
  const [workload, setWorkload] = useState<'gaming' | 'ai' | 'cad' | 'office'>('gaming');
  const [cooling, setCooling] = useState<'air' | 'aio' | 'custom_loop'>('aio');
  const [tier, setTier] = useState<'mid' | 'high' | 'ultra'>('high');
  const [formSent, setFormSent] = useState(false);
  const [serviceCategory, setServiceCategory] = useState<'build' | 'repair' | 'it' | 'data'>('build');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [preferredDateTime, setPreferredDateTime] = useState('');
  const [contactMsg, setContactMsg] = useState('');

  // FAQ state
  const [faqCategory, setFaqCategory] = useState<FaqCategory>('all');
  const [openFaqIds, setOpenFaqIds] = useState<string[]>(['build-included']);

  const filteredFaqs =
    faqCategory === 'all'
      ? PURE_COMPUTERS_FAQS
      : PURE_COMPUTERS_FAQS.filter((item) => item.category === faqCategory);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openFaqIds.includes(item.id));

  const handleToggleAllFaqs = () => {
    if (allVisibleExpanded) {
      const visibleSet = new Set(filteredFaqs.map((item) => item.id));
      setOpenFaqIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...openFaqIds, ...filteredFaqs.map((item) => item.id)]);
      setOpenFaqIds(Array.from(merged));
    }
  };

  // Toast notifications
  const { showSuccess, showWarning, showError, showGoogleFormReceived } = useToast();

  // Google Workspace state
  const [user, setUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [showTasksModal, setShowTasksModal] = useState(false);
  const [showGoogleFormModal, setShowGoogleFormModal] = useState(false);

  // Linked Google Form settings (optional advanced tools for owner)
  const defaultReadyFormUrl = getDefaultReadyFormUrl('pure_computers');
  const [formConfig, setFormConfig] = useState<FormConfigRecord | null>(null);
  const [showAdvancedFormSettings, setShowAdvancedFormSettings] = useState(false);
  const [creatingForm, setCreatingForm] = useState(false);
  const [showLinkFormBox, setShowLinkFormBox] = useState(false);
  const [pasteFormInput, setPasteFormInput] = useState('');
  const [linkingForm, setLinkingForm] = useState(false);
  const [showResponsesModal, setShowResponsesModal] = useState(false);
  const [formResponses, setFormResponses] = useState<GoogleFormResponseSummary[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [showOwnerInbox, setShowOwnerInbox] = useState(false);

  // Explicit Workspace Confirmation & Execution State
  const [pendingIntake, setPendingIntake] = useState<{
    name: string;
    email: string;
    phone: string;
    remoteOnly: boolean;
    category: 'build' | 'repair' | 'it' | 'data';
    details: string;
    preferredDateTime?: string;
    fromModal?: boolean;
  } | null>(null);
  const [isExecutingWorkspace, setIsExecutingWorkspace] = useState(false);
  const [lastExecutionReport, setLastExecutionReport] = useState<WorkspaceExecutionReport | null>(null);

  // Cursor-paginated tickets & AI voice logs for signed-in users
  const [userConsultations, setUserConsultations] = useState<ConsultationRequest[]>([]);
  const [consultationsCursor, setConsultationsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [consultationsHasMore, setConsultationsHasMore] = useState(false);
  const [loadingConsultations, setLoadingConsultations] = useState(false);
  const [userVoiceSessions, setUserVoiceSessions] = useState<VoiceSessionRecord[]>([]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAuthToken(token);
        fetchTasks(token);
        fetchConsultations(currentUser.uid, false);
        fetchUserVoiceSessionsPage(currentUser.uid, 5)
          .then((res) => setUserVoiceSessions(res.items))
          .catch(() => {});
        fetchFormConfig(currentUser.uid, 'pure_computers')
          .then((cfg) => setFormConfig(cfg))
          .catch(() => {});
      },
      () => {
        setUser(null);
        setAuthToken(null);
        setTasks([]);
        setUserConsultations([]);
        setConsultationsCursor(null);
        setConsultationsHasMore(false);
        setUserVoiceSessions([]);
        setFormConfig(null);
      }
    );
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchConsultations = async (userId: string, append = false) => {
    setLoadingConsultations(true);
    try {
      const page = await fetchUserConsultationsPage(
        userId,
        10,
        append ? consultationsCursor : null
      );
      setUserConsultations((prev) => (append ? [...prev, ...page.items] : page.items));
      setConsultationsCursor(page.lastDoc);
      setConsultationsHasMore(page.hasMore);
    } catch (err) {
      console.error('Error fetching consultations:', err);
    } finally {
      setLoadingConsultations(false);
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
        fetchConsultations(res.user.uid);
        fetchFormConfig(res.user.uid, 'pure_computers')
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
      console.error('Google Sign-In failed:', err);
      showError('Google Sign-In Failed', err?.message || 'Unable to authenticate with Google. Please check popup blockers.');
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

  const fetchTasks = async (token: string) => {
    setLoadingTasks(true);
    try {
      const fetched = await listGoogleTasks(token);
      setTasks(fetched);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    if (!authToken) return;
    const success = await completeGoogleTask(authToken, taskId);
    if (success) {
      setTasks(tasks.map((t) => (t.id === taskId ? { ...t, status: 'completed' } : t)));
      showSuccess('Task Completed', 'Google Task marked as resolved.');
    }
  };

  const handleCreateGoogleForm = async () => {
    if (!authToken || !user) {
      showWarning('Google Sign-In Required', 'Please sign in with Google first to create or link a Google Form.');
      return;
    }
    setCreatingForm(true);
    try {
      const saved = await loadOrLinkFormConfig({
        user,
        accessToken: authToken,
        scope: 'pure_computers',
        autoCreate: true,
        existingCreatedAt: formConfig?.createdAt,
      });
      if (saved) {
        setFormConfig(saved);
        showSuccess(
          'Google Form Created & Linked!',
          'Pure Computers Service Request Form created in Google Drive and connected for automatic responses.'
        );
      }
    } catch (err: any) {
      console.error('Error creating Google Form:', err);
      showError('Google Form Error', err?.message || 'Unable to create Google Form.');
    } finally {
      setCreatingForm(false);
    }
  };

  const handleLinkExistingForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !user) {
      showWarning('Google Sign-In Required', 'Please sign in with Google first.');
      return;
    }
    if (!pasteFormInput.trim()) return;
    setLinkingForm(true);
    try {
      const saved = await loadOrLinkFormConfig({
        user,
        accessToken: authToken,
        scope: 'pure_computers',
        urlOrId: pasteFormInput.trim(),
        existingCreatedAt: formConfig?.createdAt,
      });
      if (saved) {
        setFormConfig(saved);
        setPasteFormInput('');
        setShowLinkFormBox(false);
        showSuccess('Existing Google Form Linked', `Connected "${saved.title}" to Pure Computers.`);
      }
    } catch (err: any) {
      showError('Link Form Failed', err?.message || 'Could not parse Google Form link or ID.');
    } finally {
      setLinkingForm(false);
    }
  };

  const handleOpenResponses = async () => {
    if (!authToken || !formConfig?.formId) {
      showWarning('No Linked Form', 'Create or link a Google Form first to view live responses.');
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

  // Estimate price calculation logic
  const calculateEstimate = () => {
    let base = 1200;
    if (workload === 'ai') base = 3200;
    if (workload === 'cad') base = 2400;
    if (workload === 'office') base = 750;

    if (tier === 'mid') base *= 0.85;
    if (tier === 'ultra') base *= 1.6;

    if (cooling === 'aio') base += 150;
    if (cooling === 'custom_loop') base += 650;

    return Math.round(base);
  };

  const CATEGORY_LABELS: Record<string, string> = {
    build: 'Custom PC Build',
    repair: 'Hardware Diagnostics & Repair',
    it: 'Managed IT Support',
    data: 'Data Recovery',
  };

  const handleSubmitQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      showWarning('Required Fields Missing', 'Please fill in your name, email, and phone number.');
      return;
    }
    setPendingIntake({
      name: contactName.trim(),
      email: contactEmail.trim(),
      phone: contactPhone.trim(),
      remoteOnly,
      category: serviceCategory,
      details: contactMsg.trim() || 'Custom quote inquiry',
      preferredDateTime: preferredDateTime.trim() || undefined,
      fromModal: false,
    });
  };

  const handleGoogleFormModalSubmit = (formData: GoogleFormModalSubmission) => {
    const validCat = (['build', 'repair', 'it', 'data'].includes(formData.category)
      ? formData.category
      : 'repair') as 'build' | 'repair' | 'it' | 'data';
    setPendingIntake({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      remoteOnly: formData.remoteOnly,
      category: validCat,
      details: formData.details,
      preferredDateTime: formData.preferredDateTime,
      fromModal: true,
    });
  };

  const handleConfirmWorkspaceSubmit = async () => {
    if (!pendingIntake) return;
    setIsExecutingWorkspace(true);
    try {
      const catLabel = CATEGORY_LABELS[pendingIntake.category] || pendingIntake.category.toUpperCase();
      const report = await executeWorkspaceIntake({
        user,
        accessToken: authToken,
        formConfig,
        intake: {
          scope: 'pure_computers',
          name: pendingIntake.name,
          email: pendingIntake.email,
          phone: pendingIntake.phone,
          category: pendingIntake.category,
          categoryLabel: catLabel,
          remoteOnly: pendingIntake.remoteOnly,
          details: pendingIntake.details,
          preferredDateTime: pendingIntake.preferredDateTime,
          sendDirectEmailToNate: true,
        },
      });

      setLastExecutionReport(report);

      if (user) {
        fetchConsultations(user.uid, false);
      }

      if (report.taskItem) {
        setTasks((prev) => [report.taskItem!, ...prev]);
      }

      showGoogleFormReceived({
        name: pendingIntake.name,
        email: pendingIntake.email,
        phone: pendingIntake.phone,
        remoteOnly: pendingIntake.remoteOnly,
        category: pendingIntake.category,
        details: pendingIntake.details,
        taskCreated: report.googleTaskCreated,
        onViewTasks: () => setShowTasksModal(true),
      });

      if (report.warnings.length > 0) {
        showWarning('Submission Completed with Notices', report.warnings.join(' | '));
      }

      if (!pendingIntake.fromModal) {
        setFormSent(true);
        setTimeout(() => {
          setFormSent(false);
          setContactName('');
          setContactEmail('');
          setContactPhone('');
          setRemoteOnly(false);
          setPreferredDateTime('');
          setContactMsg('');
        }, 4000);
      }

      setPendingIntake(null);
    } catch (err: any) {
      showError('Submission Failed', err?.message || 'Unable to submit service request.');
    } finally {
      setIsExecutingWorkspace(false);
    }
  };

  // Quick helper to demo/test Google Form receipt toast
  const handleDemoToast = () => {
    showGoogleFormReceived({
      name: 'Dr. Michael Vance',
      email: 'm.vance@engineering-lab.com',
      phone: '(585) 234-8890',
      remoteOnly: true,
      category: 'it',
      details: 'Dual RTX 4090 workstation crash logs under heavy thermal simulation loads. Remote diagnostic session requested.',
      taskCreated: !!authToken,
      onViewTasks: () => setShowTasksModal(true),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">
      {/* Ready-Made Intake & Optional Google Workspace Strip */}
      <div className={`p-6 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-4`}>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold text-sky-400 flex items-center gap-2">
              <ListTodo className="w-3.5 h-3.5" />
              <span>Ready-Made Service Form &bull; Sign-In Strictly Optional</span>
            </div>
            <h3 className="text-lg font-mono font-bold text-slate-100">
              {user
                ? `Workspace Connected: ${user.displayName || user.email}`
                : 'Submit Anytime Without Signing In (or Sign In for Extra Sync)'}
            </h3>
            <p className="text-xs font-sans text-slate-400">
              Fill out the service form below directly with no login needed. Signing in with Google adds instant Gmail alerts, Calendar invites, Contacts labeling, and personal Google Tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowGoogleFormModal(true)}
              className="px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Quick Service Form</span>
            </button>

            {!user ? (
              <GoogleSignInButton
                onClick={handleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Connecting...' : 'Sign in (Optional)'}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {isSiteOwnerEmail(user.email) && (
                  <button
                    type="button"
                    onClick={() => setShowOwnerInbox(true)}
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    <span>Owner Alerts &amp; Voice Logs</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowTasksModal(true)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                >
                  <ListTodo className="w-4 h-4" />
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
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Optional Google Form Linking Controls */}
        {user && showAdvancedFormSettings && (
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-300">
                Optional: Link an existing Google Form URL or create one in your Drive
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
                    <span>View Responses</span>
                  </button>
                )}
              </div>
            </div>

            {showLinkFormBox && (
              <form onSubmit={handleLinkExistingForm} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <input
                  type="text"
                  value={pasteFormInput}
                  onChange={(e) => setPasteFormInput(e.target.value)}
                  placeholder="Paste existing Google Form URL (https://docs.google.com/forms/d/...) or Form ID"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 focus:border-purple-500 outline-none"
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
      </div>

      {(formConfig?.responderUri || defaultReadyFormUrl) && (
        <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
          <span>
            Connected Google Form: <strong>{formConfig?.title || 'Pure Computers Ready Service Form'}</strong>
          </span>
          <a
            href={formConfig?.responderUri || defaultReadyFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold hover:text-sky-200 flex items-center gap-1"
          >
            <span>Open Google Form</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {lastExecutionReport && (
        <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs font-mono space-y-2">
          <div className="flex items-center gap-2 text-emerald-300 font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {lastExecutionReport.isGuestSubmission
                ? 'Request Saved to Firebase & Nate Notified (No Sign-In Needed)'
                : `Workspace Sync Summary (Alert sent to ${lastExecutionReport.signedInAlertEmail})`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className={`px-2.5 py-1 rounded-lg border ${lastExecutionReport.firestoreDocId ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
              Firebase Record: {lastExecutionReport.firestoreDocId ? 'Saved' : 'Logged'}
            </span>
            <span className={`px-2.5 py-1 rounded-lg border ${lastExecutionReport.webhookDispatched || lastExecutionReport.gmailAlertSent ? 'bg-sky-500/20 border-sky-500/40 text-sky-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
              Owner Alert / Webhook: {lastExecutionReport.gmailAlertSent ? 'Gmail + Webhook Sent' : lastExecutionReport.webhookDispatched ? 'Webhook Alert Sent' : 'Logged for Owner'}
            </span>
            <span className={`px-2.5 py-1 rounded-lg border ${lastExecutionReport.googleTaskCreated ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
              Follow-Up Task: {lastExecutionReport.googleTaskCreated ? 'Added to Google Tasks' : 'Queued for Owner Task Sync'}
            </span>
            {!lastExecutionReport.isGuestSubmission && (
              <span className={`px-2.5 py-1 rounded-lg border ${lastExecutionReport.contactLabeled ? 'bg-amber-500/20 border-amber-500/40 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                Contacts (&ldquo;Customers from form&rdquo;): {lastExecutionReport.contactLabeled ? 'Saved' : 'Skipped'}
              </span>
            )}
            {lastExecutionReport.calendarEvent && (
              <a
                href={lastExecutionReport.calendarEvent.htmlLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg border bg-sky-600/20 border-sky-400/40 text-sky-200 hover:text-white inline-flex items-center gap-1"
              >
                <Calendar className="w-3 h-3" />
                <span>30-Min Calendar Event Created</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Pure Computers User Portal & Consultation Dashboard */}
      {user && (
        <div className={`p-6 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-6`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Laptop className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Pure Computers Client Portal &amp; Dashboard
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  Welcome back, {user.displayName || user.email} &bull; Manage your service requests and scheduled callbacks.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchConsultations(user.uid, false)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono cursor-pointer"
              >
                Refresh Tickets
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold">
              Your Submitted Consultation &amp; Service Tickets ({userConsultations.length})
            </h4>

            {loadingConsultations && userConsultations.length === 0 ? (
              <div className="p-6 text-center text-xs font-mono text-slate-400">Loading your consultation tickets...</div>
            ) : userConsultations.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
                <p className="text-xs font-mono text-slate-400">You have no active consultation tickets submitted under this account yet.</p>
                <p className="text-[11px] text-slate-500">Submit a quote or service request below to track it here in your dashboard.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userConsultations.map((ticket) => (
                    <div key={ticket.id} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase text-emerald-400 font-bold">
                          {ticket.serviceCategory}
                        </span>
                        <span className="text-[11px] font-mono text-sky-300 font-semibold">
                          {ticket.status}
                        </span>
                      </div>
                      <p className="text-xs font-sans text-slate-200 line-clamp-2">{ticket.details}</p>
                      {ticket.preferredDateTime && (
                        <div className="text-[11px] font-mono text-sky-300 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          <span>Callback / Work: {ticket.preferredDateTime}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
                        <span>Phone: {ticket.phone}</span>
                        <span>{ticket.remoteOnly ? 'Remote Only' : 'On-Site / In-Shop'}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {consultationsHasMore && (
                  <button
                    type="button"
                    disabled={loadingConsultations}
                    onClick={() => fetchConsultations(user.uid, true)}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 cursor-pointer"
                  >
                    {loadingConsultations ? 'Loading more tickets...' : 'Load More Tickets'}
                  </button>
                )}
              </>
            )}

            {userVoiceSessions.length > 0 && (
              <div className="pt-4 border-t border-slate-800/80 space-y-2">
                <h4 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Your Saved AI Voice Sessions ({userVoiceSessions.length})</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {userVoiceSessions.map((sess) => (
                    <div key={sess.id} className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span className="text-purple-300 font-bold">
                          {sess.turnCount} turns &bull; <span className="tabular-nums">{sess.durationSeconds}s</span>
                        </span>
                        <span>{sess.status}</span>
                      </div>
                      <p className="text-xs font-sans text-slate-200 line-clamp-2">{sess.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hero Banner Section */}
      <div className={`p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl relative overflow-hidden`}>
        {/* Decorative background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Official Business Showcase &bull; www.PureComp.Net</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-mono font-bold text-slate-100 tracking-tight">
                Pure Computers
              </h1>
              <p className="text-base text-emerald-400 font-mono font-medium">
                Custom High-Performance PC Builds, Liquid Cooling, Hardware Diagnostics &amp; Managed IT
              </p>
            </div>

            <a
              href="https://www.PureComp.Net"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold shadow-lg transition-all"
            >
              <span>Visit www.PureComp.Net</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <p className="text-sm font-sans text-slate-300 leading-relaxed max-w-4xl">
            At <strong className="text-emerald-400 font-mono">Pure Computers</strong>, we combine mechanical engineering precision with deep IT architecture. Whether you need a bespoke liquid-cooled workstation for heavy FEA/CAD rendering, multi-GPU AI compute clusters, high-frame-rate gaming setups, or enterprise IT network support in Rochester and Pittsford, NY — we deliver unmatched performance with zero downtime.
          </p>

          {/* Quick Contact Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Direct Phone</div>
                <a href={`tel:${profileData.phone}`} className="text-xs font-mono font-bold text-slate-200 hover:text-emerald-400">
                  {profileData.phone}
                </a>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Email Support</div>
                <a href={`mailto:${profileData.emails[1]}`} className="text-xs font-mono font-bold text-slate-200 hover:text-sky-400">
                  {profileData.emails[1]}
                </a>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Location</div>
                <span className="text-xs font-mono font-bold text-slate-200">
                  {profileData.location}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 uppercase">Web Domain</div>
                <a href="https://www.PureComp.Net" target="_blank" rel="noopener noreferrer" className="text-xs font-mono font-bold text-slate-200 hover:text-violet-400">
                  PureComp.Net
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Core Business Services Matrix */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-mono font-bold text-slate-100">
              Our Core Services &amp; Solutions
            </h2>
            <p className="text-xs font-mono text-slate-400">
              Precision engineering applied to computer hardware, liquid loops, &amp; business IT
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Service 1 */}
          <div className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 shadow-xl hover:border-emerald-500/50 transition-colors`}>
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Bespoke Custom PC Builds
                </h3>
                <p className="text-xs font-mono text-emerald-400">
                  Tailored for Gaming, AI/ML, CAD, &amp; Content Creation
                </p>
              </div>
            </div>
            <p className="text-xs font-sans text-slate-300 leading-relaxed">
              Every workstation is engineered from the silicon up. We handle component binning, custom hardline &amp; softline liquid cooling loops, thermal pad calibration, cable management art, and extensive 48-hour stress testing.
            </p>
            <ul className="space-y-2 text-xs font-mono text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Multi-GPU AI Deep Learning Rigs</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bespoke Copper &amp; Acrylic Hardline Loops</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Overclocked Gaming Battlestations</span>
              </li>
            </ul>
          </div>

          {/* Service 2 */}
          <div className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 shadow-xl hover:border-emerald-500/50 transition-colors`}>
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Hardware Diagnostics &amp; Repair
                </h3>
                <p className="text-xs font-mono text-sky-400">
                  Component-level Troubleshooting &amp; Upgrades
                </p>
              </div>
            </div>
            <p className="text-xs font-sans text-slate-300 leading-relaxed">
              Advanced oscilloscope and thermal imaging diagnostics to pinpoint motherboard faults, GPU instabilities, power delivery degradation, and storage array failures with absolute accuracy.
            </p>
            <ul className="space-y-2 text-xs font-mono text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                <span>PSU &amp; Motherboard Failure Analysis</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                <span>BIOS Flashing &amp; Stability Tuning</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                <span>Thermal Repasting &amp; Fan Replacement</span>
              </li>
            </ul>
          </div>

          {/* Service 3 */}
          <div className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 shadow-xl hover:border-emerald-500/50 transition-colors`}>
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Managed IT &amp; Network Support
                </h3>
                <p className="text-xs font-mono text-violet-400">
                  Enterprise Security &amp; Infrastructure
                </p>
              </div>
            </div>
            <p className="text-xs font-sans text-slate-300 leading-relaxed">
              Robust IT management for small businesses and professional offices. Secure firewalls, VLAN segmentation, automated cloud/local backups, and rapid on-site or remote assistance.
            </p>
            <ul className="space-y-2 text-xs font-mono text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />
                <span>Secure VPN &amp; Firewall Deployment</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />
                <span>Automated 3-2-1 Backup Solutions</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-violet-400" />
                <span>Remote &amp; On-Site Helpdesk Support</span>
              </li>
            </ul>
          </div>

          {/* Service 4 */}
          <div className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 shadow-xl hover:border-emerald-500/50 transition-colors`}>
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Data Recovery &amp; Storage Arrays
                </h3>
                <p className="text-xs font-mono text-amber-400">
                  RAID Reconstruction &amp; NVMe Retrieval
                </p>
              </div>
            </div>
            <p className="text-xs font-sans text-slate-300 leading-relaxed">
              Specialized data recovery from failed mechanical hard drives, corrupted RAID arrays, damaged SSD controllers, and accidental deletion with strict confidentiality.
            </p>
            <ul className="space-y-2 text-xs font-mono text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>RAID 0/1/5/10 Array Reconstruction</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>NVMe / SATA SSD Chip-Level Extraction</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Secure Data Migration &amp; Encryption</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Custom PC Build Configurator & Estimate Calculator */}
      <div className={`p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-mono font-bold text-slate-100">
              Custom PC Build Configurator &amp; Price Estimator
            </h2>
            <p className="text-xs font-mono text-slate-400">
              Configure your desired workload and hardware tier for an instant estimate
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config Controls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Workload */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-slate-400 font-bold">
                1. Select Primary Workload Profile
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setWorkload('gaming')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    workload === 'gaming'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">Gaming / Esport</div>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkload('ai')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    workload === 'ai'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">AI / LLM Compute</div>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkload('cad')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    workload === 'cad'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">CAD / FEA Render</div>
                </button>

                <button
                  type="button"
                  onClick={() => setWorkload('office')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    workload === 'office'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">Office Workstation</div>
                </button>
              </div>
            </div>

            {/* Cooling */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-slate-400 font-bold">
                2. Select Thermal / Cooling Solution
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setCooling('air')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    cooling === 'air'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">High-End Air Cooler</div>
                </button>

                <button
                  type="button"
                  onClick={() => setCooling('aio')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    cooling === 'aio'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">AIO Liquid Cooler (360mm)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setCooling('custom_loop')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    cooling === 'custom_loop'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">Custom Hardline Loop</div>
                </button>
              </div>
            </div>

            {/* Performance Tier */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-slate-400 font-bold">
                3. Select Hardware Tier
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setTier('mid')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    tier === 'mid'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">Standard</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTier('high')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    tier === 'high'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">High Performance</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTier('ultra')}
                  className={`p-3 rounded-xl border text-center font-mono transition-all ${
                    tier === 'ultra'
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">Extreme / Workstation</div>
                </button>
              </div>
            </div>
          </div>

          {/* Estimate Display Box */}
          <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="text-xs font-mono uppercase text-emerald-400 font-bold tracking-wider">
                Estimated Build Budget
              </div>
              <div className="text-4xl font-mono font-bold text-slate-100">
                ~${calculateEstimate().toLocaleString()} USD
              </div>
              <p className="text-xs font-sans text-slate-400 leading-relaxed">
                Includes parts selection, mechanical assembly, stress testing, thermal calibration, Windows OS setup, and Pure Computers warranty.
              </p>

              <div className="border-t border-slate-800/80 pt-3 space-y-1.5 text-xs font-mono text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Workload Profile:</span>
                  <span className="text-slate-100 font-bold uppercase">{workload}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Thermal Solution:</span>
                  <span className="text-slate-100 font-bold uppercase">{cooling.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assembly &amp; Testing:</span>
                  <span className="text-emerald-400 font-bold">Included</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setServiceCategory('build');
                setContactMsg(
                  `Custom PC Build Quote Request — Workload: ${workload.toUpperCase()}, Cooling: ${cooling.replace('_', ' ').toUpperCase()}, Tier: ${tier.toUpperCase()} (Estimated Budget: ~$${calculateEstimate().toLocaleString()} USD).`
                );
                document.getElementById('pure-service-request-form')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold text-center transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Request Formal Build Quote</span>
            </button>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions Section */}
      <section
        id="pure-computers-faq"
        className={`p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6 shadow-xl`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-mono font-bold text-slate-100">
                Frequently Asked Questions
              </h2>
              <p className="text-xs font-mono text-slate-400">
                Answers on custom compute builds, pricing transparency, and IT infrastructure consulting
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleAllFaqs}
            className="self-start md:self-auto px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-xs font-mono font-bold text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
          >
            {allVisibleExpanded ? 'Collapse All' : 'Expand All'}
          </button>
        </div>

        {/* FAQ Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Topics' },
              { id: 'builds', label: 'Custom Builds' },
              { id: 'pricing', label: 'Pricing & Quotes' },
              { id: 'consulting', label: 'Infrastructure Consulting' },
            ] as { id: FaqCategory; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFaqCategory(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                faqCategory === tab.id
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filteredFaqs.map((faq) => {
            const isOpen = openFaqIds.includes(faq.id);
            const badgeStyle =
              faq.category === 'builds'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : faq.category === 'pricing'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-sky-500/10 text-sky-400 border-sky-500/20';

            return (
              <div
                key={faq.id}
                className={`rounded-2xl border transition-colors ${
                  isOpen
                    ? 'bg-slate-950/90 border-emerald-500/40'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(faq.id)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${faq.id}`}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <span
                      className={`inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${badgeStyle}`}
                    >
                      {faq.categoryLabel}
                    </span>
                    <h3 className="text-sm sm:text-base font-mono font-bold text-slate-100">
                      {faq.question}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-emerald-400' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={`faq-panel-${faq.id}`}
                    className="px-4 sm:px-5 pb-5 pt-0 border-t border-slate-800/70"
                  >
                    <p className="pt-3.5 text-xs sm:text-sm font-sans text-slate-300 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Direct Prompt */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-slate-400 border-t border-slate-800/80">
          <span>
            Have a specific workload, budget target, or network topology question?
          </span>
          <a
            href={`tel:${profileData.phone}`}
            className="text-emerald-400 hover:text-emerald-300 font-bold inline-flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call or text {profileData.phone} or submit below</span>
          </a>
        </div>
      </section>

      {/* Direct Service Request / Consultation Form with Phone, Remote Option & 30-Min Calendar Callback */}
      <div
        id="pure-service-request-form"
        className={`p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-mono font-bold text-slate-100">
                Submit Service Request or Consultation
              </h2>
              <p className="text-xs font-mono text-slate-400">
                Saves to Google Forms, emails your signed-in Gmail alert, creates a &ldquo;Reply&rdquo; Google Task, labels contact under &ldquo;Customers from form&rdquo;, &amp; schedules optional 30-min Calendar event.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGoogleFormModal(true)}
              className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Google Form Modal</span>
            </button>
            <button
              type="button"
              onClick={handleDemoToast}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Test triggering the Google Form confirmation toast"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Test Toast</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitQuote} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Your Full Name *</label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Alex Mercer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Your Email Address *</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="e.g. alex@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-slate-300">Phone Number *</label>
              <input
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="e.g. (585) 555-0199"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-300">Service Needed</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setServiceCategory('build')}
                className={`py-2 px-3 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  serviceCategory === 'build'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Custom PC Build
              </button>
              <button
                type="button"
                onClick={() => setServiceCategory('repair')}
                className={`py-2 px-3 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  serviceCategory === 'repair'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Hardware Repair
              </button>
              <button
                type="button"
                onClick={() => setServiceCategory('it')}
                className={`py-2 px-3 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  serviceCategory === 'it'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Managed IT Support
              </button>
              <button
                type="button"
                onClick={() => setServiceCategory('data')}
                className={`py-2 px-3 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  serviceCategory === 'data'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Data Recovery
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Remote Tech Support Only Checkbox */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <label className="text-xs font-mono font-bold text-slate-200 cursor-pointer">
                  Remote Tech Support Only?
                </label>
                <p className="text-[11px] font-sans text-slate-400">
                  Check if you prefer virtual remote diagnostics rather than an on-site or drop-off visit.
                </p>
              </div>
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 cursor-pointer shrink-0"
              />
            </div>

            {/* Optional 30-Minute Callback / Work Date Picker */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-bold text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" />
                  <span>Preferred Callback / Work Date (Optional)</span>
                </label>
                {preferredDateTime && (
                  <button
                    type="button"
                    onClick={() => setPreferredDateTime('')}
                    className="text-[10px] font-mono text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                type="datetime-local"
                value={preferredDateTime}
                onChange={(e) => setPreferredDateTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 focus:border-sky-500 outline-none"
              />
              <p className="text-[10px] font-sans text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-400" />
                <span>Books a 30-min Google Calendar event &amp; includes time in Gmail alert.</span>
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-300">Project Details or System Issue</label>
            <textarea
              rows={3}
              value={contactMsg}
              onChange={(e) => setContactMsg(e.target.value)}
              placeholder="Describe your computer hardware requirements, preferred specs, or symptoms if requesting repair..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:border-emerald-500 outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {formSent ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>Synced to Forms, Gmail, Tasks &amp; Contacts!</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Service Inquiry &amp; Sync Workspace</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowGoogleFormModal(true)}
              className="w-full sm:w-auto px-4 py-3.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 font-mono text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-purple-300" />
              <span>Google Form Intake</span>
            </button>
          </div>
        </form>
      </div>

      {/* Google Tasks Manager Modal / Drawer */}
      {showTasksModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl p-6 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6 shadow-2xl`}>
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ListTodo className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-mono font-bold text-slate-100">
                    Google Tasks Follow-Up List
                  </h3>
                  <p className="text-xs font-mono text-slate-400">
                    Manage &ldquo;Reply to Customer&rdquo; tasks synchronized with your Google account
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
                  No tasks found in your default Google Tasks list. Submit a service request to create a reply task automatically!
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

      {/* Linked Google Form Responses Drawer */}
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
                    {formConfig?.title || 'Pure Computers Google Form'}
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

      {/* Google Meet or Google Chat Direct Reach */}
      <MeetChatReachCard
        currentTheme={currentTheme}
        user={user}
        authToken={authToken}
        contextLabel="Pure Computers"
      />

      {/* Google Form Service Request Intake Modal */}
      <GoogleFormModal
        isOpen={showGoogleFormModal}
        onClose={() => setShowGoogleFormModal(false)}
        onSubmit={handleGoogleFormModalSubmit}
        currentTheme={currentTheme}
        formResponderUri={formConfig?.responderUri || defaultReadyFormUrl}
      />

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
        isOpen={Boolean(pendingIntake)}
        onClose={() => !isExecutingWorkspace && setPendingIntake(null)}
        onConfirm={handleConfirmWorkspaceSubmit}
        onSignIn={handleLogin}
        isSignedIn={Boolean(user && authToken)}
        isSigningIn={isLoggingIn}
        isExecuting={isExecutingWorkspace}
        signedInEmail={user?.email}
        currentTheme={currentTheme}
        scopeLabel="Pure Computers"
        customerName={pendingIntake?.name || ''}
        customerEmail={pendingIntake?.email || ''}
        categoryLabel={CATEGORY_LABELS[pendingIntake?.category || 'repair'] || 'Service Request'}
        preferredDateTime={pendingIntake?.preferredDateTime}
        hasLinkedForm={Boolean(formConfig?.responderUri || defaultReadyFormUrl)}
        formTitle={formConfig?.title || 'Pure Computers Ready Service Form'}
      />
    </div>
  );
};
