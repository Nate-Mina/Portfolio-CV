import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Building2,
  Wrench,
  Sparkles,
  Video,
  Send,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  Clock,
  Mail,
  FileSpreadsheet,
  ArrowLeft,
  ArrowRight,
  Globe,
  MapPin,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { JekyllTheme } from '../types';
import { profileData } from '../data/profileData';
import { FormConfigRecord } from '../services/consultationStore';
import {
  executeWorkspaceIntake,
  getDefaultReadyFormUrl,
  WorkspaceExecutionReport,
} from '../services/googleWorkspace';
import { useToast } from '../context/ToastContext';
import { WorkspaceConfirmModal } from './WorkspaceConfirmModal';
import { MeetChatReachCard } from './MeetChatReachCard';
import { isSafeGoogleFormUrl } from '../utils/urlSafety';

export type ContactHubIntent =
  | 'tech_support'
  | 'employer'
  | 'contract'
  | 'portfolio_build'
  | 'live_reach';

interface GuidedContactHubProps {
  currentTheme: JekyllTheme;
  defaultIntent?: ContactHubIntent;
  externalIntent?: ContactHubIntent;
  user: User | null;
  authToken: string | null;
  isLoggingIn?: boolean;
  onSignIn: () => Promise<void> | void;
  formConfig: FormConfigRecord | null;
  onSubmitted?: (report: WorkspaceExecutionReport) => void;
  onOpenGoogleFormModal?: () => void;
  sectionId?: string;
  contextLabel?: string;
  prefillDetails?: string;
  prefillServiceCategory?: 'build' | 'repair' | 'it' | 'data';
  prefillNonce?: number;
}

const SERVICE_CATEGORIES: { id: 'build' | 'repair' | 'it' | 'data'; label: string }[] = [
  { id: 'build', label: 'Custom PC Build' },
  { id: 'repair', label: 'Hardware Repair' },
  { id: 'it', label: 'Managed IT Support' },
  { id: 'data', label: 'Data Recovery' },
];

const INTENT_OPTIONS: {
  id: ContactHubIntent;
  title: string;
  subtitle: string;
  scope: 'pure_computers' | 'hire_me';
  icon: React.ReactNode;
}[] = [
  {
    id: 'tech_support',
    title: 'Tech Support / Custom PC',
    subtitle: 'Custom builds, diagnostics, managed IT, or data recovery.',
    scope: 'pure_computers',
    icon: <Cpu className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />,
  },
  {
    id: 'employer',
    title: 'Employer / Full-Time Role',
    subtitle: 'Recruiting for an engineering, IT, or technical leadership role.',
    scope: 'hire_me',
    icon: <Building2 className="w-4 h-4 text-sky-700 dark:text-sky-400" />,
  },
  {
    id: 'contract',
    title: 'Contract / Consulting',
    subtitle: 'Systems architecture, marine networking, or automation projects.',
    scope: 'hire_me',
    icon: <Wrench className="w-4 h-4 text-amber-700 dark:text-amber-400" />,
  },
  {
    id: 'portfolio_build',
    title: 'Interactive CV ($20+)',
    subtitle: 'Custom link-in-bio & interactive portfolio built for your brand.',
    scope: 'hire_me',
    icon: <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />,
  },
  {
    id: 'live_reach',
    title: 'Live Meet or Chat',
    subtitle: 'Start a Google Meet room or message Nate via Google Chat.',
    scope: 'hire_me',
    icon: <Video className="w-4 h-4 text-sky-700 dark:text-sky-400" />,
  },
];

