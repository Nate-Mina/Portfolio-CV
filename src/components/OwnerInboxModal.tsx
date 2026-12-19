import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bell,
  ListTodo,
  Mic,
  Inbox,
  X,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ChevronDown,
  Phone,
  Mail,
  Search,
  Send,
  ExternalLink,
  Reply,
  Download,
} from 'lucide-react';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { JekyllTheme } from '../types';
import {
  OwnerNotificationRecord,
  GuestIntakeRecord,
  VoiceSessionRecord,
  LeadStatus,
  fetchOwnerNotificationsPage,
  fetchOwnerGuestSubmissionsPage,
  fetchOwnerGuestVoiceSessionsPage,
  markOwnerNotificationRead,
  updateOwnerNotificationLeadStatus,
  updateGuestSubmissionStatus,
  updateVoiceSessionStatus,
} from '../services/consultationStore';
import { syncPendingOwnerTasks, sendGmailMessage } from '../services/googleWorkspace';
import { useToast } from '../context/ToastContext';

interface OwnerInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string | null;
  currentTheme: JekyllTheme;
  onTasksSynced?: () => void;
}

type InboxTab = 'notifications' | 'guest_forms' | 'voice_transcripts';

const LEAD_STATUS_OPTIONS: LeadStatus[] = ['New', 'Contacted', 'Scheduled', 'Closed'];
const GUEST_STATUS_OPTIONS: GuestIntakeRecord['status'][] = [
  'Pending Review',
  'Reviewed',
  'Scheduled',
  'Archived',
];
const VOICE_STATUS_OPTIONS: VoiceSessionRecord['status'][] = ['New', 'Reviewed', 'Archived'];

function formatTimestamp(ts: any): string {
  if (!ts) return 'Just now';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleString();
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? 'Just now' : d.toLocaleString();
  } catch {
    return 'Just now';
  }
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsvFile(filename: string, headers: string[], rows: unknown[][]): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getStatusAccent(status: string): string {
  switch (status) {
    case 'New':
    case 'Pending Review':
      return 'border-amber-500/50 text-amber-800 dark:text-amber-300 bg-amber-500/10';
    case 'Contacted':
    case 'Reviewed':
      return 'border-sky-500/50 text-sky-800 dark:text-sky-300 bg-sky-500/10';
    case 'Scheduled':
      return 'border-emerald-500/50 text-emerald-800 dark:text-emerald-300 bg-emerald-500/10';
    case 'Closed':
    case 'Archived':
      return 'border-edge-strong text-ink-muted bg-surface-deep';
    default:
      return 'border-edge text-ink-muted bg-surface-inset';
  }
}

interface QuickReplyComposerProps {
  itemKey: string;
  recipientEmail: string;
  recipientName: string;
  defaultSubject: string;
  authToken: string | null;
  onSent: () => void;
  onCancel: () => void;
}

