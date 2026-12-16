import React, { useState, useEffect } from 'react';
import {
  Video,
  MessageSquare,
  Send,
  ExternalLink,
  Loader2,
  CheckCircle2,
  Phone,
  AlertTriangle,
  RefreshCw,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { JekyllTheme } from '../types';
import {
  initiateMeetOrChatReach,
  MeetOrChatReachResult,
  listGoogleChatSpaces,
  listGoogleChatMessages,
  createGoogleChatSpace,
  GoogleChatSpace,
  GoogleChatMessageItem,
  GOOGLE_CHAT_CONSOLE_CONFIG_URL,
} from '../services/googleWorkspace';
import { useToast } from '../context/ToastContext';

interface MeetChatReachCardProps {
  currentTheme: JekyllTheme;
  user: User | null;
  authToken: string | null;
  contextLabel?: string;
}

export const MeetChatReachCard: React.FC<MeetChatReachCardProps> = ({
  currentTheme,
  user,
  authToken,
  contextLabel = 'Pure Computers & Portfolio',
}) => {
  const { showSuccess, showWarning, showError } = useToast();

  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [activeChannel, setActiveChannel] = useState<'meet' | 'chat'>('meet');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<MeetOrChatReachResult | null>(null);

  // Google Chat Spaces API state (signed-in Workspace accounts)
  const [showChatPanel, setShowChatPanel] = useState(false);
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [chatSpaces, setChatSpaces] = useState<GoogleChatSpace[]>([]);
  const [spacesLoadedOnce, setSpacesLoadedOnce] = useState(false);
  const [selectedSpaceName, setSelectedSpaceName] = useState<string>('');
  const [spaceMessages, setSpaceMessages] = useState<GoogleChatMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatApiNotice, setChatApiNotice] = useState<{
    message: string;
    isChatAppNotConfigured?: boolean;
    isConsumerAccountUnsupported?: boolean;
  } | null>(null);

  // Create Space confirmation + input
  const [newSpaceTitle, setNewSpaceTitle] = useState('');
  const [pendingCreateSpaceName, setPendingCreateSpaceName] = useState<string | null>(null);
  const [creatingSpace, setCreatingSpace] = useState(false);

  // Confirmation gate before sending message via Google Chat API
  const [pendingChatConfirm, setPendingChatConfirm] = useState<{
    spaceName: string;
    spaceDisplayName: string;
    cleanName: string;
    cleanEmail: string;
    cleanMessage: string;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName && !name) setName(user.displayName);
    if (user?.email && !email) setEmail(user.email);
  }, [user]);

  useEffect(() => {
    if (!authToken) {
      setChatSpaces([]);
      setSelectedSpaceName('');
      setSpaceMessages([]);
      setSpacesLoadedOnce(false);
      setChatApiNotice(null);
    }
  }, [authToken]);

  const handleLoadSpaces = async () => {
    if (!authToken) {
      showWarning(
        'Sign-In Required for Chat Spaces',
        'Sign in with a Business or Enterprise Google Workspace account to load your Google Chat spaces, or send a direct Chat fallback message below.'
      );
      return;
    }

    setShowChatPanel(true);
    setLoadingSpaces(true);
    setChatApiNotice(null);

    const res = await listGoogleChatSpaces(authToken);
    setLoadingSpaces(false);
    setSpacesLoadedOnce(true);

    if (res.errorMessage) {
      setChatSpaces([]);
      setSelectedSpaceName('');
      setChatApiNotice({
        message: res.errorMessage,
        isChatAppNotConfigured: res.isChatAppNotConfigured,
        isConsumerAccountUnsupported: res.isConsumerAccountUnsupported,
      });
      return;
    }

    setChatSpaces(res.spaces);
    if (res.spaces.length > 0) {
      const firstSpace = res.spaces[0].name;
      setSelectedSpaceName(firstSpace);
      void loadMessagesForSpace(firstSpace);
    } else {
      setSelectedSpaceName('');
      setSpaceMessages([]);
    }
  };

  const loadMessagesForSpace = async (spaceName: string) => {
    if (!authToken || !spaceName) return;
    setLoadingMessages(true);
    const msgRes = await listGoogleChatMessages(authToken, spaceName, 12);
    setLoadingMessages(false);
    if (msgRes.errorMessage) {
      setSpaceMessages([]);
    } else {
      setSpaceMessages(msgRes.messages);
    }
  };

  const handleConfirmCreateSpace = async () => {
    if (!authToken || !pendingCreateSpaceName) return;
    setCreatingSpace(true);
    try {
      const created = await createGoogleChatSpace(authToken, pendingCreateSpaceName);
      setPendingCreateSpaceName(null);
      setNewSpaceTitle('');
      setChatSpaces((prev) => [created, ...prev]);
      setSelectedSpaceName(created.name);
      setSpaceMessages([]);
      setChatApiNotice(null);
      showSuccess(
        'Google Chat Space Created',
        `Created "${created.displayName || created.name}" in Google Chat.`
      );
    } catch (err: any) {
      setChatApiNotice({
        message: err?.message || 'Unable to create Google Chat space.',
        isChatAppNotConfigured: Boolean(err?.isChatAppNotConfigured),
        isConsumerAccountUnsupported: Boolean(err?.isConsumerAccountUnsupported),
      });
      showError('Space Creation Error', err?.message || 'Unable to create Google Chat space.');
      setPendingCreateSpaceName(null);
    } finally {
      setCreatingSpace(false);
    }
  };

  const executeReach = async (
    channel: 'meet' | 'chat',
    options?: { spaceName?: string; confirmedChatPost?: boolean; overrideMessage?: string }
  ) => {
    const cleanName = name.trim() || user?.displayName || '';
    const cleanEmail = email.trim() || user?.email || '';
    const cleanMessage =
      options?.overrideMessage ||
      message.trim() ||
      `Visitor from ${contextLabel} requested live outreach via Google ${
        channel === 'meet' ? 'Meet' : 'Chat'
      }.`;

    setActiveChannel(channel);
    setSubmitting(true);
    try {
      const res = await initiateMeetOrChatReach({
        preferredChannel: channel,
        name: cleanName,
        email: cleanEmail,
        phone: phone.trim() || undefined,
        message: cleanMessage,
        user,
        accessToken: authToken,
        selectedChatSpaceName: options?.spaceName,
        confirmedChatPost: options?.confirmedChatPost,
      });

      setResult(res);
      if (res.chatConfigNotice) {
        setChatApiNotice({
          message: res.chatConfigNotice.message,
          isChatAppNotConfigured: res.chatConfigNotice.isChatAppNotConfigured,
          isConsumerAccountUnsupported: res.chatConfigNotice.isConsumerAccountUnsupported,
        });
      }

      if (res.channelUsed === 'chat_api' && options?.spaceName) {
        void loadMessagesForSpace(options.spaceName);
      }

      showSuccess(
        res.channelUsed === 'meet_api'
          ? 'Google Meet Space Created!'
          : res.channelUsed === 'chat_api'
          ? 'Posted to Google Chat Space!'
          : 'Direct Chat / Meet Notification Sent!',
        res.channelUsed === 'meet_api'
          ? `Meet room ready${res.meetingCode ? ` (${res.meetingCode})` : ''}. Nate has been alerted via webhook & Task.`
          : res.channelUsed === 'chat_api'
          ? 'Message posted via Google Chat API, saved in Firebase, and queued for follow-up.'
          : 'Nate has been notified in Firebase + webhook and received a follow-up Task. Open Google Chat below to connect.'
      );
      if (res.warnings.length > 0) {
        showWarning('Channel Fallback Notice', res.warnings.join(' | '));
      }
    } catch (err: any) {
      showError('Outreach Failed', err?.message || 'Unable to initiate Google Meet / Chat outreach.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunch = async (channel: 'meet' | 'chat') => {
    const cleanName = name.trim() || user?.displayName || '';
    const cleanEmail = email.trim() || user?.email || '';
    if (!cleanName || !cleanEmail) {
      showWarning('Contact Details Needed', 'Please enter your name and email so Nate can respond.');
      return;
    }

    if (channel === 'chat' && authToken && selectedSpaceName) {
      const matchedSpace = chatSpaces.find((s) => s.name === selectedSpaceName);
      const cleanMessage =
        message.trim() ||
        `Visitor from ${contextLabel} requested live outreach via Google Chat.`;
      setPendingChatConfirm({
        spaceName: selectedSpaceName,
        spaceDisplayName: matchedSpace?.displayName || selectedSpaceName,
        cleanName,
        cleanEmail,
        cleanMessage,
      });
      return;
    }

    await executeReach(channel);
  };

  return (
    <div
      className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-4`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-mono font-bold text-slate-100">
              Live Reach: Google Meet or Google Chat
            </h3>
            <p className="text-[11px] font-sans text-slate-400">
              Start an instant Google Meet room (if signed in) or connect via Google Chat spaces with automatic Firebase + webhook alerts.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {authToken && (
            <button
              type="button"
              onClick={() => {
                if (!showChatPanel && !spacesLoadedOnce) {
                  void handleLoadSpaces();
                } else {
                  setShowChatPanel((prev) => !prev);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{showChatPanel ? 'Hide Chat Spaces' : 'Google Chat Spaces'}</span>
            </button>
          )}
          <span className="text-[11px] font-mono text-emerald-400 font-semibold">
            Sign-In Optional
          </span>
        </div>
      </div>

      {/* Signed-in Google Chat Spaces Panel */}
      {authToken && showChatPanel && (
        <div className="p-4 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-bold text-emerald-300">
                Google Chat API · Workspace Spaces
              </div>
              <p className="text-[11px] font-sans text-slate-400">
                Requires a Business/Enterprise Google Workspace account and one-time Chat app setup in Google Cloud Console.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingSpaces}
              onClick={() => void handleLoadSpaces()}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loadingSpaces ? 'animate-spin' : ''}`} />
              <span>{loadingSpaces ? 'Loading...' : 'Refresh Spaces'}</span>
            </button>
          </div>

          {chatApiNotice && (
            <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/40 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs font-sans text-amber-100">
                  <div className="font-mono font-bold text-amber-300">
                    {chatApiNotice.isChatAppNotConfigured
                      ? 'Google Chat App Configuration Needed (HTTP 404)'
                      : 'Google Chat API Notice'}
                  </div>
                  <p className="text-[11px] text-amber-100/90 leading-relaxed break-words">
                    {chatApiNotice.message}
                  </p>
                  {chatApiNotice.isConsumerAccountUnsupported && (
                    <p className="text-[11px] text-slate-300">
                      Consumer <span className="font-mono">@gmail.com</span> accounts cannot call the Chat API directly; use the button below to launch Google Chat directly with webhook + Task tracking.
                    </p>
                  )}
                  <a
                    href={GOOGLE_CHAT_CONSOLE_CONFIG_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-sky-300 hover:text-sky-200 underline pt-1"
                  >
                    <span>Configure Google Chat App in Cloud Console (pure-computers)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {loadingSpaces ? (
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span>Loading Google Chat spaces...</span>
            </div>
          ) : !chatApiNotice && spacesLoadedOnce ? (
            <div className="space-y-3">
              {chatSpaces.length === 0 ? (
                <p className="text-xs font-sans text-slate-400 py-1">
                  No Google Chat spaces found for this Workspace account yet. Create one below or use direct Chat outreach.
                </p>
              ) : (
                <div className="space-y-2">
                  <label className="block text-[11px] font-mono text-slate-400">
                    Target Google Chat Space ({chatSpaces.length} available)
                  </label>
                  <select
                    value={selectedSpaceName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelectedSpaceName(next);
                      if (next) void loadMessagesForSpace(next);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-100 outline-none focus:border-emerald-500"
                  >
                    {chatSpaces.map((sp) => (
                      <option key={sp.name} value={sp.name}>
                        {sp.displayName || sp.name} ({sp.spaceType || 'SPACE'})
                      </option>
                    ))}
                  </select>

                  {selectedSpaceName && (
                    <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5 max-h-36 overflow-y-auto">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Recent Messages in Space
                      </div>
                      {loadingMessages ? (
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Loading messages...</span>
                        </div>
                      ) : spaceMessages.length === 0 ? (
                        <div className="text-[11px] font-sans text-slate-500">
                          No messages in this Google Chat space yet.
                        </div>
                      ) : (
                        spaceMessages.map((msg) => (
                          <div key={msg.name} className="text-[11px] font-sans text-slate-300 border-b border-slate-800/60 pb-1 last:border-0">
                            <span className="font-mono text-emerald-400 font-semibold">
                              {msg.senderName}:{' '}
                            </span>
                            <span>{msg.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Create New Google Chat Space */}
              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newSpaceTitle}
                  onChange={(e) => setNewSpaceTitle(e.target.value)}
                  placeholder="New Google Chat Space Name..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 focus:border-emerald-500 outline-none text-xs font-mono text-slate-100"
                />
                <button
                  type="button"
                  disabled={!newSpaceTitle.trim() || creatingSpace}
                  onClick={() => setPendingCreateSpaceName(newSpaceTitle.trim())}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Space</span>
                </button>
              </div>

              {pendingCreateSpaceName && (
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-sans text-emerald-100">
                    Create new Google Chat space <strong className="font-mono">"{pendingCreateSpaceName}"</strong> in your Workspace?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={creatingSpace}
                      onClick={() => void handleConfirmCreateSpace()}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold cursor-pointer"
                    >
                      {creatingSpace ? 'Creating...' : 'Confirm Create'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingCreateSpaceName(null)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-mono cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Confirmation Gate Before Sending Message to Selected Google Chat Space */}
      {pendingChatConfirm && (
        <div className="p-4 rounded-xl bg-sky-950/50 border border-sky-500/50 space-y-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1 min-w-0">
              <div className="text-xs font-mono font-bold text-sky-200">
                Confirm Posting to Google Chat Space
              </div>
              <p className="text-xs font-sans text-slate-300">
                Post this message on your behalf to <strong className="font-mono text-white">{pendingChatConfirm.spaceDisplayName}</strong>, notify Nate, and create a follow-up Google Task?
              </p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words">
                {pendingChatConfirm.cleanMessage}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingChatConfirm(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                const confirmSnapshot = pendingChatConfirm;
                setPendingChatConfirm(null);
                void executeReach('chat', {
                  spaceName: confirmSnapshot.spaceName,
                  confirmedChatPost: true,
                  overrideMessage: confirmSnapshot.cleanMessage,
                });
              }}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Confirm & Post to Google Chat</span>
            </button>
          </div>
        </div>
      )}

      {result ? (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/35 space-y-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0 flex-1">
              <div className="text-xs font-mono font-bold text-emerald-300">
                {result.channelUsed === 'meet_api'
                  ? `Google Meet Space Ready${result.meetingCode ? ` · Code: ${result.meetingCode}` : ''}`
                  : result.channelUsed === 'chat_api'
                  ? 'Google Chat Message Posted to Space'
                  : result.channelUsed === 'chat_fallback'
                  ? 'Google Chat Direct Reach Sent'
                  : 'Google Meet Request Logged'}
              </div>
              <p className="text-xs font-sans text-slate-300 leading-relaxed">
                {result.channelUsed === 'meet_api'
                  ? 'Your instant Google Meet room was created and shared in Nate’s notification feed + follow-up task.'
                  : result.channelUsed === 'chat_api'
                  ? `Posted directly to Google Chat (${result.chatSpaceName}) and logged in Firebase + webhook + Google Tasks.`
                  : 'Nate received an instant Firebase notification, webhook alert, and follow-up task. Launch Google Chat below to message directly.'}
              </p>
            </div>
          </div>

          {result.chatConfigNotice?.isChatAppNotConfigured && (
            <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs font-sans text-amber-100 space-y-1">
              <div className="font-mono font-bold text-amber-300">
                Chat API 404 — One-Time Console Setup Required
              </div>
              <p className="text-[11px]">{result.chatConfigNotice.message}</p>
              <a
                href={result.chatConfigNotice.consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-sky-300 underline"
              >
                <span>Open Google Chat API Configuration</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={result.launchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              {result.channelUsed === 'chat_fallback' || result.channelUsed === 'chat_api' ? (
                <MessageSquare className="w-3.5 h-3.5" />
              ) : (
                <Video className="w-3.5 h-3.5" />
              )}
              <span>
                {result.channelUsed === 'chat_api'
                  ? 'Open Chat Space'
                  : result.channelUsed === 'chat_fallback'
                  ? 'Open Google Chat'
                  : 'Join Google Meet Room'}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href="tel:5854841764"
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Or Call 585-484-1764</span>
            </a>

            <button
              type="button"
              onClick={() => setResult(null)}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-mono text-xs cursor-pointer ml-auto"
            >
              Send Another Message
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name *"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 outline-none text-xs font-mono text-slate-100"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your Email *"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 outline-none text-xs font-mono text-slate-100"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (Optional)"
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 outline-none text-xs font-mono text-slate-100"
            />
          </div>

          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Quick note for Nate before connecting via Google Meet or Google Chat..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 outline-none text-xs font-mono text-slate-100"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleLaunch('meet')}
              className="py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting && activeChannel === 'meet' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Video className="w-4 h-4" />
              )}
              <span>{authToken ? 'Start Google Meet Call' : 'Request Google Meet'}</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleLaunch('chat')}
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting && activeChannel === 'chat' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
              <span>
                {authToken && selectedSpaceName
                  ? 'Post to Selected Chat Space'
                  : 'Message via Google Chat'}
              </span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

