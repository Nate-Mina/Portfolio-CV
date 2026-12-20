import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderGit2,
  Layers,
  Sigma,
  TrendingUp,
  Github,
} from 'lucide-react';
import { JekyllTheme, PortfolioTabId } from '../types';
import { profileData } from '../data/profileData';

interface CaseStudiesPageProps {
  currentTheme: JekyllTheme;
  onNavigateTab?: (tab: PortfolioTabId) => void;
  onOpenHire?: (preset?: 'employer' | 'contract' | 'portfolio_build') => void;
}

const CASE_STUDY_DEEP_NOTES: Record<
  string,
  {
    problem: string;
    approach: string;
    deliverable: string;
    badge?: string;
    liveHref?: string;
    repoHref?: string;
  }
> = {
  'pull-house-heat-to-pool': {
    problem:
      'Outdoor pool gas heaters consume high natural gas volumes while residential AC condensers reject waste thermal energy directly into hot ambient air.',
    approach:
      'Modeled a titanium shell-and-tube sub-ambient heat recovery loop using LMTD and Fourier conduction equations to transfer waste condenser heat into pool circulation water.',
    deliverable:
      'ThermalCore v5.0 interactive pad schematic, ROI calculator, and live COP curve comparison suite.',
    badge: 'Thermal Core',
    liveHref: './pull-house-heat-to-pool.html',
    repoHref: 'https://github.com/Nate-Mina/HOUSE-to-POOL-heat',
  },
  'vitalstats-clinical-portal': {
    problem:
      'Evidence-based supplement comparisons are scattered across dense RCT meta-analyses and raw CDC NHANES surveillance datasets.',
    approach:
      'Normalized 15+ clinical compounds against randomized outcome rankings (SUCRA), contraindication flags, and demographic motivation cohorts.',
    deliverable:
      'VitalStats v4.2 interactive assessment wizard and searchable evidence matrix.',
    badge: 'Clinical Portal',
    liveHref: './supplement_portal.html',
  },
  'mfg-optimization': {
    problem:
      'Recurring line stoppages and scheduling variance degraded weekly throughput across interconnected mechanical assembly stations.',
    approach:
      'Executed formal 5 Whys root-cause analysis and end-to-end value-stream process mapping to isolate mechanical and logistical constraints.',
    deliverable:
      'Standardized station handoff playbook and bottleneck elimination schedule.',
    badge: 'Industrial',
  },
  'dl-workstation': {
    problem:
      'Air-cooled multi-GPU research systems throttled heavily under sustained 72-hour deep learning training runs.',
    approach:
      'Designed a custom liquid-cooled thermal dissipation architecture with balanced radiator headroom, calibrated fan/pump curves, and continuous burn-in validation.',
    deliverable:
      'Multi-GPU liquid-cooled compute node delivering stable 24-hour training cycles.',
    badge: 'Hardware',
    liveHref: 'https://www.PureComp.Net',
  },
  'ai-ingest-pipeline': {
    problem:
      'Manual triage and categorization of incoming service tickets slowed initial customer response times and introduced routing errors.',
    approach:
      'Paired LLM-based classification with deterministic Microsoft Power Automate hooks to route, tag, and log tickets automatically.',
    deliverable:
      'Production automated intake pipeline handling 85% of ticket categorization.',
    badge: 'Automation',
  },
  'dominnately-health': {
    problem:
      'Clinical evidence on male endocrine health, erectile dysfunction mechanisms, hypertrophy protocols, and supplement interactions is fragmented across dense studies.',
    approach:
      'Synthesized peer-reviewed physiological mechanisms and safety checks into a structured, responsive clinical health informatics web portal.',
    deliverable:
      'Live Dom-I-Nately Health web portal with interactive module navigation.',
    badge: 'Health Portal',
    liveHref: 'https://nate-mina.github.io/Health/',
    repoHref: 'https://github.com/Nate-Mina/Health',
  },
  'polymath-codex-suite': {
    problem:
      'Polymathy is frequently conflated with shallow dabbling, obscuring true statistical rarity and the historical exclusion of underrepresented polymaths.',
    approach:
      'Combined an interactive probability rarity simulator (Polymath-Odds) with a calibrated 20-discipline university assessment framework.',
    deliverable:
      'The Polymath Codex interactive simulator and multi-discipline assessment suite.',
    badge: 'Polymath Codex',
    liveHref: 'https://nate-mina.github.io/Polymath-Odds/',
    repoHref: 'https://github.com/Nate-Mina/Polymath-Odds',
  },
  'portfolio-cv-platform': {
    problem:
      'Traditional static resumes fail to demonstrate live engineering capabilities, real-time AI diagnostics, and frictionless client scheduling in one place.',
    approach:
      'Engineered an installable React 19 + Express PWA featuring 8 light/dark themes, Gemini Live voice/chat troubleshooting, and direct Google Workspace sync.',
    deliverable:
      'Full-stack Portfolio Hub, Pure Computers intake desk, and Owner CRM Inbox.',
    badge: 'Flagship Hub',
    liveHref: 'https://nate-mina.github.io/Portfolio-CV/',
    repoHref: 'https://github.com/Nate-Mina/Portfolio-CV',
  },
};

