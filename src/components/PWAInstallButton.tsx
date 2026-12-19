import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isStandalone, promptInstall } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (isStandalone || isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-surface hover:bg-surface-hover text-accent-ink border border-edge-strong text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Install App to Home Screen"
        aria-label="Install App"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden xl:inline">Install App</span>
      </button>

      {showIOSModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowIOSModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-surface border border-edge-strong p-5 shadow-2xl space-y-4 text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-mono font-bold text-ink">
                  Install Nate Mina App
                </h3>
                <p className="text-xs font-sans text-ink-muted mt-0.5">
                  Add to your iPhone or iPad Home Screen for fast, standalone access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="p-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs font-sans text-ink-body">
              <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-inset border border-edge">
                <Share className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
                <span>
                  1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-inset border border-edge">
                <PlusSquare className="w-4 h-4 text-accent-ink shrink-0" />
                <span>
                  2. Scroll down and select <strong>Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
