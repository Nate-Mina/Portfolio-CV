import React from 'react';
import {
  ShieldCheck,
  FileSpreadsheet,
  Mail,
  ListTodo,
  Calendar,
  Users,
  CheckCircle2,
  X,
  Loader2,
  Send,
} from 'lucide-react';
import { JekyllTheme } from '../types';

export const GoogleSignInButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}> = ({ onClick, disabled, label = 'Sign in with Google', className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-medium text-xs shadow-sm transition-colors border border-slate-300 cursor-pointer disabled:opacity-60 ${className}`}
  >
    <svg className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
    <span className="font-semibold">{label}</span>
  </button>
);

export interface WorkspaceConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  onSignIn: () => Promise<void> | void;
  isSignedIn: boolean;
  isSigningIn?: boolean;
  isExecuting: boolean;
  signedInEmail?: string | null;
  currentTheme: JekyllTheme;
  scopeLabel: string;
  customerName: string;
  customerEmail: string;
  categoryLabel: string;
  preferredDateTime?: string;
  hasLinkedForm: boolean;
  formTitle?: string;
}

export const WorkspaceConfirmModal: React.FC<WorkspaceConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  onSignIn,
  isSignedIn,
  isSigningIn,
  isExecuting,
  signedInEmail,
  currentTheme,
  scopeLabel,
  customerName,
  customerEmail,
  categoryLabel,
  preferredDateTime,
  hasLinkedForm,
  formTitle,
}) => {
  if (!isOpen) return null;

  const formattedCallback = preferredDateTime
    ? new Date(preferredDateTime).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`w-full max-w-lg rounded-3xl border ${currentTheme.borderClass} bg-surface shadow-2xl overflow-hidden text-ink`}
      >
        <div className="h-2 bg-gradient-to-r from-emerald-500 via-sky-500 to-purple-500 w-full" />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-edge pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-accent-soft border border-edge-strong text-accent-ink">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-mono font-bold text-ink">
                  Confirm Submission
                </h3>
                <p className="text-xs font-sans text-ink-muted">
                  Review actions for <strong className="text-ink">{scopeLabel}</strong> before submitting.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isExecuting}
              aria-label="Close confirmation modal"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!isSignedIn ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-accent-soft border border-emerald-500/40 space-y-2">
                <h4 className="text-sm font-mono font-bold text-accent-ink">
                  Ready to Submit Without Signing In
                </h4>
                <p className="text-xs font-sans text-ink-body leading-relaxed">
                  Your entry saves to Firebase, dispatches an instant webhook alert to Nate, and queues a follow-up task for reply.
                </p>
                {hasLinkedForm && (
                  <p className="text-[11px] font-mono text-purple-700 dark:text-purple-300">
                    Google Form connected ({formTitle || scopeLabel}) — response will be forwarded automatically.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-surface-inset border border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-mono font-bold text-ink">
                    Optional: Sign in with Google
                  </div>
                  <p className="text-[11px] font-sans text-ink-muted">
                    Unlocks direct Gmail alert, 30-min Calendar invite, Task, and Contact labeling.
                  </p>
                </div>
                <GoogleSignInButton
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'Connecting...' : 'Sign in (Optional)'}
                  className="shrink-0"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="px-3.5 py-2 rounded-xl bg-accent-soft border border-emerald-500/35 text-xs font-mono text-accent-ink flex items-center justify-between gap-2">
                <span>Signed in as:</span>
                <strong className="truncate text-ink">{signedInEmail || customerEmail}</strong>
              </div>

              <div className="space-y-2 text-xs">
                {hasLinkedForm && (
                  <div className="p-3 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                    <FileSpreadsheet className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold text-ink">
                        Google Forms ({formTitle || scopeLabel})
                      </div>
                      <p className="text-ink-muted font-sans">
                        Record submission in the connected Google Form
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                  <Mail className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-ink">Gmail &amp; Webhook Alert</div>
                    <p className="text-ink-muted font-sans">
                      Email <strong className="text-ink">{signedInEmail || customerEmail}</strong> and notify Nate ({customerName} · {categoryLabel})
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                  <ListTodo className="w-4 h-4 text-accent-ink shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-ink">Google Tasks Follow-Up</div>
                    <p className="text-ink-muted font-sans">
                      Create task: &ldquo;Reply to {customerName} — {scopeLabel}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-surface-inset border border-edge flex items-start gap-3">
                  <Users className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-ink">Google Contacts Label</div>
                    <p className="text-ink-muted font-sans">
                      Save {customerName} under label &ldquo;Customers from form&rdquo;
                    </p>
                  </div>
                </div>

                {formattedCallback && (
                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-600/40 flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-sky-700 dark:text-sky-300 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold text-sky-800 dark:text-sky-200">
                        Google Calendar (30-Min Event)
                      </div>
                      <p className="text-ink-body font-sans">
                        Schedule 30-min callback for <strong>{formattedCallback}</strong>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-edge">
            <button
              type="button"
              onClick={onClose}
              disabled={isExecuting}
              className="px-4 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink font-mono text-xs cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isExecuting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-mono text-xs font-bold shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isExecuting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSignedIn ? 'Confirm & Submit All' : 'Submit Directly'}</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
