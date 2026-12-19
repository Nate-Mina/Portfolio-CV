import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Bot, Mic, MessageSquare, X } from 'lucide-react';
import { JekyllTheme } from '../../types';
import { VoiceModeView } from './VoiceModeView';

const ChatModeView = lazy(() =>
  import('./ChatModeView').then((m) => ({ default: m.ChatModeView }))
);

interface AIAssistantWidgetProps {
  currentTheme?: JekyllTheme;
  activeTab?: string;
  pureCompLaunchNonce?: number;
}

export const AIAssistantWidget: React.FC<AIAssistantWidgetProps> = ({
  activeTab,
  pureCompLaunchNonce = 0,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'voice' | 'chat'>('voice');
  const [autoStartNonce, setAutoStartNonce] = useState(0);
  const prevPureCompNonceRef = useRef(pureCompLaunchNonce);
  const prevTabRef = useRef(activeTab);

  // Auto-launch Live Voice only once per browser session when visiting Pure Computers
  useEffect(() => {
    const clickedPureComp =
      pureCompLaunchNonce > 0 && pureCompLaunchNonce !== prevPureCompNonceRef.current;
    const switchedToPureComp =
      activeTab === 'purecomp' && prevTabRef.current !== 'purecomp';

    prevPureCompNonceRef.current = pureCompLaunchNonce;
    prevTabRef.current = activeTab;

    if (clickedPureComp || switchedToPureComp) {
      let alreadyLaunched = false;
      try {
        alreadyLaunched = sessionStorage.getItem('nate_ai_purecomp_autolaunched') === '1';
      } catch {
        alreadyLaunched = false;
      }
      if (!alreadyLaunched) {
        try {
          sessionStorage.setItem('nate_ai_purecomp_autolaunched', '1');
        } catch {
          // Ignore storage errors
        }
        setIsOpen(true);
        setMode('voice');
        setAutoStartNonce((n) => n + 1);
      }
    }
  }, [activeTab, pureCompLaunchNonce]);

  // Auto-launch Live Voice when user clicks the bottom-right AI Help button
  const handleLauncherClick = () => {
    setIsOpen(true);
    setMode('voice');
    setAutoStartNonce((n) => n + 1);
  };

  return (
    <>
      {/* Floating launcher trigger (bottom-right) */}
      {!isOpen && (
        <aside
          aria-label="AI Assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 group"
        >
          {/* Quick Call tooltip */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-edge-strong text-[11px] font-mono text-ink-body shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
            <span>Call/Text Nate 24/7:</span>
            <a
              href="tel:5854841764"
              className="text-accent-ink font-bold hover:underline tabular-nums"
            >
              585-484-1764
            </a>
          </div>

          <button
            type="button"
            onClick={handleLauncherClick}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 dark:from-emerald-600 dark:via-teal-600 dark:to-sky-600 hover:brightness-110 text-white font-mono text-xs font-bold shadow-xl border border-white/15 flex items-center gap-2 transition-all transform hover:-translate-y-0.5 cursor-pointer active:scale-95"
            aria-label="Open Nate's AI Assistant Clone"
          >
            <Mic className="w-4 h-4 text-white" />
            <span>Nate AI · Voice &amp; Chat</span>
          </button>
        </aside>
      )}

      {/* Expanded Assistant Dialog */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Nate's AI Assistant Clone — Pure Computers"
          className="fixed bottom-4 right-4 z-50 w-[95vw] sm:w-[430px] rounded-2xl bg-surface-elevated border border-edge-strong shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-4 bg-surface-inset border-b border-edge flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-accent-soft border border-edge-strong text-accent-ink">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-mono font-bold text-ink">
                  Nate&apos;s AI Clone
                </h3>
                <p className="text-[10px] font-mono text-ink-muted">
                  Pure Computers · Tech Support &amp; Quotes
                </p>
              </div>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center p-1 rounded-xl bg-surface border border-edge text-[11px] font-mono font-bold">
              <button
                onClick={() => setMode('voice')}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                  mode === 'voice'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Mic className="w-3 h-3" />
                <span>Voice</span>
              </button>

              <button
                onClick={() => setMode('chat')}
                className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                  mode === 'chat'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <MessageSquare className="w-3 h-3" />
                <span>Chat</span>
              </button>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
                aria-label="Minimize assistant"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Mode View */}
          <div className="bg-surface-elevated flex-1 overflow-hidden">
            {mode === 'voice' ? (
              <VoiceModeView
                autoStartNonce={autoStartNonce}
                onSwitchToChat={() => setMode('chat')}
              />
            ) : (
              <Suspense
                fallback={
                  <div className="h-[520px] max-h-[80vh] flex items-center justify-center text-xs font-mono text-ink-muted">
                    Loading chat...
                  </div>
                }
              >
                <ChatModeView />
              </Suspense>
            )}
          </div>
        </div>
      )}
    </>
  );
};
