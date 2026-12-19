import React, { useState } from 'react';
import { handleImageError } from '../utils/imageUtils';
import { exportCvPdf } from '../utils/exportPdfCv';
import {
  Zap,
  Code,
  Mail,
  Globe,
  MapPin,
  Download,
  Copy,
  Check,
  ChevronRight,
  GraduationCap,
  Briefcase,
  Award,
  ShieldCheck,
  BookOpen,
  ExternalLink,
  Camera,
  Maximize2,
  ArrowRight,
  Phone,
} from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { profileData } from '../data/profileData';

interface CvResumeProps {
  currentTheme: JekyllTheme;
  onOpenTerminal: () => void;
  onOpenGallery?: () => void;
  onNavigateTab?: (tab: PortfolioTabId) => void;
}

export const CvResume: React.FC<CvResumeProps> = ({
  currentTheme,
  onOpenGallery,
  onNavigateTab,
}) => {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [pdfExporting, setPdfExporting] = useState(false);

  const copyToClipboard = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedEmail(text);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleExportPdf = async () => {
    try {
      setPdfExporting(true);
      await exportCvPdf();
      setTimeout(() => setPdfExporting(false), 2500);
    } catch (err) {
      console.error('Failed to export PDF:', err);
      setPdfExporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* CV Header Hero */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-edge pb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <button
              type="button"
              onClick={onOpenGallery}
              className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-0.5 bg-gradient-to-tr from-emerald-500 via-sky-500 to-emerald-600 shrink-0 cursor-pointer group overflow-hidden"
              title="Open photo gallery"
            >
              <img
                src={profileData.avatarUrl}
                alt={profileData.name}
                data-filename="MAIN.jpg"
                className="w-full h-full object-cover rounded-[14px]"
                referrerPolicy="no-referrer"
                onError={(e) => handleImageError(e, 'MAIN.jpg')}
              />
              <div className="absolute inset-0 rounded-[14px] bg-slate-950/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity">
                <Maximize2 className="w-4 h-4 text-emerald-300" />
                <span className="text-[10px] font-mono text-white mt-0.5">Gallery</span>
              </div>
            </button>

            <div className="space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-accent-ink font-semibold">
                Mechanical Engineering &bull; Marine IT &amp; Fiber Networks
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-ink tracking-tight">
                {profileData.name}
              </h1>

              <p className="text-sm sm:text-base font-mono text-ink-body font-medium">
                {profileData.title}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-ink-muted pt-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-accent-ink" />
                  {profileData.location}
                </span>
                <span className="text-edge-strong">&bull;</span>
                <a
                  href={`tel:${profileData.phone}`}
                  className="inline-flex items-center gap-1 text-ink-body hover:text-accent-ink transition-colors tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-accent-ink" />
                  {profileData.phone}
                </a>
                <span className="text-edge-strong">&bull;</span>
                <a
                  href={profileData.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-ink-body hover:text-accent-ink underline underline-offset-2 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-accent-ink" />
                  PureComp.Net
                </a>
              </div>
            </div>
          </div>

          {/* Primary Actions & Direct Emails */}
          <div className="w-full md:w-auto flex flex-col gap-3 shrink-0 print:hidden">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {pdfExporting ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{pdfExporting ? 'Exported PDF' : 'Export CV (PDF)'}</span>
              </button>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('hire')}
                  className="px-3.5 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Hire / Contact</span>
                  <ArrowRight className="w-3.5 h-3.5 text-accent-ink" />
                </button>
              )}

              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="px-3 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open photo gallery"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Photos</span>
                </button>
              )}
            </div>

            <div className="p-3 rounded-xl bg-surface-inset border border-edge space-y-1.5">
              <div className="text-[10px] font-mono text-ink-subtle uppercase tracking-wider font-semibold">
                Direct Emails
              </div>
              {profileData.emails.map((email) => (
                <div key={email} className="flex items-center justify-between gap-3 text-xs font-mono">
                  <span className="text-ink-body">{email}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(email)}
                    className="p-1 text-ink-muted hover:text-accent-ink transition-colors cursor-pointer"
                    title="Copy email"
                  >
                    {copiedEmail === email ? (
                      <Check className="w-3.5 h-3.5 text-accent-ink" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <div>
          <h2 className="text-xs font-mono uppercase tracking-wider text-ink-subtle font-semibold mb-2">
            Executive Brief &amp; Technical Stance
          </h2>
          <p className="text-sm font-sans text-ink-body leading-relaxed">
            {profileData.missionStatement}
          </p>
        </div>
      </section>

      {/* Education */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
        <div className="flex items-center gap-3 border-b border-edge pb-4">
          <div className="p-2 rounded-xl bg-accent-soft text-accent-ink border border-edge">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
              Education &amp; Academic Foundation
            </h2>
            <p className="text-xs font-mono text-ink-muted">
              Primary Field: Mechanical Engineering (RIT)
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {profileData.education.map((edu, idx) => (
            <div key={idx} className="relative pl-6 border-l-2 border-emerald-600/50 dark:border-emerald-500/40 space-y-1.5">
              <div className="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-emerald-600 dark:bg-emerald-400 border-2 border-surface" />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-mono font-bold text-ink">
                  {edu.institution}
                </h3>
                <span className="text-xs font-mono text-accent-ink font-semibold tabular-nums">
                  {edu.period}
                </span>
              </div>

              <div className="text-sm font-mono text-ink-body font-medium">
                {edu.degree}
              </div>

              {edu.details && (
                <ul className="list-disc list-inside space-y-1 text-xs font-sans text-ink-muted pt-1 leading-relaxed">
                  {edu.details.map((detail, dIdx) => (
                    <li key={dIdx}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Experience */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
        <div className="flex items-center gap-3 border-b border-edge pb-4">
          <div className="p-2 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-400 border border-edge">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
              Professional Experience
            </h2>
            <p className="text-xs font-mono text-ink-muted">
              Mechanical Engineering, Systems Architecture, Leadership &amp; Infrastructure
            </p>
          </div>
        </div>

        <div className="space-y-8">
          {profileData.experience.map((exp, idx) => (
            <div key={idx} className="relative pl-6 border-l-2 border-sky-600/40 dark:border-sky-400/35 space-y-2">
              <div className="absolute -left-[7px] top-1 w-3 h-3 rounded-full bg-sky-600 dark:bg-sky-400 border-2 border-surface" />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-mono font-bold text-ink">
                    {exp.role}
                  </h3>
                  <div className="text-xs font-mono text-accent-ink font-semibold">
                    {exp.company} &bull; {exp.location}
                  </div>
                </div>
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  {exp.period}
                </span>
              </div>

              <ul className="space-y-1.5 pt-1.5">
                {exp.highlights.map((highlight, hIdx) => (
                  <li key={hIdx} className="text-xs sm:text-sm font-sans text-ink-body flex items-start gap-2 leading-relaxed">
                    <ChevronRight className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400 shrink-0 mt-1" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications & Recognition */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4`}>
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-mono font-bold text-base border-b border-edge pb-3">
            <Award className="w-5 h-5" />
            <h2>Certifications</h2>
          </div>

          <div className="space-y-3">
            {profileData.certifications.map((cert, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-center justify-between gap-3 hover:border-edge-strong transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-mono font-bold text-ink">
                    {cert.name}
                  </div>
                  {cert.issuer && (
                    <div className="text-[11px] font-mono text-ink-muted">{cert.issuer}</div>
                  )}
                </div>
                {cert.url && (
                  <a
                    href={cert.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-surface hover:bg-surface-hover border border-edge text-ink-body hover:text-accent-ink transition-colors shrink-0 inline-flex items-center gap-1 text-[11px] font-mono print:hidden"
                    title="Verify Certification"
                  >
                    <span className="hidden sm:inline">Verify</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4`}>
          <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 font-mono font-bold text-base border-b border-edge pb-3">
            <ShieldCheck className="w-5 h-5" />
            <h2>Awards &amp; Recognition</h2>
          </div>

          <div className="space-y-3">
            {profileData.awards.map((award, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-mono font-bold text-ink">{award.title}</div>
                  <div className="text-[11px] font-mono text-ink-muted">{award.organization}</div>
                </div>
                {award.year && (
                  <span className="text-xs font-mono font-semibold text-purple-700 dark:text-purple-300 tabular-nums shrink-0">
                    {award.year}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Memberships & Languages */}
      <section className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} flex flex-col md:flex-row justify-between gap-6`}>
        <div className="space-y-2 flex-1">
          <div className="text-xs font-mono uppercase tracking-wider text-accent-ink font-bold flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            <span>Professional Memberships</span>
          </div>
          <ul className="space-y-1.5 pt-1 text-xs font-mono text-ink-body">
            {profileData.memberships.map((m, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <ChevronRight className="w-3.5 h-3.5 text-accent-ink shrink-0" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 flex-1">
          <div className="text-xs font-mono uppercase tracking-wider text-sky-700 dark:text-sky-400 font-bold flex items-center gap-1.5">
            <Globe className="w-4 h-4" />
            <span>Languages Spoken</span>
          </div>
          <ul className="space-y-1.5 pt-1 text-xs font-mono text-ink-body">
            <li>English — Primary / Native</li>
            <li>German — Professional / Working</li>
            <li>Spanish — Conversational</li>
          </ul>
        </div>
      </section>

      {/* First-Principles Objective Function */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4`}>
        <div className="flex items-center gap-3 border-b border-edge pb-4">
          <div className="p-2 rounded-xl bg-accent-soft text-accent-ink border border-edge">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
              First-Principles Objective Function
            </h2>
            <p className="text-xs font-mono text-ink-muted">
              Deterministic modeling for friction reduction
            </p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-surface-inset border border-edge text-center font-mono">
          <div className="text-[11px] text-ink-subtle uppercase tracking-widest mb-2">
            System Efficiency Objective Function
          </div>
          <div className="text-sm sm:text-lg font-bold text-accent-ink tracking-wide overflow-x-auto py-1">
            &eta; = <span className="underline underline-offset-4">Value-Generated Throughput</span> / (
            <span className="text-amber-700 dark:text-amber-300">Energy Capital</span> +{' '}
            <span className="text-sky-700 dark:text-sky-300">Time Capital Expended</span>) &rarr; max
          </div>
        </div>
      </section>

      {/* Tech Stack Matrix */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-5`}>
        <div className="flex items-center gap-3 border-b border-edge pb-4">
          <div className="p-2 rounded-xl bg-accent-soft text-accent-ink border border-edge">
            <Code className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
              Tech Stack &amp; Tooling Matrix
            </h2>
            <p className="text-xs font-mono text-ink-muted">
              Mechanical Design, Automation, Computing &amp; Infrastructure
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-edge text-ink-subtle uppercase tracking-wider">
                <th className="py-3 px-4 bg-surface-inset rounded-tl-lg">Domain</th>
                <th className="py-3 px-4 bg-surface-inset rounded-tr-lg">Technologies &amp; Frameworks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge-subtle">
              {profileData.techStack.map((item) => (
                <tr key={item.domain} className="hover:bg-surface-hover/40 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-accent-ink whitespace-nowrap align-top">
                    {item.domain}
                  </td>
                  <td className="py-3.5 px-4 text-ink-body leading-relaxed">
                    {item.technologies.join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="p-6 sm:p-8 rounded-2xl bg-surface border border-emerald-700/40 dark:border-emerald-500/40 text-center space-y-4 print:hidden">
        <h2 className="text-xl sm:text-2xl font-mono font-bold text-ink">
          Let&apos;s Connect and Build the Future
        </h2>
        <p className="text-xs sm:text-sm font-sans text-ink-body max-w-xl mx-auto leading-relaxed">
          Whether you are scaling enterprise automation workflows or require specialized hardware engineering for demanding workloads, reach out directly—no sign-in required.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('hire')}
              className="py-2.5 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open Guided Contact Hub</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <a
            href={`mailto:${profileData.emails[0]}`}
            className="py-2.5 px-5 rounded-xl bg-surface-inset hover:bg-surface-hover text-ink border border-edge font-mono text-xs font-bold transition-colors inline-flex items-center gap-2"
          >
            <Mail className="w-4 h-4 text-accent-ink" />
            <span>Direct Email</span>
          </a>
          <a
            href="https://www.PureComp.Net"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-5 rounded-xl bg-surface-inset hover:bg-surface-hover text-ink border border-edge font-mono text-xs font-bold transition-colors inline-flex items-center gap-2"
          >
            <Globe className="w-4 h-4 text-accent-ink" />
            <span>PureComp.Net</span>
          </a>
        </div>
      </section>
    </div>
  );
};
