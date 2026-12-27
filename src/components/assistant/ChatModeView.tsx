import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  User,
  Bot,
  RefreshCw,
  Mail,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  X,
} from 'lucide-react';
import { EscalationBanner } from './EscalationBanner';
import { dispatchChatConversationSummary } from '../../services/googleWorkspace';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  escalation?: boolean;
}

const INITIAL_MESSAGE: Message = {
  id: 'init-1',
  role: 'assistant',
  text: `Hello and welcome! I am Nathaniel (Nate) Mina's personal AI assistant.\n\nNate is a **polymath**: a **Mechanical Engineer** (RIT), **systems architect**, **founder & CEO of Pure Computers**, **musician (DomInNATEly)**, and **author** of *"The System & The Soul"*.\n\nHow can I help you today?\n• **Computer Tech Support & Diagnostics**: Describe your hardware symptom, crash code, or thermal issue—I will troubleshoot it with you step-by-step first!\n• **Explore Nate's Polymath Journey**: Ask about his memoir, why writing music was the last thing he envisioned doing in school, or his TikTok (@dominnately).\n• **Custom PC Builds & Enterprise IT**: Multi-GPU AI rigs, CAD workstations, and managed services.\n• **Free 15-Minute Consultation**: High-level guidance for tech support, web development, or AI implementation.\n\nYou can also call or text Nate directly 24/7 at **585-484-1764**.`,
  timestamp: 'Just now',
  escalation: true,
};

const SUGGESTIONS = [
  'PC turns on, fans spin, no display (POST issue)',
  'Help fix a Windows BSOD crash (WHEA / VIDEO_TDR)',
  'High CPU/GPU temps or liquid cooling issue',
  "What is Nate's TikTok handle?",
  'Tell me about "The System & The Soul" book',
  'Book free 15-min consult',
];