export const CaseStudiesPage: React.FC<CaseStudiesPageProps> = ({
  currentTheme,
  onNavigateTab,
  onOpenHire,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [expandedIds, setExpandedIds] = useState<string[]>(['pull-house-heat-to-pool']);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(profileData.caseStudies.map((cs) => cs.category)));
    return ['All', ...unique];
  }, []);

  const filteredStudies = useMemo(() => {
    if (selectedCategory === 'All') return profileData.caseStudies;
    return profileData.caseStudies.filter((cs) => cs.category === selectedCategory);
  }, [selectedCategory]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <section className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-5`}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-edge pb-5">
          <div className="space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-accent-ink font-semibold flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Engineering &amp; Systems Analyses</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-mono font-bold text-ink tracking-tight">
              Case Studies &amp; Outcomes
            </h1>
            <p className="text-xs sm:text-sm font-sans text-ink-muted max-w-2xl leading-relaxed">
              First-principles breakdowns across thermal recovery, clinical analytics, industrial throughput, custom GPU workstations, and automated intake pipelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('portfolio')}
                className="px-3.5 py-2 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <FolderGit2 className="w-3.5 h-3.5 text-accent-ink" />
                <span>View Works</span>
              </button>
            )}
            {onOpenHire && (
              <button
                type="button"
                onClick={() => onOpenHire('contract')}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Start a Project</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-700 dark:bg-emerald-600 border-emerald-700 dark:border-emerald-500 text-white font-semibold'
                    : 'bg-surface-inset border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Case Studies List */}
      <div className="space-y-5">
        {filteredStudies.map((cs, index) => {
          const isOpen = expandedIds.includes(cs.id);
          const deep = CASE_STUDY_DEEP_NOTES[cs.id];

          return (
            <article
              key={cs.id}
              className={`rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} overflow-hidden transition-colors`}
            >
              <div className="p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-subtle">
                      <span className="tabular-nums font-semibold text-accent-ink">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>/</span>
                      <span className="text-ink-muted">{cs.category}</span>
                      {deep?.badge && (
                        <>
                          <span>&bull;</span>
                          <span className="text-sky-700 dark:text-sky-400 font-semibold">
                            {deep.badge}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-mono font-bold text-ink tracking-tight">
                      {cs.title}
                    </h2>
                    <p className="text-sm font-sans text-ink-body leading-relaxed max-w-2xl">
                      {cs.description}
                    </p>
                  </div>

                  {/* Tabular KPI */}
                  <div className="md:text-right px-4 py-3 rounded-xl bg-surface-inset border border-edge shrink-0">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle">
                      {cs.metricLabel}
                    </div>
                    <div className="text-lg font-mono font-bold text-accent-ink tabular-nums mt-0.5">
                      {cs.metricValue}
                    </div>
                  </div>
                </div>

                {/* Metadata row & expand toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-edge-subtle">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-ink-muted">
                    {cs.tags.map((tag, tIdx) => (
                      <React.Fragment key={tag}>
                        <span>{tag}</span>
                        {tIdx < cs.tags.length - 1 && (
                          <span className="text-edge-strong">&bull;</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {deep?.repoHref && (
                      <a
                        href={deep.repoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Github className="w-3.5 h-3.5 text-ink-muted" />
                        <span>Repo</span>
                      </a>
                    )}
                    {deep?.liveHref && (
                      <a
                        href={deep.liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Open Live</span>
                        <ExternalLink className="w-3.5 h-3.5 text-accent-ink" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleExpand(cs.id)}
                      aria-expanded={isOpen}
                      className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{isOpen ? 'Hide Notes' : 'Engineering Notes'}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-accent-ink" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-accent-ink" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded Engineering Breakdown */}
              {isOpen && (
                <div className="px-6 py-5 bg-surface-inset border-t border-edge space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle font-semibold">
                        Problem
                      </div>
                      <p className="text-xs font-sans text-ink-body leading-relaxed">
                        {deep?.problem || cs.description}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle font-semibold">
                        Approach
                      </div>
                      <p className="text-xs font-sans text-ink-body leading-relaxed">
                        {deep?.approach || cs.impactText}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-ink-subtle font-semibold flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-accent-ink" />
                        <span>Measured Outcome</span>
                      </div>
                      <p className="text-xs font-sans text-ink-body leading-relaxed">
                        {cs.impactText}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-edge">
                    <div className="flex items-center gap-2 text-xs font-mono text-ink-body overflow-x-auto">
                      <Sigma className="w-4 h-4 text-accent-ink shrink-0" />
                      <span className="text-ink font-semibold whitespace-nowrap">
                        {cs.formula}
                      </span>
                    </div>
                    {deep?.deliverable && (
                      <span className="text-xs font-mono text-ink-muted shrink-0">
                        Deliverable: <strong className="text-ink">{deep.deliverable}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom CTA */}
      <section className="p-6 sm:p-8 rounded-2xl border border-emerald-700/40 dark:border-emerald-500/35 bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-mono font-bold text-ink">
            Need a similar system built or audited?
          </h2>
          <p className="text-xs sm:text-sm font-sans text-ink-muted">
            Submit a brief with no sign-in required or jump straight into a Google Meet or Chat thread.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenHire && (
            <button
              type="button"
              onClick={() => onOpenHire('contract')}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Discuss a Project</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('resume')}
              className="px-4 py-2.5 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge text-ink text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              View CV &amp; Resume
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