export const GuidedContactHub: React.FC<GuidedContactHubProps> = ({
  currentTheme,
  defaultIntent = 'contract',
  externalIntent,
  user,
  authToken,
  isLoggingIn = false,
  onSignIn,
  formConfig,
  onSubmitted,
  onOpenGoogleFormModal,
  sectionId = 'guided-contact-hub',
  contextLabel = 'Guided Contact Hub',
  prefillDetails,
  prefillServiceCategory,
  prefillNonce,
}) => {
  const { showSuccess, showWarning, showError } = useToast();

  const [selectedIntent, setSelectedIntent] = useState<ContactHubIntent>(defaultIntent);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Unified form state
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [organization, setOrganization] = useState('');
  const [serviceCategory, setServiceCategory] = useState<'build' | 'repair' | 'it' | 'data'>('build');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [budgetOrTimeline, setBudgetOrTimeline] = useState('');
  const [preferredDateTime, setPreferredDateTime] = useState('');
  const [details, setDetails] = useState('');

  // Confirm & Receipt state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [receipt, setReceipt] = useState<{
    mailtoUrl: string;
    plainText: string;
    report: WorkspaceExecutionReport;
  } | null>(null);

  useEffect(() => {
    if (externalIntent) {
      setSelectedIntent(externalIntent);
      setReceipt(null);
      setStep(2);
    }
  }, [externalIntent]);

  useEffect(() => {
    if (!prefillNonce) return;
    if (prefillServiceCategory) setServiceCategory(prefillServiceCategory);
    if (prefillDetails) setDetails(prefillDetails);
    setSelectedIntent('tech_support');
    setReceipt(null);
    setStep(2);
  }, [prefillNonce, prefillDetails, prefillServiceCategory]);

  useEffect(() => {
    if (user?.displayName && !name) setName(user.displayName);
    if (user?.email && !email) setEmail(user.email);
  }, [user, name, email]);

  const activeIntentMeta =
    INTENT_OPTIONS.find((opt) => opt.id === selectedIntent) || INTENT_OPTIONS[0];
  const isPureComputers = selectedIntent === 'tech_support';
  const scope: 'pure_computers' | 'hire_me' = isPureComputers ? 'pure_computers' : 'hire_me';
  const defaultReadyFormUrl = getDefaultReadyFormUrl(scope);
  const linkedFormUrl = formConfig?.responderUri || defaultReadyFormUrl;

  const categoryLabel = isPureComputers
    ? SERVICE_CATEGORIES.find((c) => c.id === serviceCategory)?.label || 'Pure Computers Request'
    : activeIntentMeta.title;

  const handleSelectIntent = (intent: ContactHubIntent) => {
    setSelectedIntent(intent);
    setReceipt(null);
    setStep(2);
  };

  const handleFormContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      showWarning('Required Fields Missing', 'Please enter your name and email address.');
      return;
    }
    if (isPureComputers && !phone.trim()) {
      showWarning('Phone Number Required', 'Please provide a callback phone number for tech support.');
      return;
    }
    if (!isPureComputers && !location.trim()) {
      showWarning('Location Required', 'Please share your city/state or type Remote.');
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const subject = `[${isPureComputers ? 'Pure Computers' : 'Hire / Contact'}] ${categoryLabel} — ${name.trim()}`;
      const plainText = [
        `Topic: ${categoryLabel}`,
        `Name: ${name.trim()}`,
        `Email: ${email.trim()}`,
        phone.trim() ? `Phone: ${phone.trim()}` : '',
        location.trim() ? `Location: ${location.trim()}` : '',
        organization.trim() ? `Organization: ${organization.trim()}` : '',
        isPureComputers ? `Remote Only: ${remoteOnly ? 'Yes' : 'No (On-Site / Drop-Off)'}` : '',
        budgetOrTimeline.trim() ? `Budget / Timeline: ${budgetOrTimeline.trim()}` : '',
        preferredDateTime ? `Preferred Callback (30-min): ${preferredDateTime}` : '',
        '',
        'Details:',
        details.trim() || '(No extra details provided)',
      ]
        .filter(Boolean)
        .join('\n');

      const mailtoUrl = `mailto:${profileData.emails[0]}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(plainText)}`;

      const report = await executeWorkspaceIntake({
        user,
        accessToken: authToken,
        formConfig,
        intake: {
          scope,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          location: location.trim() || undefined,
          organization: organization.trim() || undefined,
          category: isPureComputers ? serviceCategory : selectedIntent,
          categoryLabel,
          remoteOnly: isPureComputers ? remoteOnly : false,
          budgetOrTimeline: budgetOrTimeline.trim() || undefined,
          preferredDateTime: preferredDateTime || undefined,
          details: details.trim(),
        },
      });

      setShowConfirmModal(false);
      setReceipt({ mailtoUrl, plainText, report });
      setStep(3);
      onSubmitted?.(report);

      showSuccess(
        report.isGuestSubmission ? 'Request Saved & Alert Sent' : 'Synced to Google Workspace',
        report.isGuestSubmission
          ? 'Saved to Firebase, notified Nate via webhook, and queued a follow-up task.'
          : 'Saved and synced with your connected Google Workspace services.'
      );

      if (report.warnings.length > 0) {
        showWarning('Partial Sync Notice', report.warnings.join(' | '));
      }
    } catch (err: any) {
      showError('Submission Failed', err?.message || 'Unable to submit request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setDetails('');
    setPreferredDateTime('');
    setStep(1);
  };

  const handleCopyReceipt = () => {
    if (!receipt) return;
    navigator.clipboard?.writeText(receipt.plainText).catch(() => {});
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  return (
    <section
      id={sectionId}
      className={`p-5 sm:p-7 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}
    >
      {/* Hub Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-edge pb-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-accent-ink">
            Unified Guided Contact Hub &bull; Sign-In Optional
          </div>
          <h2 className="text-xl sm:text-2xl font-mono font-bold text-ink">
            Reach Nathaniel Mina
          </h2>
          <p className="text-xs font-sans text-ink-muted">
            One streamlined intake for Pure Computers support, hiring, $20+ custom portfolios, Google Meet, and Google Chat.
          </p>
        </div>

        {/* Clean Step Indicator */}
        <ol className="flex items-center gap-2 text-[11px] font-mono shrink-0">
          {[
            { num: 1, label: 'Goal' },
            { num: 2, label: selectedIntent === 'live_reach' ? 'Connect' : 'Details' },
            { num: 3, label: 'Done' },
          ].map((item) => {
            const active = step === item.num;
            const complete = step > item.num;
            return (
              <li key={item.num} className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={item.num === 3 && !receipt}
                  onClick={() => {
                    if (item.num < 3 || receipt) setStep(item.num as 1 | 2 | 3);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors cursor-pointer disabled:cursor-default ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                      : complete
                      ? 'bg-accent-soft text-accent-ink border-edge-strong font-semibold'
                      : 'bg-surface-inset text-ink-subtle border-edge'
                  }`}
                >
                  <span className="tabular-nums">{item.num}</span>
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step 1: Intent Selection */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INTENT_OPTIONS.map((opt) => {
              const isSelected = selectedIntent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectIntent(opt.id)}
                  className={`text-left p-4 rounded-2xl border transition-all flex flex-col gap-2 cursor-pointer group ${
                    isSelected
                      ? 'bg-accent-soft border-emerald-500/70'
                      : 'bg-surface-inset border-edge hover:border-edge-strong hover:bg-surface-elevated'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2 rounded-lg bg-surface border border-edge">
                      {opt.icon}
                    </div>
                    <ArrowRight className="w-4 h-4 text-ink-subtle group-hover:text-accent-ink group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-sm font-mono font-bold text-ink">{opt.title}</div>
                    <p className="text-xs font-sans text-ink-muted leading-relaxed">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-edge text-xs font-mono">
            <span className="text-ink-muted">
              Prefer a standalone Google Form or direct phone call?
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {onOpenGoogleFormModal && (
                <button
                  type="button"
                  onClick={onOpenGoogleFormModal}
                  className="text-purple-700 dark:text-purple-300 hover:underline font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Open Service Form Modal</span>
                </button>
              )}
              {linkedFormUrl && isSafeGoogleFormUrl(linkedFormUrl) && (
                <a
                  href={linkedFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-700 dark:text-sky-400 hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <span>External Google Form</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <a
                href={`tel:${profileData.phone}`}
                className="text-accent-ink hover:underline font-bold"
              >
                {profileData.phone}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Step 2A: Live Meet or Chat */}
      {step === 2 && selectedIntent === 'live_reach' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change Goal</span>
            </button>
            <span className="text-[11px] font-mono text-ink-subtle">
              Google Meet API &amp; Google Chat Spaces
            </span>
          </div>

          <MeetChatReachCard
            currentTheme={currentTheme}
            user={user}
            authToken={authToken}
            contextLabel={contextLabel}
          />
        </div>
      )}

      {/* Step 2B: Streamlined Unified Form */}
      {step === 2 && selectedIntent !== 'live_reach' && (
        <form onSubmit={handleFormContinue} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-edge">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Goals</span>
              </button>
              <span className="text-xs sm:text-sm font-mono font-bold text-ink">
                {activeIntentMeta.title}
              </span>
            </div>

            {onOpenGoogleFormModal && isPureComputers && (
              <button
                type="button"
                onClick={onOpenGoogleFormModal}
                className="text-xs font-mono font-semibold text-purple-700 dark:text-purple-300 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Classic Form View</span>
              </button>
            )}
          </div>

          {/* Service Category Picker (only for Pure Computers) */}
          {isPureComputers && (
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-ink-body">Service Needed</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SERVICE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setServiceCategory(cat.id)}
                    className={`py-2 px-3 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                      serviceCategory === cat.id
                        ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                        : 'bg-surface-inset border-edge text-ink-muted hover:text-ink hover:bg-surface-hover'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-mono font-semibold text-ink-body">
                Your Name <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Mercer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono font-semibold text-ink-body">
                Email Address <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-mono font-semibold text-ink-body">
                Phone Number {isPureComputers ? <span className="text-rose-600 dark:text-rose-400">*</span> : '(Optional)'}
              </label>
              <input
                type="tel"
                required={isPureComputers}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(585) 555-0199"
                className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
              />
            </div>

            {isPureComputers ? (
              <label className="p-3 rounded-xl bg-surface-inset border border-edge flex items-center justify-between gap-3 cursor-pointer self-end">
                <span className="space-y-0.5">
                  <span className="block text-xs font-mono font-bold text-ink">
                    Remote Tech Support Only?
                  </span>
                  <span className="block text-[11px] font-sans text-ink-muted">
                    Virtual diagnostics instead of drop-off
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => setRemoteOnly(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                />
              </label>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-ink-body inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-accent-ink" />
                  <span>
                    Location <span className="text-rose-600 dark:text-rose-400">*</span>
                  </span>
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Rochester, NY / Remote"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          {!isPureComputers && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-ink-body">
                  Company / Organization (Optional)
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Acme Engineering / Independent"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-mono font-semibold text-ink-body">
                  {selectedIntent === 'employer'
                    ? 'Role / Position Title'
                    : selectedIntent === 'portfolio_build'
                    ? 'Target Budget / Style'
                    : 'Timeline / Budget'}
                </label>
                <input
                  type="text"
                  value={budgetOrTimeline}
                  onChange={(e) => setBudgetOrTimeline(e.target.value)}
                  placeholder={
                    selectedIntent === 'employer'
                      ? 'e.g. Senior Systems Engineer'
                      : selectedIntent === 'portfolio_build'
                      ? 'e.g. $20 Starter / Dark + Light'
                      : 'e.g. 2 weeks / Flexible'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-mono font-semibold text-ink-body inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                <span>Preferred Callback Time (Optional 30-min Calendar Event)</span>
              </label>
              {preferredDateTime && (
                <button
                  type="button"
                  onClick={() => setPreferredDateTime('')}
                  className="text-[11px] font-mono text-ink-muted hover:text-ink cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              type="datetime-local"
              value={preferredDateTime}
              onChange={(e) => setPreferredDateTime(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink outline-none focus:border-sky-500"
            />
            <p className="text-[11px] font-sans text-ink-subtle flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>When signed in with Google, adds a 30-minute Calendar invite automatically.</span>
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono font-semibold text-ink-body">
              {isPureComputers ? 'Issue Description or Build Specs' : 'Project, Role, or Portfolio Details'}
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isPureComputers
                  ? 'Describe your hardware requirements, symptoms, or budget...'
                  : 'Share scope, timeline, links, or questions...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-sans text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
            />
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[11px] font-mono text-ink-muted flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-accent-ink shrink-0" />
              <span>
                {user
                  ? 'Connected: syncs Gmail, Tasks, Calendar & Contacts'
                  : 'No Sign-In Needed · Instant Firebase Save & Owner Alert'}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white text-xs font-mono font-bold shadow-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Review &amp; Submit</span>
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Receipt */}
      {step === 3 && receipt && (
        <div className="p-5 rounded-2xl bg-accent-soft border border-emerald-500/50 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-accent-ink shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-mono font-bold text-ink">
                {receipt.report.isGuestSubmission
                  ? 'Request Saved & Alert Sent to Nate'
                  : 'Request Synced Across Google Workspace'}
              </h3>
              <p className="text-xs font-sans text-ink-body leading-relaxed">
                {receipt.report.isGuestSubmission
                  ? 'Saved to Firebase, dispatched via webhook notification, and queued for a Google Task follow-up.'
                  : `Saved to Firebase and synced with ${receipt.report.signedInAlertEmail || 'your Workspace account'}.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-mono text-ink-body">
            <span>
              Firebase: <strong className="text-accent-ink">{receipt.report.firestoreDocId ? 'Saved' : 'Logged'}</strong>
            </span>
            <span>
              Alert:{' '}
              <strong className="text-sky-700 dark:text-sky-400">
                {receipt.report.gmailAlertSent
                  ? 'Gmail + Webhook'
                  : receipt.report.webhookDispatched
                  ? 'Webhook Sent'
                  : 'Logged'}
              </strong>
            </span>
            <span>
              Task:{' '}
              <strong className="text-accent-ink">
                {receipt.report.googleTaskCreated ? 'Created' : 'Queued for Owner'}
              </strong>
            </span>
            {receipt.report.calendarEvent && (
              <a
                href={receipt.report.calendarEvent.htmlLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 dark:text-sky-400 underline inline-flex items-center gap-1 font-bold"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>30-Min Calendar Event</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-edge font-mono text-[11px] text-ink-body whitespace-pre-wrap max-h-48 overflow-y-auto">
            {receipt.plainText}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={receipt.mailtoUrl}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Open Email Client</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <button
              type="button"
              onClick={handleCopyReceipt}
              className="px-4 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-edge-strong text-ink text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedReceipt ? (
                <>
                  <Check className="w-3.5 h-3.5 text-accent-ink" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink text-xs font-mono cursor-pointer ml-auto"
            >
              Send Another Request
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Gate Modal */}
      <WorkspaceConfirmModal
        isOpen={showConfirmModal}
        onClose={() => !submitting && setShowConfirmModal(false)}
        onConfirm={handleConfirmSubmit}
        onSignIn={onSignIn}
        isSignedIn={Boolean(user && authToken)}
        isSigningIn={isLoggingIn}
        isExecuting={submitting}
        signedInEmail={user?.email}
        currentTheme={currentTheme}
        scopeLabel={isPureComputers ? 'Pure Computers' : 'Hire / Contact Me'}
        customerName={name.trim()}
        customerEmail={email.trim()}
        categoryLabel={categoryLabel}
        preferredDateTime={preferredDateTime || undefined}
        hasLinkedForm={Boolean(linkedFormUrl)}
        formTitle={formConfig?.title || `${isPureComputers ? 'Pure Computers' : 'Hire Me'} Ready Form`}
      />
    </section>
  );
};