export const ChatModeView: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDispatchPanel, setShowDispatchPanel] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [sendingSummary, setSendingSummary] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [dispatchResult, setDispatchResult] = useState<{
    assembledSummary: string;
    mailtoUrl: string;
    emailDispatched: boolean;
    chatDispatched: boolean;
    webhookDispatched: boolean;
  } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || isLoading) return;

    const userMsg: Message = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: query.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsLoading(true);

    try {
      // Prepare history payload for server
      const historyPayload = messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }));

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query.trim(),
          history: historyPayload,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error || `Server returned ${res.status}`);
      }

      const data = await res.json();
      if (!isMountedRef.current) return;
      const assistantMsg: Message = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        text: data.reply || "I'm here to help. You can also reach Nate directly at 585-484-1764.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        escalation: data.escalationSuggested ?? true,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      if (err?.name === 'AbortError' || !isMountedRef.current) return;
      console.error('Failed to send message:', err);
      const detail = err?.message ? `\n\n*Details: ${err.message}*` : '';
      const fallbackMsg: Message = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        text: `I couldn't complete that request cleanly right now.${detail}\n\nFor immediate PC tech support, custom workstation quotes, or a free 15-minute consultation, call or text Nate 24/7 at **585-484-1764**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        escalation: true,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  const handleDispatchSummary = async () => {
    if (sendingSummary) return;
    setSendingSummary(true);
    try {
      const res = await dispatchChatConversationSummary({
        visitorName,
        visitorEmail,
        visitorPhone,
        transcript: messages.map((m) => ({ role: m.role, text: m.text })),
      });
      const subject = `[Pure Computers AI Chat] Summary from ${visitorName.trim() || 'Website Visitor'}`;
      const mailtoUrl = `mailto:Furtheraptitudes@gmail.com?cc=NateMina@gmail.com&subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(res.assembledSummary)}`;
      setDispatchResult({
        assembledSummary: res.assembledSummary,
        mailtoUrl,
        emailDispatched: res.emailDispatched,
        chatDispatched: res.chatDispatched,
        webhookDispatched: res.webhookDispatched,
      });
    } finally {
      setSendingSummary(false);
    }
  };

  const handleCopySummary = () => {
    if (!dispatchResult) return;
    navigator.clipboard?.writeText(dispatchResult.assembledSummary).catch(() => {});
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="flex flex-col h-[520px] max-h-[80vh]">
      {/* Top Direct Contact Bar */}
      <div className="p-2.5 bg-surface-inset border-b border-edge flex items-center justify-between gap-2 text-[11px] font-mono text-ink-body">
        <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>24/7 Line: 585-484-1764</span>
        </span>
        <div className="flex items-center gap-2">
          {hasUserMessages && (
            <button
              type="button"
              onClick={() => {
                setDispatchResult(null);
                setShowDispatchPanel((prev) => !prev);
              }}
              className="px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Mail className="w-3 h-3" />
              <span>Send Summary</span>
            </button>
          )}
          <a
            href="tel:5854841764"
            className="text-xs text-ink-body hover:text-emerald-700 dark:hover:text-emerald-400 underline font-semibold"
          >
            Call
          </a>
          <span>·</span>
          <a
            href="sms:5854841764"
            className="text-xs text-ink-body hover:text-sky-700 dark:hover:text-sky-400 underline font-semibold"
          >
            Text
          </a>
        </div>
      </div>

      {/* Inline Assemble & Push to Nate Panel */}
      {showDispatchPanel && (
        <div className="p-3 bg-surface border-b border-edge-strong space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono font-bold text-ink">
              Assemble &amp; Push Chat to Nate (Email / Google Chat)
            </span>
            <button
              type="button"
              onClick={() => setShowDispatchPanel(false)}
              className="text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Close summary panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {!dispatchResult ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Name (opt.)"
                  className="px-2 py-1.5 rounded-lg bg-input-bg border border-edge text-[11px] font-mono text-ink outline-none focus:border-emerald-500"
                />
                <input
                  type="email"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                  placeholder="Email (opt.)"
                  className="px-2 py-1.5 rounded-lg bg-input-bg border border-edge text-[11px] font-mono text-ink outline-none focus:border-emerald-500"
                />
                <input
                  type="tel"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="Phone (opt.)"
                  className="px-2 py-1.5 rounded-lg bg-input-bg border border-edge text-[11px] font-mono text-ink outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                disabled={sendingSummary}
                onClick={handleDispatchSummary}
                className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {sendingSummary ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <Send className="w-3 h-3" />
                )}
                <span>
                  {sendingSummary ? 'Assembling & Pushing...' : 'Assemble & Push to Nate'}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {dispatchResult.emailDispatched || dispatchResult.chatDispatched
                    ? `Assembled & sent (${[
                        dispatchResult.emailDispatched ? 'Email' : '',
                        dispatchResult.chatDispatched ? 'Google Chat' : '',
                      ]
                        .filter(Boolean)
                        .join(' + ')})`
                    : 'Assembled & logged — open Email or Chat below:'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <a
                  href={dispatchResult.mailtoUrl}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-[10px] font-bold inline-flex items-center gap-1"
                >
                  <Mail className="w-3 h-3" />
                  <span>Open Email</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <a
                  href="https://chat.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono text-[10px] font-bold inline-flex items-center gap-1"
                >
                  <MessageSquare className="w-3 h-3" />
                  <span>Google Chat</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="px-2.5 py-1 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedSummary ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-800 dark:text-purple-300 shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-2xl p-3.5 space-y-2 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-emerald-600 text-white font-sans rounded-br-sm shadow-md'
                  : 'bg-surface border border-edge text-ink-body font-sans rounded-bl-sm shadow-md'
              }`}
            >
              {/* Formatted body text */}
              <div className="whitespace-pre-wrap space-y-1.5">
                {msg.text.split('\n\n').map((paragraph, pIdx) => (
                  <p key={pIdx}>
                    {paragraph.split('**').map((chunk, cIdx) =>
                      cIdx % 2 === 1 ? (
                        <strong key={cIdx} className="font-bold text-white font-mono">
                          {chunk}
                        </strong>
                      ) : (
                        chunk
                      )
                    )}
                  </p>
                ))}
              </div>

              {/* Timestamp */}
              <div
                className={`text-[10px] font-mono text-right ${
                  msg.role === 'user' ? 'text-emerald-900 dark:text-emerald-200' : 'text-ink-subtle'
                }`}
              >
                {msg.timestamp}
              </div>

              {/* Escalation buttons if flagged */}
              {msg.escalation && (
                <div className="pt-2 border-t border-edge">
                  <EscalationBanner compact={true} />
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-xl bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-800 dark:text-emerald-300 shrink-0 mt-0.5">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="w-7 h-7 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-800 dark:text-purple-300 shrink-0">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="p-3 rounded-2xl bg-surface border border-edge text-xs font-mono text-ink-muted flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-700 dark:text-purple-400" />
              <span>Nate AI is thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="px-3 py-2 bg-surface-inset border-t border-edge overflow-x-auto flex items-center gap-2 no-scrollbar">
        {SUGGESTIONS.map((suggestion, sIdx) => (
          <button
            key={sIdx}
            type="button"
            onClick={() => handleSend(suggestion)}
            className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-edge text-[11px] font-mono text-ink-body hover:text-emerald-800 dark:hover:text-emerald-300 shrink-0 transition-colors cursor-pointer"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="p-3 bg-surface-inset border-t border-edge">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about tech support, PC sales, 15-min consult, or Nate..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface border border-edge text-xs font-mono text-ink placeholder-slate-500 focus:border-emerald-500 outline-none transition-colors"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white transition-all shadow-md cursor-pointer shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
