import React, { useState, useEffect, useCallback } from 'react';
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
} from 'lucide-react';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { JekyllTheme } from '../types';
import {
  OwnerNotificationRecord,
  GuestIntakeRecord,
  VoiceSessionRecord,
  fetchOwnerNotificationsPage,
  fetchOwnerGuestSubmissionsPage,
  fetchOwnerGuestVoiceSessionsPage,
  markOwnerNotificationRead,
} from '../services/consultationStore';
import { syncPendingOwnerTasks } from '../services/googleWorkspace';
import { useToast } from '../context/ToastContext';

interface OwnerInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  authToken: string | null;
  currentTheme: JekyllTheme;
  onTasksSynced?: () => void;
}

type InboxTab = 'notifications' | 'guest_forms' | 'voice_transcripts';

function formatTimestamp(ts: any): string {
  if (!ts) return 'Just now';
  try {
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toLocaleString();
    }
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? 'Just now' : d.toLocaleString();
  } catch {
    return 'Just now';
  }
}

export const OwnerInboxModal: React.FC<OwnerInboxModalProps> = ({
  isOpen,
  onClose,
  authToken,
  currentTheme,
  onTasksSynced,
}) => {
  const { showSuccess, showWarning, showError } = useToast();
  const [activeTab, setActiveTab] = useState<InboxTab>('notifications');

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

  const loadNotifications = useCallback(async (append = false) => {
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
  }, [notifCursor, showError]);

  const loadGuests = useCallback(async (append = false) => {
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
  }, [guestCursor, showError]);

  const loadVoices = useCallback(async (append = false) => {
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
  }, [voiceCursor, showError]);

  useEffect(() => {
    if (!isOpen) return;
    loadNotifications(false);
    loadGuests(false);
    loadVoices(false);
    // Intentionally load initial page once on modal open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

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
    await markOwnerNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div
        className={`w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl overflow-hidden`}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-mono font-bold text-slate-100">
                Owner Alerts, Guest Submissions &amp; AI Voice Logs
              </h3>
              <p className="text-xs font-sans text-slate-400">
                Paginated Firestore feed for signed-in &amp; guest forms, Meet/Chat requests, and AI Voice transcripts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pendingTaskCount > 0 && (
              <button
                type="button"
                disabled={syncingTasks}
                onClick={handleSyncAllPendingTasks}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {syncingTasks ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ListTodo className="w-3.5 h-3.5" />
                )}
                <span>Sync {pendingTaskCount} to Google Tasks</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Close owner inbox"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/60">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                activeTab === 'notifications'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="tabular-nums">Alerts ({notifications.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guest_forms')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                activeTab === 'guest_forms'
                  ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span className="tabular-nums">Guest Forms &amp; Meet ({guestItems.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('voice_transcripts')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                activeTab === 'voice_transcripts'
                  ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="tabular-nums">AI Voice Sessions ({voiceItems.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (activeTab === 'notifications') loadNotifications(false);
              if (activeTab === 'guest_forms') loadGuests(false);
              if (activeTab === 'voice_transcripts') loadVoices(false);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Feed Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {activeTab === 'notifications' && (
            <>
              {loadingNotifs && notifications.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  Loading alerts...
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  No notifications recorded yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-2xl border space-y-2 ${
                      n.read
                        ? 'bg-slate-950/60 border-slate-800/80'
                        : 'bg-slate-950 border-emerald-500/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-100">
                        {n.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {formatTimestamp(n.createdAt)}
                      </span>
                    </div>

                    <div className="text-xs font-mono text-slate-300 flex flex-wrap gap-3">
                      <span>Visitor: <strong>{n.visitorName}</strong></span>
                      {n.visitorEmail && (
                        <a href={`mailto:${n.visitorEmail}`} className="text-sky-400 hover:underline flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {n.visitorEmail}
                        </a>
                      )}
                      {n.visitorPhone && (
                        <a href={`tel:${n.visitorPhone}`} className="text-emerald-400 hover:underline flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {n.visitorPhone}
                        </a>
                      )}
                    </div>

                    <p className="text-xs font-sans text-slate-300 whitespace-pre-line leading-relaxed">
                      {n.summary}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
                      <div className="flex flex-wrap items-center gap-2 text-slate-400">
                        <span>
                          Google Task: {n.taskSynced ? 'Synced' : 'Queued'}
                        </span>
                        <span>&bull;</span>
                        <span>
                          Webhook: {n.webhookDispatched ? 'Sent' : 'Logged'}
                        </span>
                      </div>

                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Read</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}

              {notifHasMore && (
                <button
                  type="button"
                  disabled={loadingNotifs}
                  onClick={() => loadNotifications(true)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 cursor-pointer"
                >
                  {loadingNotifs ? 'Loading more...' : 'Load More Alerts'}
                </button>
              )}
            </>
          )}

          {activeTab === 'guest_forms' && (
            <>
              {loadingGuests && guestItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  Loading guest submissions...
                </div>
              ) : guestItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  No unauthenticated guest submissions recorded yet.
                </div>
              ) : (
                guestItems.map((g) => (
                  <div
                    key={g.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-slate-100">
                        {g.name} &mdash; {g.categoryLabel}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {formatTimestamp(g.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-slate-400 flex flex-wrap gap-3">
                      <span>{g.email}</span>
                      {g.phone && <span>{g.phone}</span>}
                      {g.location && <span>{g.location}</span>}
                      {g.preferredDateTime && <span>Callback: {g.preferredDateTime}</span>}
                    </div>
                    <p className="text-xs font-sans text-slate-300 whitespace-pre-line">
                      {g.details}
                    </p>
                  </div>
                ))
              )}

              {guestHasMore && (
                <button
                  type="button"
                  disabled={loadingGuests}
                  onClick={() => loadGuests(true)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 cursor-pointer"
                >
                  {loadingGuests ? 'Loading more...' : 'Load More Guest Entries'}
                </button>
              )}
            </>
          )}

          {activeTab === 'voice_transcripts' && (
            <>
              {loadingVoices && voiceItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  Loading AI Voice transcripts...
                </div>
              ) : voiceItems.length === 0 ? (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  No AI Voice conversations recorded yet.
                </div>
              ) : (
                voiceItems.map((v) => {
                  const isExpanded = expandedVoiceId === v.id;
                  return (
                    <div
                      key={v.id}
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-mono font-bold text-slate-100">
                          {v.visitorName || 'AI Voice Visitor'} ({v.turnCount} turns &bull;{' '}
                          <span className="tabular-nums">{v.durationSeconds}s</span>)
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {formatTimestamp(v.createdAt)}
                        </span>
                      </div>

                      <div className="text-xs font-mono text-slate-400 flex flex-wrap gap-3">
                        {v.visitorEmail && <span>{v.visitorEmail}</span>}
                        {v.visitorPhone && <span>{v.visitorPhone}</span>}
                        {v.escalationSuggested && (
                          <span className="text-amber-300 font-bold">Escalation Suggested</span>
                        )}
                      </div>

                      <p className="text-xs font-sans text-slate-300">{v.summary}</p>

                      <button
                        type="button"
                        onClick={() => setExpandedVoiceId(isExpanded ? null : v.id || null)}
                        className="text-xs font-mono text-purple-300 hover:text-purple-200 flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        />
                        <span>{isExpanded ? 'Hide Full Transcript' : 'View Full Timestamped Transcript'}</span>
                      </button>

                      {isExpanded && (
                        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-1 max-h-60 overflow-y-auto">
                          {v.transcript.map((line, i) => (
                            <div key={i} className="leading-relaxed">
                              {line}
                            </div>
                          ))}
                        </div>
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
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-mono text-slate-200 cursor-pointer"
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
