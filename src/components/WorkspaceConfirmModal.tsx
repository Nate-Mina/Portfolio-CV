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
    className={`gsi-material-button inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-medium text-xs shadow-lg transition-all border border-slate-300 cursor-pointer disabled:opacity-60 ${className}`}
  >
    <div className="gsi-material-button-state" />
    <div className="gsi-material-button-content-wrapper flex items-center gap-2.5">
      <div className="gsi-material-button-icon w-4 h-4 shrink-0">
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          style={{ display: 'block' }}
        >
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
      </div>
      <span className="gsi-material-button-contents font-semibold">{label}</span>
    </div>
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
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`w-full max-w-lg rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl overflow-hidden`}
      >
        <div className="h-2 bg-gradient-to-r from-emerald-500 via-sky-500 to-purple-500 w-full" />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-mono font-bold text-slate-100">
                  Confirm Google Workspace Actions
                </h3>
                <p className="text-xs font-sans text-slate-400">
                  Review what will run for <strong className="text-slate-200">{scopeLabel}</strong> before proceeding.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isExecuting}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!isSignedIn ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/35 space-y-2.5">
                <h4 className="text-sm font-mono font-bold text-emerald-300">
                  Ready to Submit Immediately (Sign-In Optional)
                </h4>
                <p className="text-xs font-sans text-slate-300 leading-relaxed">
                  You can submit this ready-made form right now without signing in. Your entry saves to Firebase, dispatches an instant notification to Nate, and creates a follow-up task for reply.
                </p>
                {hasLinkedForm && (
                  <p className="text-[11px] font-mono text-purple-300">
                    Google Form connected ({formTitle || scopeLabel}) — response will be forwarded automatically.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-mono font-bold text-slate-200">
                    Optional: Sign in with Google
                  </div>
                  <p className="text-[11px] font-sans text-slate-400">
                    Unlocks direct Gmail alert, Google Calendar 30-min invite, Google Task, and Contact labeling.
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
              <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-300 flex items-center justify-between gap-2">
                <span>Signed in as:</span>
                <strong className="truncate">{signedInEmail || customerEmail}</strong>
              </div>

              <div className="space-y-2 text-xs">
                {hasLinkedForm && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                    <FileSpreadsheet className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold text-slate-200">
                        Google Forms ({formTitle || scopeLabel})
                      </div>
                      <p className="text-slate-400 font-sans">
                        Record submission directly into the connected Google Form
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                  <Mail className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-slate-200">
                      Gmail &amp; Webhook Notification
                    </div>
                    <p className="text-slate-400 font-sans">
                      Send alert email to <strong className="text-slate-200">{signedInEmail || customerEmail}</strong> and notify Nate ({customerName} · {categoryLabel})
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                  <ListTodo className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-slate-200">
                      Google Tasks Follow-Up
                    </div>
                    <p className="text-slate-400 font-sans">
                      Create task: &ldquo;Reply to {customerName} — {scopeLabel}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start gap-3">
                  <Users className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono font-bold text-slate-200">
                      Google Contacts Label
                    </div>
                    <p className="text-slate-400 font-sans">
                      Save {customerName} ({customerEmail}) under label{' '}
                      <span className="text-amber-300 font-mono">&ldquo;Customers from form&rdquo;</span>
                    </p>
                  </div>
                </div>

                {formattedCallback && (
                  <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/40 flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold text-sky-200">
                        Google Calendar (30-Min Event)
                      </div>
                      <p className="text-sky-300/90 font-sans">
                        Schedule 30-minute callback/work session for <strong>{formattedCallback}</strong> &amp; include in Gmail alert
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isExecuting}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-medium cursor-pointer transition-colors disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isExecuting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 text-white font-mono text-xs font-bold shadow-lg flex items-center gap-2 cursor-pointer transition-all disabled:opacity-60"
            >
              {isExecuting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSignedIn ? 'Confirm & Submit All' : 'Submit Directly (No Sign-In Needed)'}</span>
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
