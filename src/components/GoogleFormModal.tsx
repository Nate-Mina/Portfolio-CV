import React, { useState } from 'react';
import { FileSpreadsheet, X, Send, ShieldCheck, Calendar, Clock } from 'lucide-react';
import { JekyllTheme } from '../types';
import { isSafeGoogleFormUrl } from '../utils/urlSafety';

export interface GoogleFormModalSubmission {
  name: string;
  email: string;
  phone: string;
  remoteOnly: boolean;
  category: string;
  details: string;
  preferredDateTime?: string;
}

interface GoogleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: GoogleFormModalSubmission) => void;
  currentTheme: JekyllTheme;
  formResponderUri?: string | null;
}

export const GoogleFormModal: React.FC<GoogleFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  currentTheme,
  formResponderUri,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [remoteChoice, setRemoteChoice] = useState<'yes' | 'no'>('no');
  const [category, setCategory] = useState('repair');
  const [preferredDateTime, setPreferredDateTime] = useState('');
  const [details, setDetails] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) return;

    onSubmit({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      remoteOnly: remoteChoice === 'yes',
      category,
      details: details.trim(),
      preferredDateTime: preferredDateTime.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`w-full max-w-xl my-8 rounded-3xl border ${currentTheme.borderClass} bg-surface shadow-2xl overflow-hidden text-ink`}
      >
        <div className="h-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-sky-500 w-full" />

        <div className="p-6 md:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-edge pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-400">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider font-bold">
                  <span className="text-purple-700 dark:text-purple-300">Google Forms Sync</span>
                  <span className="text-ink-subtle">&bull;</span>
                  <span className="text-accent-ink inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Pure Computers
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-mono font-bold text-ink mt-0.5">
                  Service Request Form
                </h3>
                <p className="text-xs font-sans text-ink-muted">
                  No sign-in required. Saves to Firebase, notifies Nate via webhook, and queues a follow-up task.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close form modal"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formResponderUri && isSafeGoogleFormUrl(formResponderUri) && (
            <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs font-mono text-purple-700 dark:text-purple-300 flex items-center justify-between gap-2">
              <span>Linked Google Form Active</span>
              <a
                href={formResponderUri}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold"
              >
                Open on Google Forms
              </a>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-ink">
                1. Full Name <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Mercer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle focus:border-purple-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-ink">
                  2. Email Address <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle focus:border-purple-500 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-ink">
                  3. Phone Number <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(585) 555-0199"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink placeholder:text-ink-subtle focus:border-purple-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-ink">
                4. Remote tech support only? <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-inset border border-edge hover:border-purple-500/60 cursor-pointer">
                  <input
                    type="radio"
                    name="remoteChoice"
                    value="yes"
                    checked={remoteChoice === 'yes'}
                    onChange={() => setRemoteChoice('yes')}
                    className="accent-purple-600"
                  />
                  <span className="text-ink font-semibold">Yes - Remote Only</span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-inset border border-edge hover:border-purple-500/60 cursor-pointer">
                  <input
                    type="radio"
                    name="remoteChoice"
                    value="no"
                    checked={remoteChoice === 'no'}
                    onChange={() => setRemoteChoice('no')}
                    className="accent-purple-600"
                  />
                  <span className="text-ink font-semibold">No - On-Site / Drop-Off</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-ink">5. Service Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink focus:border-purple-500 outline-none"
                >
                  <option value="build">Custom PC Build &amp; Thermal Engineering</option>
                  <option value="repair">Hardware Diagnostics &amp; Repair</option>
                  <option value="it">Managed IT &amp; Network Setup</option>
                  <option value="data">Data Recovery &amp; Storage Array</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-ink inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                  <span>6. Callback Date (Optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={preferredDateTime}
                  onChange={(e) => setPreferredDateTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-input-bg border border-edge-strong text-xs font-mono text-ink focus:border-sky-500 outline-none"
                />
                <p className="text-[10px] font-sans text-ink-subtle flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Schedules 30-min Calendar event when signed in
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-ink">
                7. Issue Description / Hardware Specs
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe your PC build vision or diagnostic symptoms..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-input-bg border border-edge-strong text-xs font-sans text-ink placeholder:text-ink-subtle focus:border-purple-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-edge">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink font-mono text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-sky-600 hover:from-purple-500 hover:to-sky-500 text-white font-mono text-xs font-bold shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Request</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