const QuickReplyComposer: React.FC<QuickReplyComposerProps> = ({
  recipientEmail,
  recipientName,
  defaultSubject,
  authToken,
  onSent,
  onCancel,
}) => {
  const { showSuccess, showError } = useToast();
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(
    `Hi ${recipientName || 'there'},\n\nThanks for reaching out! I reviewed your message and would love to help.\n\nLet me know a good time to connect or call/text me at (585) 484-1764.\n\nBest,\nNathaniel (Nate) Mina\nPure Computers`
  );
  const [sending, setSending] = useState(false);

  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleSendGmail = async () => {
    if (!authToken) return;
    setSending(true);
    try {
      await sendGmailMessage(authToken, {
        to: recipientEmail,
        subject: subject.trim() || defaultSubject,
        textBody: body.trim(),
      });
      showSuccess('Reply Sent via Gmail', `Sent quick reply to ${recipientEmail}.`);
      onSent();
    } catch (err: any) {
      showError('Gmail Reply Failed', err?.message || 'Unable to send email via Gmail API.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-2 p-3.5 rounded-xl bg-surface-elevated border border-edge-strong space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-ink-muted truncate">
          Reply to: <strong className="text-ink">{recipientEmail}</strong>
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-ink-subtle hover:text-ink cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <input
        type="text"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Subject"
        className="w-full px-3 py-1.5 rounded-lg bg-input-bg border border-edge-strong text-xs font-mono text-ink outline-none focus:border-emerald-500"
      />

      <textarea
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="w-full px-3 py-2 rounded-lg bg-input-bg border border-edge-strong text-xs font-sans text-ink outline-none focus:border-emerald-500 leading-relaxed"
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        <a
          href={mailtoUrl}
          className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-edge-strong text-ink font-mono text-xs inline-flex items-center gap-1.5 transition-colors"
        >
          <ExternalLink className="w-3 h-3 text-sky-700 dark:text-sky-400" />
          <span>Open in Mail App</span>
        </a>

        {authToken && (
          <button
            type="button"
            disabled={sending || !body.trim()}
            onClick={handleSendGmail}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
            <span>Send via Gmail</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const OwnerInboxModal: React.FC<OwnerInboxModalProps> = ({
  isOpen,
  onClose,
  authToken,
  currentTheme,
  onTasksSynced,
}) => {
  const { showSuccess, showWarning, showError } = useToast();
  const [activeTab, setActiveTab] = useState<InboxTab>('notifications');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeReplyKey, setActiveReplyKey] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Notifications pagination state
  const [notifications, setNotifications] = useState<OwnerNotificationRecord[]>([]);
  const [notifCursor, setNotifCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [notifHasMore, setNotifHasMore] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [syncingTasks, setSyncingTasks] = useState(false);

  // Guest forms pagination state
  const [guestItems, setGuestItems] = useState<GuestIntakeRecord[]>([]);
  const [guestCursor, setGuestCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [guestHasMore, setGuestHasMore] = useState(false);
  const [loadingGuests, setLoadingGuests] = useState(false);

  // AI Voice sessions pagination state
  const [voiceItems, setVoiceItems] = useState<VoiceSessionRecord[]>([]);
  const [voiceCursor, setVoiceCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [voiceHasMore, setVoiceHasMore] = useState(false);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [expandedVoiceId, setExpandedVoiceId] = useState<string | null>(null);

  const loadNotifications = useCallback(
    async (append = false) => {
      setLoadingNotifs(true);
      try {
        const page = await fetchOwnerNotificationsPage(10, append ? notifCursor : null);
        setNotifications((prev) => (append ? [...prev, ...page.items] : page.items));
        setNotifCursor(page.lastDoc);
        setNotifHasMore(page.hasMore);
      } catch (err: any) {
        showError('Failed to Load Alerts', err?.message || 'Unable to query owner notifications.');
      } finally {
        setLoadingNotifs(false);
      }
    },
    [notifCursor, showError]
  );

  const loadGuests = useCallback(
    async (append = false) => {
      setLoadingGuests(true);
      try {
        const page = await fetchOwnerGuestSubmissionsPage(10, append ? guestCursor : null);
        setGuestItems((prev) => (append ? [...prev, ...page.items] : page.items));
        setGuestCursor(page.lastDoc);
        setGuestHasMore(page.hasMore);
      } catch (err: any) {
        showError('Failed to Load Guest Submissions', err?.message || 'Unable to query guest submissions.');
      } finally {
        setLoadingGuests(false);
      }
    },
    [guestCursor, showError]
  );

  const loadVoices = useCallback(
    async (append = false) => {
      setLoadingVoices(true);
      try {
        const page = await fetchOwnerGuestVoiceSessionsPage(10, append ? voiceCursor : null);
        setVoiceItems((prev) => (append ? [...prev, ...page.items] : page.items));
        setVoiceCursor(page.lastDoc);
        setVoiceHasMore(page.hasMore);
      } catch (err: any) {
        showError('Failed to Load Voice Logs', err?.message || 'Unable to query AI Voice transcripts.');
      } finally {
        setLoadingVoices(false);
      }
    },
    [voiceCursor, showError]
  );

  useEffect(() => {
    if (!isOpen) return;
    loadNotifications(false);
    loadGuests(false);
    loadVoices(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Reset status filter when switching tabs
  useEffect(() => {
    setStatusFilter('ALL');
    setActiveReplyKey(null);
  }, [activeTab]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const effectiveStatus = n.leadStatus || (n.read ? 'Contacted' : 'New');
      if (statusFilter !== 'ALL' && effectiveStatus !== statusFilter) return false;
      if (!normalizedQuery) return true;
      return [n.title, n.summary, n.visitorName, n.visitorEmail, n.visitorPhone, n.sourceType]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(normalizedQuery));
    });
  }, [notifications, statusFilter, normalizedQuery]);

  const filteredGuests = useMemo(() => {
    return guestItems.filter((g) => {
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (!normalizedQuery) return true;
      return [g.name, g.email, g.phone, g.location, g.organization, g.categoryLabel, g.details]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(normalizedQuery));
    });
  }, [guestItems, statusFilter, normalizedQuery]);

  const filteredVoices = useMemo(() => {
    return voiceItems.filter((v) => {
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (!normalizedQuery) return true;
      return [
        v.visitorName,
        v.visitorEmail,
        v.visitorPhone,
        v.summary,
        ...(v.transcript || []),
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(normalizedQuery));
    });
  }, [voiceItems, statusFilter, normalizedQuery]);

  const summaryCounts = useMemo(() => {
    const needsAction =
      notifications.filter((n) => (n.leadStatus || (n.read ? 'Contacted' : 'New')) === 'New').length +
      guestItems.filter((g) => g.status === 'Pending Review').length +
      voiceItems.filter((v) => v.status === 'New').length;

    const inProgress =
      notifications.filter((n) => (n.leadStatus || (n.read ? 'Contacted' : 'New')) === 'Contacted').length +
      guestItems.filter((g) => g.status === 'Reviewed').length +
      voiceItems.filter((v) => v.status === 'Reviewed').length;

    const scheduled =
      notifications.filter((n) => n.leadStatus === 'Scheduled').length +
      guestItems.filter((g) => g.status === 'Scheduled').length;

    const closed =
      notifications.filter((n) => n.leadStatus === 'Closed').length +
      guestItems.filter((g) => g.status === 'Archived').length +
      voiceItems.filter((v) => v.status === 'Archived').length;

    return {
      needsAction,
      inProgress,
      scheduled,
      aiVoice: voiceItems.length,
      closed,
    };
  }, [notifications, guestItems, voiceItems]);

  if (!isOpen) return null;

  const handleExportCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (activeTab === 'notifications') {
      if (filteredNotifications.length === 0) {
        showWarning('Nothing to Export', 'No filtered alerts are available to export.');
        return;
      }
      downloadCsvFile(
        `owner-alerts-${dateStamp}.csv`,
        ['Timestamp', 'Status', 'Title', 'Visitor Name', 'Email', 'Phone', 'Source', 'Task Synced', 'Webhook Sent', 'Summary'],
        filteredNotifications.map((n) => [
          formatTimestamp(n.createdAt),
          n.leadStatus || (n.read ? 'Contacted' : 'New'),
          n.title,
          n.visitorName,
          n.visitorEmail || '',
          n.visitorPhone || '',
          n.sourceType || '',
          n.taskSynced ? 'Yes' : 'No',
          n.webhookDispatched ? 'Yes' : 'No',
          n.summary,
        ])
      );
      showSuccess('CSV Exported', `Downloaded ${filteredNotifications.length} alert row(s).`);
      return;
    }

    if (activeTab === 'guest_forms') {
      if (filteredGuests.length === 0) {
        showWarning('Nothing to Export', 'No filtered guest submissions are available to export.');
        return;
      }
      downloadCsvFile(
        `guest-submissions-${dateStamp}.csv`,
        ['Timestamp', 'Status', 'Category', 'Name', 'Email', 'Phone', 'Organization', 'Location', 'Preferred Callback', 'Details'],
        filteredGuests.map((g) => [
          formatTimestamp(g.createdAt),
          g.status,
          g.categoryLabel,
          g.name,
          g.email,
          g.phone || '',
          g.organization || '',
          g.location || '',
          g.preferredDateTime || '',
          g.details,
        ])
      );
      showSuccess('CSV Exported', `Downloaded ${filteredGuests.length} guest row(s).`);
      return;
    }

    if (filteredVoices.length === 0) {
      showWarning('Nothing to Export', 'No filtered voice logs are available to export.');
      return;
    }
    downloadCsvFile(
      `ai-voice-logs-${dateStamp}.csv`,
      ['Timestamp', 'Status', 'Visitor Name', 'Email', 'Phone', 'Turns', 'Duration (s)', 'Escalation Suggested', 'Summary', 'Transcript'],
      filteredVoices.map((v) => [
        formatTimestamp(v.createdAt),
        v.status,
        v.visitorName || '',
        v.visitorEmail || '',
        v.visitorPhone || '',
        v.turnCount,
        v.durationSeconds,
        v.escalationSuggested ? 'Yes' : 'No',
        v.summary,
        (v.transcript || []).join(' | '),
      ])
    );
    showSuccess('CSV Exported', `Downloaded ${filteredVoices.length} voice transcript row(s).`);
  };

  const pendingTaskCount = notifications.filter((n) => n.needsGoogleTask && !n.taskSynced).length;

  const handleSyncAllPendingTasks = async () => {
    if (!authToken) {
      showWarning('Workspace Token Needed', 'Sign in with Google to push queued items to Google Tasks.');
      return;
    }
    setSyncingTasks(true);
    try {
      const { syncedCount } = await syncPendingOwnerTasks(authToken, notifications);
      if (syncedCount > 0) {
        showSuccess('Google Tasks Synced', `Created ${syncedCount} follow-up Google Task(s).`);
        await loadNotifications(false);
        onTasksSynced?.();
      } else {
        showWarning('Nothing Pending', 'All loaded notifications already have Google Tasks created.');
      }
    } catch (err: any) {
      showError('Task Sync Failed', err?.message || 'Could not sync queued Google Tasks.');
    } finally {
      setSyncingTasks(false);
    }
  };

  const handleMarkRead = async (id?: string) => {
    if (!id) return;
    setUpdatingId(id);
    try {
      await markOwnerNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err: any) {
      showError('Update Failed', err?.message || 'Could not mark alert as read.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleNotificationStatusChange = async (id: string | undefined, nextStatus: LeadStatus) => {
    if (!id) return;
    setUpdatingId(id);
    try {
      await updateOwnerNotificationLeadStatus(id, nextStatus);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, leadStatus: nextStatus, read: true } : n))
      );
      showSuccess('Lead Status Updated', `Marked lead as "${nextStatus}".`);
    } catch (err: any) {
      showError('Status Update Failed', err?.message || 'Unable to update lead status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleGuestStatusChange = async (
    id: string | undefined,
    nextStatus: GuestIntakeRecord['status']
  ) => {
    if (!id) return;
    setUpdatingId(id);
    try {
      await updateGuestSubmissionStatus(id, nextStatus);
      setGuestItems((prev) => prev.map((g) => (g.id === id ? { ...g, status: nextStatus } : g)));
      showSuccess('Submission Updated', `Status changed to "${nextStatus}".`);
    } catch (err: any) {
      showError('Status Update Failed', err?.message || 'Unable to update submission status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleVoiceStatusChange = async (
    id: string | undefined,
    nextStatus: VoiceSessionRecord['status']
  ) => {
    if (!id) return;
    setUpdatingId(id);
    try {
      await updateVoiceSessionStatus(id, nextStatus);
      setVoiceItems((prev) => prev.map((v) => (v.id === id ? { ...v, status: nextStatus } : v)));
      showSuccess('Voice Log Updated', `Status changed to "${nextStatus}".`);
    } catch (err: any) {
      showError('Status Update Failed', err?.message || 'Unable to update voice log status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const currentStatusOptions =
    activeTab === 'notifications'
      ? LEAD_STATUS_OPTIONS
      : activeTab === 'guest_forms'
      ? GUEST_STATUS_OPTIONS
      : VOICE_STATUS_OPTIONS;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div
        className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border ${currentTheme.borderClass} bg-surface shadow-2xl overflow-hidden text-ink`}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-accent-soft border border-edge-strong text-accent-ink shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-mono font-bold text-ink truncate">
                Owner Inbox &amp; Lead Tracker
              </h3>
              <p className="text-xs font-sans text-ink-muted">
                Search, update lead statuses, sync Google Tasks, and send quick replies
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pendingTaskCount > 0 && (
              <button
                type="button"
                disabled={syncingTasks}
                onClick={handleSyncAllPendingTasks}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {syncingTasks ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ListTodo className="w-3.5 h-3.5" />
                )}
                <span>Sync {pendingTaskCount} Task{pendingTaskCount === 1 ? '' : 's'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Close owner inbox"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Follow-Up Analytics KPI Strip */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-edge bg-surface grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div className="px-3 py-2 rounded-xl bg-surface-inset border border-edge">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              Needs Action
            </div>
            <div className="text-base font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              {summaryCounts.needsAction}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-surface-inset border border-edge">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              In Progress
            </div>
            <div className="text-base font-mono font-bold text-sky-700 dark:text-sky-300 tabular-nums">
              {summaryCounts.inProgress}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-surface-inset border border-edge">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              Scheduled
            </div>
            <div className="text-base font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {summaryCounts.scheduled}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-surface-inset border border-edge">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              AI Voice
            </div>
            <div className="text-base font-mono font-bold text-purple-700 dark:text-purple-300 tabular-nums">
              {summaryCounts.aiVoice}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-surface-inset border border-edge col-span-2 sm:col-span-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
              Closed / Arch.
            </div>
            <div className="text-base font-mono font-bold text-ink-body tabular-nums">
              {summaryCounts.closed}
            </div>
          </div>
        </div>

        {/* Navigation Tabs + Search + Status Filter */}
        <div className="px-4 sm:px-5 py-3 border-b border-edge bg-surface-inset space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  activeTab === 'notifications'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-surface border-edge text-ink-muted hover:text-ink'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="tabular-nums">Alerts ({notifications.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guest_forms')}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  activeTab === 'guest_forms'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-surface border-edge text-ink-muted hover:text-ink'
                }`}
              >
                <Inbox className="w-3.5 h-3.5" />
                <span className="tabular-nums">Guest &amp; Meet ({guestItems.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('voice_transcripts')}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
                  activeTab === 'voice_transcripts'
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-surface border-edge text-ink-muted hover:text-ink'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="tabular-nums">AI Voice ({voiceItems.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-edge-strong text-accent-ink text-xs font-mono font-semibold inline-flex items-center gap-1 cursor-pointer"
                title="Export currently filtered tab rows to CSV"
              >
                <Download className="w-3 h-3" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'notifications') loadNotifications(false);
                  if (activeTab === 'guest_forms') loadGuests(false);
                  if (activeTab === 'voice_transcripts') loadVoices(false);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink text-xs font-mono inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, phone, topic, or transcript..."
                className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-3 py-1.5 rounded-lg bg-input-bg border border-edge-strong text-xs font-mono text-ink outline-none focus:border-emerald-500 sm:w-44"
            >
              <option value="ALL">All Statuses</option>
              {currentStatusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Feed Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {activeTab === 'notifications' && (
            <>
              {loadingNotifs && notifications.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  Loading alerts...
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  {notifications.length === 0
                    ? 'No notifications recorded yet.'
                    : 'No alerts match your search or status filter.'}
                </div>
              ) : (
                filteredNotifications.map((n) => {
                  const statusValue: LeadStatus = n.leadStatus || (n.read ? 'Contacted' : 'New');
                  const replyKey = `notif_${n.id}`;
                  const hasEmail = Boolean(n.visitorEmail && n.visitorEmail.includes('@'));

                  return (
                    <div
                      key={n.id}
                      className={`p-4 rounded-2xl border space-y-2.5 transition-colors ${
                        n.read
                          ? 'bg-surface-inset border-edge'
                          : 'bg-surface-elevated border-emerald-500/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs sm:text-sm font-mono font-bold text-ink">
                            {n.title}
                          </div>
                          <div className="text-[11px] font-mono text-ink-subtle tabular-nums">
                            {formatTimestamp(n.createdAt)}
                          </div>
                        </div>

                        <select
                          value={statusValue}
                          disabled={updatingId === n.id}
                          onChange={(e) =>
                            handleNotificationStatusChange(n.id, e.target.value as LeadStatus)
                          }
                          aria-label={`Lead status for ${n.visitorName}`}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold outline-none cursor-pointer ${getStatusAccent(
                            statusValue
                          )}`}
                        >
                          {LEAD_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs font-mono text-ink-body flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          Visitor: <strong className="text-ink">{n.visitorName}</strong>
                        </span>
                        {n.visitorEmail && (
                          <a
                            href={`mailto:${n.visitorEmail}`}
                            className="text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                          >
                            <Mail className="w-3 h-3" /> {n.visitorEmail}
                          </a>
                        )}
                        {n.visitorPhone && (
                          <a
                            href={`tel:${n.visitorPhone}`}
                            className="text-accent-ink hover:underline inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3" /> {n.visitorPhone}
                          </a>
                        )}
                      </div>

                      <p className="text-xs font-sans text-ink-body whitespace-pre-line leading-relaxed">
                        {n.summary}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-edge text-[11px] font-mono">
                        <div className="flex flex-wrap items-center gap-2 text-ink-muted">
                          <span>Task: {n.taskSynced ? 'Synced' : 'Queued'}</span>
                          <span>&bull;</span>
                          <span>Webhook: {n.webhookDispatched ? 'Sent' : 'Logged'}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {hasEmail && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveReplyKey(activeReplyKey === replyKey ? null : replyKey)
                              }
                              className="text-sky-700 dark:text-sky-400 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Reply className="w-3.5 h-3.5" />
                              <span>Quick Reply</span>
                            </button>
                          )}

                          {!n.read && (
                            <button
                              type="button"
                              disabled={updatingId === n.id}
                              onClick={() => handleMarkRead(n.id)}
                              className="text-accent-ink hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Read</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {activeReplyKey === replyKey && hasEmail && (
                        <QuickReplyComposer
                          itemKey={replyKey}
                          recipientEmail={n.visitorEmail!}
                          recipientName={n.visitorName}
                          defaultSubject={`Re: ${n.title}`}
                          authToken={authToken}
                          onSent={() => {
                            setActiveReplyKey(null);
                            if (statusValue === 'New') {
                              void handleNotificationStatusChange(n.id, 'Contacted');
                            }
                          }}
                          onCancel={() => setActiveReplyKey(null)}
                        />
                      )}
                    </div>
                  );
                })
              )}

              {notifHasMore && (
                <button
                  type="button"
                  disabled={loadingNotifs}
                  onClick={() => loadNotifications(true)}
                  className="w-full py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-xs font-mono text-ink cursor-pointer"
                >
                  {loadingNotifs ? 'Loading more...' : 'Load More Alerts'}
                </button>
              )}
            </>
          )}

          {activeTab === 'guest_forms' && (
            <>
              {loadingGuests && guestItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  Loading guest submissions...
                </div>
              ) : filteredGuests.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  {guestItems.length === 0
                    ? 'No guest submissions recorded yet.'
                    : 'No guest entries match your search or status filter.'}
                </div>
              ) : (
                filteredGuests.map((g) => {
                  const replyKey = `guest_${g.id}`;
                  const hasEmail = Boolean(g.email && g.email.includes('@'));
                  const isArchivedLocked = g.status === 'Archived';

                  return (
                    <div
                      key={g.id}
                      className="p-4 rounded-2xl bg-surface-inset border border-edge space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <span className="text-xs sm:text-sm font-mono font-bold text-ink">
                            {g.name} &mdash; {g.categoryLabel}
                          </span>
                          <div className="text-[11px] font-mono text-ink-subtle tabular-nums">
                            {formatTimestamp(g.createdAt)}
                          </div>
                        </div>

                        <select
                          value={g.status}
                          disabled={updatingId === g.id || isArchivedLocked}
                          onChange={(e) =>
                            handleGuestStatusChange(
                              g.id,
                              e.target.value as GuestIntakeRecord['status']
                            )
                          }
                          aria-label={`Submission status for ${g.name}`}
                          title={isArchivedLocked ? 'Archived submissions are locked' : 'Update status'}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold outline-none disabled:opacity-70 cursor-pointer ${getStatusAccent(
                            g.status
                          )}`}
                        >
                          {GUEST_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs font-mono text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
                        <span>{g.email}</span>
                        {g.phone && <span>{g.phone}</span>}
                        {g.location && <span>{g.location}</span>}
                        {g.preferredDateTime && (
                          <span className="text-sky-700 dark:text-sky-400">
                            Callback: {g.preferredDateTime}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-sans text-ink-body whitespace-pre-line leading-relaxed">
                        {g.details}
                      </p>

                      {hasEmail && (
                        <div className="pt-2 border-t border-edge flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveReplyKey(activeReplyKey === replyKey ? null : replyKey)
                            }
                            className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Reply className="w-3.5 h-3.5" />
                            <span>Quick Reply</span>
                          </button>
                        </div>
                      )}

                      {activeReplyKey === replyKey && hasEmail && (
                        <QuickReplyComposer
                          itemKey={replyKey}
                          recipientEmail={g.email}
                          recipientName={g.name}
                          defaultSubject={`Re: ${g.categoryLabel} Request`}
                          authToken={authToken}
                          onSent={() => {
                            setActiveReplyKey(null);
                            if (g.status === 'Pending Review') {
                              void handleGuestStatusChange(g.id, 'Reviewed');
                            }
                          }}
                          onCancel={() => setActiveReplyKey(null)}
                        />
                      )}
                    </div>
                  );
                })
              )}

              {guestHasMore && (
                <button
                  type="button"
                  disabled={loadingGuests}
                  onClick={() => loadGuests(true)}
                  className="w-full py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-xs font-mono text-ink cursor-pointer"
                >
                  {loadingGuests ? 'Loading more...' : 'Load More Guest Entries'}
                </button>
              )}
            </>
          )}

          {activeTab === 'voice_transcripts' && (
            <>
              {loadingVoices && voiceItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  Loading AI Voice transcripts...
                </div>
              ) : filteredVoices.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-ink-muted">
                  {voiceItems.length === 0
                    ? 'No AI Voice conversations recorded yet.'
                    : 'No voice transcripts match your search or status filter.'}
                </div>
              ) : (
                filteredVoices.map((v) => {
                  const isExpanded = expandedVoiceId === v.id;
                  const replyKey = `voice_${v.id}`;
                  const hasEmail = Boolean(v.visitorEmail && v.visitorEmail.includes('@'));
                  const isArchivedLocked = v.status === 'Archived';

                  return (
                    <div
                      key={v.id}
                      className="p-4 rounded-2xl bg-surface-inset border border-edge space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs sm:text-sm font-mono font-bold text-ink">
                            {v.visitorName || 'AI Voice Visitor'} ({v.turnCount} turns &bull;{' '}
                            <span className="tabular-nums">{v.durationSeconds}s</span>)
                          </div>
                          <div className="text-[11px] font-mono text-ink-subtle tabular-nums">
                            {formatTimestamp(v.createdAt)}
                          </div>
                        </div>

                        <select
                          value={v.status}
                          disabled={updatingId === v.id || isArchivedLocked}
                          onChange={(e) =>
                            handleVoiceStatusChange(
                              v.id,
                              e.target.value as VoiceSessionRecord['status']
                            )
                          }
                          aria-label={`Voice session status for ${v.visitorName || 'visitor'}`}
                          title={isArchivedLocked ? 'Archived sessions are locked' : 'Update status'}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold outline-none disabled:opacity-70 cursor-pointer ${getStatusAccent(
                            v.status
                          )}`}
                        >
                          {VOICE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs font-mono text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
                        {v.visitorEmail && <span>{v.visitorEmail}</span>}
                        {v.visitorPhone && <span>{v.visitorPhone}</span>}
                        {v.escalationSuggested && (
                          <span className="text-amber-700 dark:text-amber-300 font-bold">
                            Escalation Suggested
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-sans text-ink-body">{v.summary}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-edge">
                        <button
                          type="button"
                          onClick={() => setExpandedVoiceId(isExpanded ? null : v.id || null)}
                          className="text-xs font-mono font-semibold text-purple-700 dark:text-purple-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                          <span>
                            {isExpanded ? 'Hide Transcript' : 'View Full Transcript'}
                          </span>
                        </button>

                        {hasEmail && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveReplyKey(activeReplyKey === replyKey ? null : replyKey)
                            }
                            className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Reply className="w-3.5 h-3.5" />
                            <span>Quick Reply</span>
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="p-3 rounded-xl bg-surface border border-edge font-mono text-[11px] text-ink-body space-y-1 max-h-60 overflow-y-auto">
                          {v.transcript.map((line, i) => (
                            <div key={i} className="leading-relaxed">
                              {line}
                            </div>
                          ))}
                        </div>
                      )}

                      {activeReplyKey === replyKey && hasEmail && (
                        <QuickReplyComposer
                          itemKey={replyKey}
                          recipientEmail={v.visitorEmail!}
                          recipientName={v.visitorName || 'there'}
                          defaultSubject="Re: Your AI Voice Session with Pure Computers"
                          authToken={authToken}
                          onSent={() => {
                            setActiveReplyKey(null);
                            if (v.status === 'New') {
                              void handleVoiceStatusChange(v.id, 'Reviewed');
                            }
                          }}
                          onCancel={() => setActiveReplyKey(null)}
                        />
                      )}
                    </div>
                  );
                })
              )}

              {voiceHasMore && (
                <button
                  type="button"
                  disabled={loadingVoices}
                  onClick={() => loadVoices(true)}
                  className="w-full py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-xs font-mono text-ink cursor-pointer"
                >
                  {loadingVoices ? 'Loading more...' : 'Load More Voice Sessions'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
