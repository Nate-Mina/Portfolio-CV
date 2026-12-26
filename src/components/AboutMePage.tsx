import React, { useState } from 'react';
import {
  BookOpen,
  Music,
  Cpu,
  ExternalLink,
  Terminal,
  ArrowRight,
  ArrowLeft,
  Server,
  Radio,
  Briefcase,
  GraduationCap,
  MapPin,
  Phone,
  Mail,
  Globe,
  Award,
  Code,
  FileText,
  Sparkles,
  ChevronRight,
  Maximize2,
} from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { profileData } from '../data/profileData';
import { handleImageError } from '../utils/imageUtils';

interface AboutMePageProps {
  currentTheme: JekyllTheme;
  onOpenTerminal: () => void;
  onOpenQr: () => void;
  onOpenGallery?: () => void;
  onNavigateTab?: (tab: PortfolioTabId) => void;
}

export const AboutMePage: React.FC<AboutMePageProps> = ({
  currentTheme,
  onOpenTerminal,
  onOpenGallery,
  onNavigateTab,
}) => {
  // Default to clean 1-page overview; toggle to the full 2-page autobiography on demand
  const [viewMode, setViewMode] = useState<'simple' | 'autobiography'>('simple');
  const [currentPage, setCurrentPage] = useState<'both' | 1 | 2>('both');

  const switchView = (mode: 'simple' | 'autobiography') => {
    setViewMode(mode);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (viewMode === 'simple') {
    const primaryEducation = profileData.education[0];
    const keyExperiences = profileData.experience.slice(0, 4);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Hero Overview Card */}
        <section
          className={`p-6 sm:p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl relative overflow-hidden backdrop-blur-md space-y-5`}
        >
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              {/* Clickable Portrait */}
              <div
                onClick={onOpenGallery}
                className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-0.5 bg-gradient-to-tr from-emerald-400 via-sky-500 to-purple-500 shadow-xl shrink-0 ${
                  onOpenGallery ? 'cursor-pointer group hover:scale-105 transition-transform' : ''
                }`}
                title={onOpenGallery ? 'Click to view photo gallery' : profileData.name}
              >
                <img
                  src={profileData.avatarUrl}
                  alt={profileData.name}
                  data-filename="MAIN.jpg"
                  className="w-full h-full object-cover rounded-[14px]"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageError(e, 'MAIN.jpg')}
                />
                {onOpenGallery && (
                  <div className="absolute inset-0 rounded-[14px] bg-slate-950/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Maximize2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-mono font-semibold">
                  <Sparkles className="w-3 h-3" />
                  <span>About Me &bull; Executive Overview</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-mono font-bold text-ink tracking-tight">
                  {profileData.name}
                </h1>
                <p className="text-sm font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {profileData.title} &bull; CEO at {profileData.company}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-ink-muted pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    {profileData.location}
                  </span>
                  <a
                    href={`tel:${profileData.phone.replace(/\D/g, '')}`}
                    className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                    {profileData.phone}
                  </a>
                  <a
                    href={`mailto:${profileData.emails[1] || profileData.emails[0]}`}
                    className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                    {profileData.emails[1] || profileData.emails[0]}
                  </a>
                </div>
              </div>
            </div>

            {/* Action Buttons: Detailed Autobiography & Full CV */}
            <div className="flex flex-wrap sm:flex-nowrap md:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => switchView('autobiography')}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-mono text-xs font-bold shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Read Detailed Autobiography</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('resume')}
                  className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Open Full CV &amp; Resume</span>
                </button>
              )}
            </div>
          </div>

          {/* Concise Bio & Philosophy */}
          <p className="relative z-10 text-sm font-sans text-ink-body leading-relaxed border-t border-edge pt-4">
            {profileData.bioSummary}{' '}
            Outside of leading custom workstations, marine fiber infrastructure, and applied AI engineering, I release original music under{' '}
            <a
              href="https://nate-mina.github.io/DomInNATEly/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-800 dark:text-purple-300 font-mono font-semibold hover:underline"
            >
              DomInNATEly
            </a>{' '}
            and authored{' '}
            <a
              href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 dark:text-emerald-400 font-mono font-semibold hover:underline inline-flex items-center gap-1"
            >
              <em>&ldquo;The System &amp; The Soul&rdquo;</em>
              <ExternalLink className="w-3 h-3 inline" />
            </a>{' '}
            (about Elon Musk).
          </p>
        </section>

        {/* Single-Page Resume & Background Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Experience Snapshot (from CV/Resume) */}
          <section
            className={`lg:col-span-7 p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-4`}
          >
            <div className="flex items-center justify-between border-b border-edge pb-3">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-sky-700 dark:text-sky-400" />
                <h2 className="text-base sm:text-lg font-mono font-bold text-ink">
                  Career &amp; Experience Highlights
                </h2>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('resume')}
                  className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Full CV</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="space-y-4">
              {keyExperiences.map((exp, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-inset/75 border border-edge space-y-1.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-mono font-bold text-ink">{exp.role}</h3>
                    <span className="text-[11px] font-mono text-ink-muted">{exp.period}</span>
                  </div>
                  <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                    {exp.company} &bull; <span className="text-ink-muted font-normal">{exp.location}</span>
                  </div>
                  {exp.highlights[0] && (
                    <p className="text-xs font-sans text-ink-body leading-relaxed pt-0.5">
                      {exp.highlights[0]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Right: Education, Skills & Honors (from CV/Resume) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Education */}
            {primaryEducation && (
              <section
                className={`p-5 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-3`}
              >
                <div className="flex items-center gap-2 border-b border-edge pb-2.5">
                  <GraduationCap className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <h2 className="text-sm font-mono font-bold text-ink uppercase tracking-wider">
                    Education
                  </h2>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-mono font-bold text-ink">
                    {primaryEducation.institution}
                  </div>
                  <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                    {primaryEducation.degree}
                  </div>
                  <div className="text-[11px] font-mono text-ink-muted">
                    {primaryEducation.period} &bull; {primaryEducation.location}
                  </div>
                  {primaryEducation.details?.[0] && (
                    <p className="text-xs font-sans text-ink-body pt-1 leading-relaxed">
                      {primaryEducation.details[0]}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* Core Stack */}
            <section
              className={`p-5 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-3`}
            >
              <div className="flex items-center gap-2 border-b border-edge pb-2.5">
                <Code className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                <h2 className="text-sm font-mono font-bold text-ink uppercase tracking-wider">
                  Core Engineering &amp; Tech Stack
                </h2>
              </div>
              <div className="space-y-2.5">
                {profileData.techStack.slice(0, 4).map((group) => (
                  <div key={group.domain} className="space-y-1">
                    <div className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                      {group.domain}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {group.technologies.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-inset border border-edge text-ink-body"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Recognition & Affiliations */}
            <section
              className={`p-5 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl space-y-3`}
            >
              <div className="flex items-center gap-2 border-b border-edge pb-2.5">
                <Award className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <h2 className="text-sm font-mono font-bold text-ink uppercase tracking-wider">
                  Honors &amp; Certifications
                </h2>
              </div>
              <ul className="space-y-1.5 text-xs font-sans text-ink-body">
                {profileData.awards.map((award, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink-body">{award.title}</span>
                    <span className="text-[11px] font-mono text-ink-muted shrink-0">
                      {award.organization}
                    </span>
                  </li>
                ))}
                <li className="pt-2 border-t border-edge space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-ink-muted font-semibold">
                    Verified Coursera Certifications
                  </div>
                  <div className="space-y-1.5">
                    {profileData.certifications.map((cert, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          {cert.url ? (
                            <a
                              href={cert.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-ink hover:text-accent-ink hover:underline transition-colors"
                            >
                              {cert.name}
                            </a>
                          ) : (
                            <span className="font-medium text-ink">{cert.name}</span>
                          )}
                          {cert.issuer && (
                            <span className="block text-[10px] font-mono text-ink-muted">
                              {cert.issuer}
                            </span>
                          )}
                        </div>
                        {cert.url && (
                          <a
                            href={cert.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-accent-ink hover:underline shrink-0 pt-0.5"
                            title={`Verify ${cert.name}`}
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </li>
                <li className="pt-1 border-t border-edge text-[11px] font-mono text-ink-muted">
                  {profileData.memberships.join(' • ')}
                </li>
              </ul>
            </section>
          </div>
        </div>

        {/* Bottom Autobiography Banner & Quick Links */}
        <section
          className={`p-5 sm:p-6 rounded-2xl border border-purple-500/30 bg-gradient-to-r from-purple-950/40 via-surface to-surface-inset shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}
        >
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-mono font-bold text-ink flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-700 dark:text-purple-400" />
              <span>Want the full story behind the resume?</span>
            </h2>
            <p className="text-xs font-sans text-ink-body">
              Read the detailed two-page autobiographical edition or explore the full{' '}
              <a
                href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 dark:text-emerald-400 font-mono font-semibold hover:underline inline-flex items-center gap-1"
              >
                <em>&ldquo;The System &amp; The Soul&rdquo;</em> book about Elon Musk
                <ExternalLink className="w-3 h-3 inline" />
              </a>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => switchView('autobiography')}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <span>Read Autobiography</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <a
              href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-hover text-purple-800 dark:text-purple-300 border border-purple-500/40 font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Open Book</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={profileData.website}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-hover text-emerald-700 dark:text-emerald-400 border border-edge-strong font-mono text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>PureComp.Net</span>
            </a>

            <button
              type="button"
              onClick={onOpenTerminal}
              className="px-3.5 py-2 rounded-xl bg-surface hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>CLI</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header & Page Navigation Controls */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-xl relative overflow-hidden backdrop-blur-md space-y-5`}>
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => switchView('simple')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Simple About Me</span>
          </button>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('resume')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink-body border border-edge-strong text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              <span>View CV &amp; Resume Tab</span>
            </button>
          )}
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-b border-edge pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/30 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Executive Memoir &amp; Career Synthesis</span>
              </span>
              <span className="text-xs font-mono text-ink-muted">
                2-Page Edition
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-ink tracking-tight">
              About Nathaniel (Nate) Mina
            </h1>
            <p className="text-xs sm:text-sm font-sans text-ink-body">
              The concise two-page synthesis of my autobiography inspired alongside my book{' '}
              <a
                href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 dark:text-emerald-400 font-mono font-semibold hover:underline inline-flex items-center gap-1"
              >
                <em>&ldquo;The System &amp; The Soul&rdquo;</em> (about Elon Musk)
                <ExternalLink className="w-3 h-3 inline" />
              </a>{' '}
              combined with ten years of engineering, enterprise leadership, and sonic artistry.
            </p>
          </div>

          {/* Quick Page View Switcher */}
          <div className="flex items-center gap-1 bg-surface-elevated p-1.5 rounded-2xl border border-edge shrink-0 text-xs font-mono font-semibold">
            <button
              onClick={() => setCurrentPage('both')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                currentPage === 'both'
                  ? 'bg-purple-600 text-white shadow-sm font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Complete (2 Pages)
            </button>
            <button
              onClick={() => setCurrentPage(1)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                currentPage === 1
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Page 1: The Engineer
            </button>
            <button
              onClick={() => setCurrentPage(2)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                currentPage === 2
                  ? 'bg-sky-600 text-white shadow-sm font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Page 2: The Musician &amp; Soul
            </button>
          </div>
        </div>

        {/* Quick Credentials Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-ink-body pt-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span><strong>B.S. Mechanical Engineering</strong> &bull; RIT (7% Cohort)</span>
          </div>
          <div>
            <span><strong>CEO &amp; Founder</strong> &bull; Pure Computers</span>
          </div>
          <div>
            <span><strong>Artist &amp; Composer</strong> &bull; DomInNATEly</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://www.tiktok.com/@dominnately"
              target="_blank"
              rel="noopener noreferrer"
              className="text-rose-400 hover:underline inline-flex items-center gap-1"
            >
              <Radio className="w-3 h-3" />
              <span>@dominnately</span>
            </a>
          </div>
        </div>
      </div>

      {/* ================= PAGE 1 ================= */}
      {(currentPage === 'both' || currentPage === 1) && (
        <article className={`p-8 sm:p-10 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl relative overflow-hidden backdrop-blur-md space-y-6 transition-all`}>
          {/* Page Top Header Bar */}
          <div className="flex items-center justify-between border-b border-edge pb-4">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-mono font-bold text-xs">
                PAGE 01 / 02
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
                  Part I: The Analytical Blueprint &amp; The Crucible
                </h2>
                <p className="text-[11px] font-mono text-ink-muted">
                  Bunker Foundations &bull; RIT&apos;s 7% Crucible &bull; Marine IT &amp; Siemens &bull; The Napkin Bucket List
                </p>
              </div>
            </div>

            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-surface border border-edge text-[10px] font-mono text-ink-muted">
              Deterministic Systems
            </span>
          </div>

          {/* Narrative Content */}
          <div className="space-y-4 font-sans text-ink-body text-sm sm:text-base leading-relaxed">
            <p>
              I have spent my life approaching reality through a first-principles engineering lens. Raised in Henrietta, New York
              amid volatile domestic friction, I quickly discovered that while human behavior can feel unpredictable, the physical universe
              is bound by unyielding laws. When shouting matches shook the house, my father and I physically rebuilt our basement into
              a subterranean sanctuary—learning early that concrete, copper circuits, and deterministic logic offered safety when emotional
              systems failed.
            </p>

            <p>
              Transitioning abruptly from home study to public high school in the 9th grade, administrators warned I was at risk of failing.
              My response was to treat the classroom as an empirical laboratory: I took exhaustive, graduate-level notes and graduated with
              a <strong>99.4% GPA</strong>, simultaneously reverse-engineering high school social dynamics through self-deprecating humor and athletics.
            </p>

            {/* Embedded Resume & Career Matrix Callout */}
            <div className="p-5 rounded-2xl bg-surface-inset border border-edge space-y-3 my-4">
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-2">
                <Server className="w-4 h-4" />
                <span>Engineering &amp; Enterprise Track Record</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-sans text-ink-body">
                <div className="p-3 rounded-xl bg-surface-elevated border border-edge">
                  <strong className="text-ink block font-mono">Rochester Institute of Tech (RIT)</strong>
                  <span className="text-[11px] text-ink-muted block pb-1">B.S. Mechanical Engineering</span>
                  Conquered the notorious 7% cohort graduation rate, mastering solid mechanics, thermodynamics, fluid dynamics, and FEA.
                </div>
                <div className="p-3 rounded-xl bg-surface-elevated border border-edge">
                  <strong className="text-ink block font-mono">Waveguide Communications</strong>
                  <span className="text-[11px] text-ink-muted block pb-1">Marine IT Project Lead (Germany/FL)</span>
                  Architected shipboard fiber network infrastructure for global vessels; conducted Finite Element Analysis for harsh marine stress.
                </div>
                <div className="p-3 rounded-xl bg-surface-elevated border border-edge">
                  <strong className="text-ink block font-mono">Siemens Energy Global</strong>
                  <span className="text-[11px] text-ink-muted block pb-1">Munich Technical Design Lead (2016 – 2018)</span>
                  Led a 10-engineer team delivering three flagship hardware/software products generating $500K in revenue on a $38K budget.
                </div>
              </div>
            </div>

            <p>
              Then, in late 2008 at age 22, the physical machine failed. Walking home from RIT, I suffered a spontaneous
              <strong> tension pneumothorax</strong>—a life-threatening lung collapse that compressed my thoracic cavity. At Highland Hospital,
              an initial quarter-inch chest tube was prematurely removed; my lung immediately re-collapsed, and doctors impaled a crude
              one-inch PVC pipe directly between my ribs for ten days of agonizing immobility. Fainting from pain before my finger could
              depress the nurse call switch, I experienced the total stripping of bodily control.
            </p>

            <p>
              Lying in that bed, convinced death was near, I scrawled a fearless <strong>bucket list on a hospital napkin</strong>, vowing
              to compress a lifetime of risk, enterprise, and intensity into a single decade.
              <strong className="text-emerald-800 dark:text-emerald-300 font-mono ml-1">I completed every single item on that napkin by age 27.</strong>
              Yet at the bottom of the list lay the unoptimized question: <em>&ldquo;Now what?&rdquo;</em>
            </p>
          </div>

          {/* Page Footer */}
          <div className="pt-4 border-t border-edge flex items-center justify-between text-xs font-mono text-ink-subtle">
            <span>The System &amp; The Soul &bull; Part I Summary</span>
            {currentPage === 1 && (
              <button
                onClick={() => setCurrentPage(2)}
                className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 flex items-center gap-1 font-bold cursor-pointer"
              >
                <span>Proceed to Page 2</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </article>
      )}

      {/* ================= PAGE 2 ================= */}
      {(currentPage === 'both' || currentPage === 2) && (
        <article className={`p-8 sm:p-10 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} shadow-2xl relative overflow-hidden backdrop-blur-md space-y-6 transition-all`}>
          {/* Page Top Header Bar */}
          <div className="flex items-center justify-between border-b border-edge pb-4">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-700 dark:text-purple-400 font-mono font-bold text-xs">
                PAGE 02 / 02
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-mono font-bold text-ink">
                  Part II: The Creative Awakening &amp; The Polymath Soul
                </h2>
                <p className="text-[11px] font-mono text-ink-muted">
                  Cognitive Debugging &bull; Becoming DomInNATEly &bull; Pure Computers &bull; Applied Thermodynamics
                </p>
              </div>
            </div>

            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-surface border border-edge text-[10px] font-mono text-purple-800 dark:text-purple-300">
              Creative &amp; Philosophical Synthesis
            </span>
          </div>

          {/* Narrative Content */}
          <div className="space-y-4 font-sans text-ink-body text-sm sm:text-base leading-relaxed">
            <p>
              The post-operative recovery introduced pharmaceutical opioids. When someone noted that intranasal ingestion yielded
              ~95% bioavailability versus ~50% oral absorption, my analytical mind fell into a lethal trap: weaponizing efficiency against
              my own survival. Breaking free required treating the mind as software. Through <strong>AVRT (Addictive Voice Recognition Training)</strong>,
              I learned cognitive debugging: isolating the primitive addictive voice (&ldquo;The Beast&rdquo;) as corrupted background malware
              and commanding prefrontal executive authority: <em>&ldquo;I hear you; I will not comply.&rdquo;</em>
            </p>

            {/* The Pivotal Musical Awakening Callout */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/60 to-slate-900/90 border border-purple-800/60 space-y-3 my-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-mono text-purple-800 dark:text-purple-300 font-bold flex items-center gap-2">
                  <Music className="w-4 h-4 text-purple-700 dark:text-purple-400" />
                  <span>The Unexpected Muse: DomInNATEly Music</span>
                </span>
                <a
                  href="https://nate-mina.github.io/DomInNATEly/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-purple-800 dark:text-purple-300 hover:text-white underline font-semibold flex items-center gap-1"
                >
                  <span>Listen on Music Portfolio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-sm font-sans text-purple-100 leading-relaxed">
                If you had asked me in high school or while grinding through fluid mechanics at RIT what I would be doing today,
                <strong> writing original music and producing albums would have been the absolute LAST thing I ever envisioned myself doing.</strong>
                In school, I was strictly the guy with the graphing calculator, the tennis racket, and the circuit schematics.
              </p>
              <p className="text-xs font-sans text-ink-body leading-relaxed">
                Yet as I healed, I discovered that mathematics can diagnose a system failure, but it cannot express the ache of survival.
                Under the artist moniker <strong className="text-white font-mono">DomInNATEly</strong>, sound synthesis became applied physics
                elevated into emotional truth—merging acoustic frequency envelopes, heavy guitar riffs, and melodic ballads to express what
                no differential equation ever could.
              </p>
            </div>

            <p>
              This realization culminated in love and philosophy. When relationships were tested by past trauma firewalls, my instinct was
              to present formal game theory and the <strong>Trust Equation</strong>:
              <span className="font-mono text-purple-800 dark:text-purple-300 font-bold mx-1">T = (R + I) / S</span>
              (Trust = Reliability + Intimacy / Self-Orientation). But human hearts are not algorithms to be solved. Love requires accepting
              vulnerability without a mathematical guarantee.
            </p>

            <p>
              Today, I channel this polymath union of discipline and art into my daily work. As CEO of <strong>Pure Computers</strong> (www.PureComp.Net),
              I design bespoke liquid-cooled workstations, multi-GPU AI compute clusters, and managed IT pipelines with zero tolerance for failure.
              At home, I designed a closed-loop <strong>residential-to-pool thermodynamic heat-recovery system</strong>, routing heat from compute
              nodes to warm outdoor pool water—defying conventional utility bills through deterministic thermal engineering.
            </p>

            <blockquote className="p-4 rounded-2xl bg-surface-inset border-l-4 border-purple-500 font-mono text-xs sm:text-sm text-ink-body italic">
              &ldquo;Surviving the human condition ultimately requires accepting chaos, embracing vulnerability, and recognizing that love,
              trust, and healing reside in spaces that no calculator can ever fully map. The equation does not resolve. You solve it anyway.&rdquo;
            </blockquote>
          </div>

          {/* Page 2 Action Footer */}
          <div className="pt-4 border-t border-edge flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <button
              type="button"
              onClick={() => switchView('simple')}
              className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Simple About Me</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://www.PureComp.Net"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 transition-all"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Pure Computers</span>
              </a>

              <a
                href="https://nate-mina.github.io/DomInNATEly/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1.5 transition-all"
              >
                <Music className="w-3.5 h-3.5" />
                <span>DomInNATEly Music</span>
              </a>

              <button
                onClick={onOpenTerminal}
                className="px-3.5 py-1.5 rounded-xl bg-surface hover:bg-surface-hover text-emerald-700 dark:text-emerald-400 border border-edge font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>CLI Terminal</span>
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  );
};
