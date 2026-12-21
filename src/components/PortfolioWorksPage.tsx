import React, { useState } from 'react';
import { isSafeGithubPagesUrl, isSafeGithubUrl } from '../utils/urlSafety';
import {
  ExternalLink,
  Sparkles,
  Code2,
  Globe,
  Layers,
  Cpu,
  Monitor,
  Maximize2,
  X,
  Play,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  ChevronRight,
  Filter,
  BarChart2,
  Box,
  Github,
  LayoutGrid,
  List,
  Grid3X3,
  Flame,
  Activity,
  Building2,
  Music2,
  BookOpen,
  Compass,
  Calculator,
  UserCheck,
  HeartPulse,
} from 'lucide-react';
import { JekyllTheme } from '../types';
import { GithubContributionsHeatmap } from './GithubContributionsHeatmap';
import { GitHubActivityWidget } from './GitHubActivityWidget';

interface PortfolioWorksPageProps {
  currentTheme: JekyllTheme;
  onOpenTerminal: () => void;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: 'aistudio' | 'web' | 'systems';
  categoryLabel: string;
  description: string;
  detailedSpecs: string[];
  technologies: string[];
  url: string;
  fullscreenUrl?: string;
  repoUrl?: string;
  previewImageUrl?: string;
  featured?: boolean;
  badge?: string;
  metrics?: {
    label: string;
    value: string;
  };
}

export const portfolioProjects: PortfolioProject[] = [
  {
    id: 'pull-house-heat-to-pool',
    title: 'Pull House Heat to Pool | ThermalCore v5.0 Heat Recovery Suite',
    category: 'systems',
    categoryLabel: 'Thermal Engineering & Energy Recovery',
    description: 'Sub-ambient liquid heat exchange & atmospheric evaporation suite for total home-pool thermal equilibrium. Uses titanium shell-and-tube heat exchangers and variable-speed pumps to recover waste AC condenser heat directly to pool water.',
    detailedSpecs: [
      'Interactive 5-stage pad hardware sequence schematic (Pump, Filter, Titanium HX, Salt Cell, 3-Way Valve).',
      'Dynamic ROI Engine calculating real-time AC efficiency gains (+34.2% COP) and natural gas heating displacement ($340+/mo).',
      'Calculus core deriving Log Mean Temperature Difference (LMTD), Fourier Conduction, and Evaporative Mass Transfer.',
      'Live COP comparison curves contrasting water-cooled sub-ambient heat exchange against standard air condensers.',
    ],
    technologies: ['HTML5', 'Tailwind CSS', 'Chart.js', 'Thermodynamic Calculus', 'Fira Code'],
    url: './pull-house-heat-to-pool.html',
    fullscreenUrl: './pull-house-heat-to-pool.html',
    repoUrl: 'https://github.com/Nate-Mina/HOUSE-to-POOL-heat',
    featured: true,
    badge: 'Thermal Core',
    metrics: {
      label: 'COP Efficiency Gain',
      value: '+34.2% Saved',
    },
  },
  {
    id: 'vitalstats-clinical-portal',
    title: 'VitalStats | Clinical Supplement Analytics & Synthesis Portal',
    category: 'systems',
    categoryLabel: 'Clinical & Analytics Portal',
    description: 'Epidemiological surveillance & systematic research portal integrating CDC NHANES data with RCT meta-analyses to evaluate supplement efficacy, endocrine pathways, microvascular mechanisms, and safety audit protocols.',
    detailedSpecs: [
      'Interactive Clinical Evidence Database with dynamic filtering across 15+ evidence-graded compound matrices.',
      'Personalized Assessment Wizard calculating evidence-backed protocols, dosage targets, and contraindication flags.',
      'CDC NHANES top 10 motivation surveillance charts disaggregated by age and sex cohort.',
      'Includes Athletic Performance & Muscle Growth analysis, ED & Androgen synthesis tables, and Microvascular Sentinel models.',
    ],
    technologies: ['HTML5', 'Tailwind CSS', 'Chart.js', 'JavaScript ES6+', 'Epidemiological Models'],
    url: './supplement_portal.html',
    fullscreenUrl: './supplement_portal.html',
    featured: true,
    badge: 'Clinical Portal',
    metrics: {
      label: 'Evidence Matrix',
      value: 'v4.2 Clinical',
    },
  },
  {
    id: 'dominnately-health',
    title: 'Dom-I-Nately Health: Clinical Male Wellness & Health Informatics',
    category: 'systems',
    categoryLabel: 'Clinical Health Informatics',
    description: 'Clinical male wellness & evidence-based health informatics platform analyzing erectile dysfunction science, testosterone modulation, hypertrophy protocols, and supplement safety.',
    detailedSpecs: [
      'Evidence-based male wellness modules covering erectile dysfunction science and testosterone modulation.',
      'Structured hypertrophy protocols and clinical supplement safety reference workflows.',
      'Responsive dark/light interface deployed live on GitHub Pages at nate-mina.github.io/Health.',
      'Source code and updates hosted openly on GitHub (Nate-Mina/Health).',
    ],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'GitHub Pages', 'Health Informatics'],
    url: 'https://nate-mina.github.io/Health/',
    fullscreenUrl: 'https://nate-mina.github.io/Health/',
    repoUrl: 'https://github.com/Nate-Mina/Health',
    featured: true,
    badge: 'Health Portal',
    metrics: {
      label: 'Platform & Host',
      value: 'GitHub Pages',
    },
  },
  {
    id: 'clarkandwolcott-net',
    title: 'Clark & Wolcott Masonry and Construction (clarkandwolcott.net)',
    category: 'web',
    categoryLabel: 'Websites Created',
    description: 'Official web platform created for Clark & Wolcott Masonry and Construction, a Rochester & Finger Lakes contractor with 35+ years of craftsmanship specializing in commercial and residential masonry, historic restoration, remodeling, chimney repair, and custom stonework.',
    detailedSpecs: [
      'Designed and launched custom web presence highlighting 35+ years of masonry craftsmanship and historic restoration expertise.',
      'Showcases commercial & residential masonry portfolios, chimney repair, basement waterproofing, and decorative stone/brickwork.',
      'Optimized responsive mobile-friendly layout with direct customer contact routing and project quote requests.',
      'Features comprehensive service breakdowns and local Rochester/Lima, NY regional business details.',
    ],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Responsive UI', 'SEO Optimization'],
    url: 'https://www.clarkandwolcott.net',
    featured: true,
    badge: 'Website Created',
    metrics: {
      label: 'Craftsmanship',
      value: '35+ Yrs Experience',
    },
  },
  {
    id: 'purecomp-net',
    title: 'Pure Computers Official Portal (PureComp.Net)',
    category: 'web',
    categoryLabel: 'Business Web Portal',
    description: 'Official digital platform for Pure Computers, serving Rochester & Pittsford, NY with custom hardware configuration, liquid cooling engineering, and IT service dispatch.',
    detailedSpecs: [
      'Comprehensive computer build configurator and IT service request workflows.',
      'Optimized for lightning-fast asset loading and clear service navigation.',
      'Direct integration with client support, ticketing, and hardware diagnostics.',
    ],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Microsoft 365 Integration'],
    url: 'https://www.PureComp.Net',
    featured: true,
    badge: 'Live Portal',
    metrics: {
      label: 'Client Satisfaction',
      value: '100% Uptime',
    },
  },
  {
    id: 'dominnately-music-site',
    title: 'DomInNATEly Music & Audio Portfolio (nate-mina.github.io/DomInNATEly)',
    category: 'web',
    categoryLabel: 'Music & Audio Portfolio',
    description: 'Official music and sound design portfolio for Nathaniel Mina (@DomInNATEly). Features original electronic compositions, drift phonk releases, ambient soundscapes, synthesizer sound lab, and continuous streaming discography.',
    detailedSpecs: [
      'Interactive discography showcase presenting original releases, productions, and audio streams.',
      'Hosted on GitHub Pages with responsive dark aesthetic and sound lab aesthetics.',
      'Integrated links to YouTube channel podcasts, TikTok sound bites, and complete continuous mixes.',
    ],
    technologies: ['GitHub Pages', 'Web Audio', 'HTML5/CSS3', 'Sound Design', 'Responsive UI'],
    url: 'https://nate-mina.github.io/DomInNATEly/',
    fullscreenUrl: 'https://nate-mina.github.io/DomInNATEly/',
    repoUrl: 'https://github.com/Nate-Mina/DomInNATEly',
    featured: true,
    badge: 'Music Portfolio',
    metrics: {
      label: 'Audio Discography',
      value: 'Original Works',
    },
  },
  {
    id: 'polymath-engineering-hub',
    title: 'Polymath: Systems, Engineering & Creative Architecture (nate-mina.github.io/Polymath)',
    category: 'web',
    categoryLabel: 'Live Web & Systems Portal',
    description: 'Official interactive Polymath web platform deployed on GitHub Pages by Nathaniel Mina. Features live interactive demonstrations, systems architecture blueprints, thermodynamic energy equations, and creative multimedia orchestration.',
    detailedSpecs: [
      'Live deployed web application hosted on GitHub Pages at nate-mina.github.io/Polymath.',
      'Demonstrates full-stack engineering with modern React, TypeScript, and responsive interactive interfaces.',
      'Bridges physical engineering (thermodynamics, hardware architecture) with modern software orchestration and AI integration.',
      'Includes direct link to inspect open-source code and commit history on GitHub (Nate-Mina/Polymath).',
    ],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'GitHub Pages', 'Systems Architecture', 'Python'],
    url: 'https://nate-mina.github.io/Polymath/',
    fullscreenUrl: 'https://nate-mina.github.io/Polymath/',
    repoUrl: 'https://github.com/Nate-Mina/Polymath',
    featured: true,
    badge: 'Live Portal & App',
    metrics: {
      label: 'Platform & Host',
      value: 'GitHub Pages',
    },
  },
  {
    id: 'polymath-odds',
    title: 'Odds of Being a Polymath — The Polymath Codex',
    category: 'web',
    categoryLabel: 'Interactive Educational Site',
    description: 'An interactive educational website exploring polymathy: what it means to master multiple disciplines, how rare it may be (estimated 0.001%–0.01%), and how historical barriers have affected who is recognized.',
    detailedSpecs: [
      'Interactive Rarity Simulator examining cognitive bandwidth, paradoxical personality traits, and specialization trade-offs.',
      'Deep breakdown of depth over dabbling, cross-domain synthesis, and polymath vs. multipotentialite traits across 3+ domains.',
      'Dedicated analysis of female polymath rarity (~1 in 20,000+), institutional gatekeeping, the Matilda Effect, and single-label reduction.',
      'Historical profiles spotlighting Hypatia of Alexandria, Hildegard of Bingen, Maria Sibylla Merian, Émilie du Châtelet, and Mary Somerville.',
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'GitHub Pages', 'Interactive Simulation'],
    url: 'https://nate-mina.github.io/Polymath-Odds/',
    fullscreenUrl: 'https://nate-mina.github.io/Polymath-Odds/',
    repoUrl: 'https://github.com/Nate-Mina/Polymath-Odds',
    featured: true,
    badge: 'Polymath Codex',
    metrics: {
      label: 'Est. Modern Rate',
      value: '0.001%–0.01%',
    },
  },
  {
    id: 'the-system-and-the-soul-book',
    title: 'The System & The Soul — Book About Elon Musk (nate-mina.github.io/E.MUSK-AUTOBIO-PARODY)',
    category: 'web',
    categoryLabel: 'Interactive Book & Publication',
    description: 'Interactive web book and autobiographical parody examining Elon Musk through a first-principles systems engineering, aerospace/hardware ambition, and philosophical lens.',
    detailedSpecs: [
      'Full interactive web edition published on GitHub Pages at nate-mina.github.io/E.MUSK-AUTOBIO-PARODY.',
      'Blends first-principles systems thinking, deterministic physics, and sharp autobiographical parody exploring Elon Musk.',
      'Supports direct full-page launch or embedded interactive reader preview directly inside Portfolio Works.',
    ],
    technologies: ['GitHub Pages', 'HTML5', 'CSS3', 'Interactive Writing', 'Systems Philosophy'],
    url: 'https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/',
    fullscreenUrl: 'https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/',
    repoUrl: 'https://github.com/Nate-Mina/E.MUSK-AUTOBIO-PARODY',
    featured: true,
    badge: 'Book · Elon Musk',
    metrics: {
      label: 'Publication Type',
      value: 'Web Book',
    },
  },
  {
    id: 'portfolio-cv-hub',
    title: 'Portfolio, Link-in-Bio & Interactive CV Platform (nate-mina.github.io/Portfolio-CV)',
    category: 'web',
    categoryLabel: 'Full-Stack Portfolio & AI Hub',
    description: 'Jekyll-inspired interactive Link-in-Bio, Engineering Portfolio, Music Gallery with mini-player, Pure Computers Portal, Case Studies, and Voice/Text Gemini AI Assistant built by Nathaniel Mina.',
    detailedSpecs: [
      '8 light & dark Jekyll themes (Midnight, Dracula, Chirpy, Cayman, Hacker, Daylight Slate, Warm Sandstone, Nordic Mist) with installable PWA support.',
      'Real-time GitHub Activity telemetry, contributions calendar, Grid/List/Icons portfolio views, and Google Meet/Chat intake workflows.',
      'Integrated Gemini Live audio & text assistant with Pure Computers technical diagnostics.',
    ],
    technologies: ['React 19', 'TypeScript', 'Express', 'Tailwind CSS', 'Gemini API', 'Firebase'],
    url: 'https://nate-mina.github.io/Portfolio-CV/',
    fullscreenUrl: 'https://nate-mina.github.io/Portfolio-CV/',
    repoUrl: 'https://github.com/Nate-Mina/Portfolio-CV',
    featured: true,
    badge: 'Flagship Hub',
    metrics: {
      label: 'Architecture',
      value: 'Full-Stack SPA',
    },
  },
];

type PortfolioViewMode = 'grid' | 'list' | 'icons';

function getProjectIcon(project: PortfolioProject) {
  switch (project.id) {
    case 'pull-house-heat-to-pool':
      return { Icon: Flame, colorClass: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/30' };
    case 'vitalstats-clinical-portal':
      return { Icon: Activity, colorClass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
    case 'dominnately-health':
      return { Icon: HeartPulse, colorClass: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/30' };
    case 'clarkandwolcott-net':
      return { Icon: Building2, colorClass: 'text-orange-700 dark:text-orange-400 bg-orange-500/10 border-orange-500/30' };
    case 'purecomp-net':
      return { Icon: Cpu, colorClass: 'text-sky-700 dark:text-sky-400 bg-sky-500/10 border-sky-500/30' };
    case 'dominnately-music-site':
      return { Icon: Music2, colorClass: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/30' };
    case 'polymath-engineering-hub':
      return { Icon: Compass, colorClass: 'text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/30' };
    case 'polymath-odds':
      return { Icon: Calculator, colorClass: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30' };
    case 'the-system-and-the-soul-book':
      return { Icon: BookOpen, colorClass: 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/30' };
    case 'portfolio-cv-hub':
      return { Icon: UserCheck, colorClass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
    default:
      return { Icon: Globe, colorClass: 'text-accent-ink bg-accent-soft border-edge-strong' };
  }
}

function canPreviewProject(project: PortfolioProject): boolean {
  return (
    project.category === 'aistudio' ||
    project.url.endsWith('.html') ||
    project.id === 'vitalstats-clinical-portal' ||
    isSafeGithubPagesUrl(project.url)
  );
}

export const PortfolioWorksPage: React.FC<PortfolioWorksPageProps> = ({ currentTheme }) => {
  const [filter, setFilter] = useState<'all' | 'web' | 'systems'>('all');
  const [viewMode, setViewMode] = useState<PortfolioViewMode>(() => {
    try {
      const saved = localStorage.getItem('nate_portfolio_view_mode');
      if (saved === 'grid' || saved === 'list' || saved === 'icons') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'grid';
  });
  const [activeIframeApp, setActiveIframeApp] = useState<PortfolioProject | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleChangeViewMode = (mode: PortfolioViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('nate_portfolio_view_mode', mode);
    } catch {
      // Ignore storage errors
    }
  };

  const filteredProjects = portfolioProjects.filter((p) => {
    if (filter === 'all') return true;
    return p.category === filter;
  });

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Banner */}
      <div className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4`}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-edge pb-4">
          <div className="space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-wider text-accent-ink font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Interactive App Deployments &amp; Portfolio</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-mono font-bold text-ink tracking-tight">
              Portfolio &amp; Deployed Works
            </h1>
          </div>

          {/* Category Filter Bar + View Switcher */}
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <div className="flex items-center gap-1.5 bg-surface-inset p-1.5 rounded-xl border border-edge overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  { id: 'all', label: `All (${portfolioProjects.length})` },
                  {
                    id: 'web',
                    label: `Web Portals (${portfolioProjects.filter((p) => p.category === 'web').length})`,
                  },
                  {
                    id: 'systems',
                    label: `Systems Tools (${portfolioProjects.filter((p) => p.category === 'systems').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white font-bold'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-hover/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Portfolio layout view"
              className="flex items-center gap-1 bg-surface-inset p-1.5 rounded-xl border border-edge shrink-0"
            >
              {(
                [
                  { id: 'grid', label: 'Grid', Icon: LayoutGrid },
                  { id: 'list', label: 'List', Icon: List },
                  { id: 'icons', label: 'Icons', Icon: Grid3X3 },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isActive = viewMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleChangeViewMode(id)}
                    aria-pressed={isActive}
                    title={`${label} view`}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-700 dark:bg-emerald-600 text-white font-bold'
                        : 'text-ink-muted hover:text-ink hover:bg-surface-hover/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm font-sans text-ink-body leading-relaxed max-w-3xl">
          Live web applications, AI Studio deployments, interactive systems tools, and enterprise portals engineered by Nathaniel Mina and Pure Computers. Switch between Grid, List, or Icons view to browse and launch projects directly.
        </p>
      </div>

      {/* Grid View (Full Details) */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className={`p-6 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-4 flex flex-col justify-between hover:border-edge-strong transition-colors group`}
            >
              <div className="space-y-3">
                {/* Top Meta Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="uppercase tracking-wider text-accent-ink font-semibold">
                    {project.categoryLabel}
                  </span>
                  {project.badge && (
                    <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400 font-semibold">
                      {project.badge}
                    </span>
                  )}
                </div>

                {/* Title & Metrics Callout */}
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-mono font-bold text-ink group-hover:text-accent-ink transition-colors">
                    {project.title}
                  </h2>
                  {project.metrics && (
                    <div className="shrink-0 px-2.5 py-1.5 rounded-lg bg-surface-inset border border-edge text-right">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                        {project.metrics.label}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-accent-ink tabular-nums">
                        {project.metrics.value}
                      </div>
                    </div>
                  )}
                </div>

                {project.previewImageUrl && (
                  <div className="rounded-xl overflow-hidden border border-edge bg-surface-inset">
                    <img
                      src={project.previewImageUrl}
                      alt={`${project.title} preview`}
                      className="w-full h-40 object-cover"
                      loading="lazy"
                    />
                  </div>
                )}

                <p className="text-xs sm:text-sm font-sans text-ink-body leading-relaxed">
                  {project.description}
                </p>

                {/* Detailed Specs list */}
                <div className="p-3.5 rounded-xl bg-surface-inset border border-edge space-y-1.5">
                  <div className="text-[10px] font-mono text-ink-subtle uppercase tracking-wider font-bold">
                    Key Technical Specifications
                  </div>
                  <ul className="space-y-1">
                    {project.detailedSpecs.map((spec, sIdx) => (
                      <li key={sIdx} className="text-[11px] sm:text-xs font-sans text-ink-body flex items-start gap-1.5">
                        <ChevronRight className="w-3.5 h-3.5 text-accent-ink shrink-0 mt-0.5" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Technologies inline list */}
                <div className="text-[11px] font-mono text-ink-muted pt-0.5">
                  {project.technologies.join(' · ')}
                </div>
              </div>

              {/* Actions Bar */}
              <div className="border-t border-edge pt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyLink(project.url, project.id)}
                  className="flex items-center gap-1.5 text-xs font-mono text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  title="Copy Direct Link"
                >
                  {copiedId === project.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-accent-ink" />
                      <span className="text-accent-ink">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {canPreviewProject(project) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIframeLoaded(false);
                        setActiveIframeApp(project);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-accent-ink text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  )}

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover text-ink border border-edge text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                      title="View Source Repository on GitHub"
                    >
                      <Github className="w-3.5 h-3.5 text-ink-muted" />
                      <span>Repo</span>
                    </a>
                  )}

                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                  >
                    {isSafeGithubUrl(project.url) ? (
                      <>
                        <Github className="w-3.5 h-3.5" />
                        <span>GitHub</span>
                      </>
                    ) : (
                      <>
                        <span>{project.url.startsWith('#') ? 'Open Tool' : 'Launch'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </>
                    )}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View (Compact Scannable Rows) */}
      {viewMode === 'list' && (
        <div className="space-y-3">
          {filteredProjects.map((project) => {
            const { Icon, colorClass } = getProjectIcon(project);
            return (
              <div
                key={project.id}
                className={`p-4 sm:p-5 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} hover:border-edge-strong transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${colorClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <h2 className="text-sm sm:text-base font-mono font-bold text-ink">
                        {project.title}
                      </h2>
                      {project.metrics && (
                        <span className="text-[11px] font-mono font-semibold text-accent-ink tabular-nums">
                          {project.metrics.value}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-ink-subtle flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="uppercase tracking-wider text-sky-700 dark:text-sky-400 font-semibold">
                        {project.categoryLabel}
                      </span>
                      <span>&bull;</span>
                      <span>{project.technologies.slice(0, 4).join(' · ')}</span>
                    </div>
                    <p className="text-xs font-sans text-ink-body line-clamp-2 leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(project.url, project.id)}
                    className="p-2 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink transition-colors cursor-pointer"
                    title="Copy Direct Link"
                    aria-label={`Copy link for ${project.title}`}
                  >
                    {copiedId === project.id ? (
                      <Check className="w-3.5 h-3.5 text-accent-ink" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {canPreviewProject(project) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIframeLoaded(false);
                        setActiveIframeApp(project);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-accent-ink text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  )}

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover text-ink border border-edge text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                      title="View Source Repository on GitHub"
                    >
                      <Github className="w-3.5 h-3.5 text-ink-muted" />
                      <span>Repo</span>
                    </a>
                  )}

                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <span>{project.url.startsWith('#') ? 'Open' : 'Launch'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Icons View (App Launcher Grid) */}
      {viewMode === 'icons' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProjects.map((project) => {
            const { Icon, colorClass } = getProjectIcon(project);
            const shortTitle = project.title.split(' (')[0].split(' | ')[0].split(' — ')[0];
            return (
              <div
                key={project.id}
                className={`p-4 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} hover:border-edge-strong transition-colors flex flex-col items-center text-center justify-between gap-3 group`}
              >
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center gap-2.5 w-full"
                  title={project.title}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center transition-transform group-hover:scale-105 ${colorClass}`}
                  >
                    <Icon className="w-7 h-7" />
                  </div>
                  <div className="space-y-1 w-full">
                    <h2 className="text-xs sm:text-sm font-mono font-bold text-ink group-hover:text-accent-ink transition-colors line-clamp-2 leading-snug">
                      {shortTitle}
                    </h2>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle truncate">
                      {project.badge || project.categoryLabel}
                    </div>
                  </div>
                </a>

                <div className="flex items-center justify-center gap-1.5 w-full pt-2 border-t border-edge">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(project.url, project.id)}
                    className="p-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink transition-colors cursor-pointer"
                    title="Copy Direct Link"
                    aria-label={`Copy link for ${project.title}`}
                  >
                    {copiedId === project.id ? (
                      <Check className="w-3.5 h-3.5 text-accent-ink" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {canPreviewProject(project) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIframeLoaded(false);
                        setActiveIframeApp(project);
                      }}
                      className="p-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-accent-ink transition-colors cursor-pointer"
                      title="Embedded Preview"
                      aria-label={`Preview ${project.title}`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-ink-muted hover:text-ink transition-colors"
                      title="GitHub Repository"
                      aria-label={`GitHub repository for ${project.title}`}
                    >
                      <Github className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors"
                    title="Launch Project"
                    aria-label={`Launch ${project.title}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live GitHub Activity Widget */}
      <div className="pt-2">
        <GitHubActivityWidget currentTheme={currentTheme} />
      </div>

      {/* GitHub Contributions Heatmap */}
      <div>
        <GithubContributionsHeatmap currentTheme={currentTheme} />
      </div>

      {/* Embedded App Preview Modal */}
      {activeIframeApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[85vh] bg-surface border border-edge-strong rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-4 py-3 bg-surface-inset border-b border-edge flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Monitor className="w-4 h-4 text-accent-ink shrink-0" />
                <h3 className="text-sm font-mono font-bold text-ink truncate">
                  {activeIframeApp.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeIframeApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-edge text-ink text-xs font-mono flex items-center gap-1 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open in New Tab</span>
                </a>

                <button
                  type="button"
                  onClick={() => setActiveIframeApp(null)}
                  className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-edge text-ink cursor-pointer transition-colors"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body / Iframe Container */}
            <div className="flex-1 bg-canvas relative flex flex-col">
              <div className="px-4 py-2 bg-surface border-b border-edge flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
                <span>
                  {iframeLoaded
                    ? 'Embedded live preview active. Some third-party sites restrict interactive frames.'
                    : 'Loading embedded preview... If the frame stays blank due to host security headers, open it directly.'}
                </span>
                <a
                  href={activeIframeApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-ink hover:underline font-bold flex items-center gap-1"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <iframe
                src={activeIframeApp.url}
                title={activeIframeApp.title}
                onLoad={() => setIframeLoaded(true)}
                className="w-full flex-1 border-none bg-surface"
                allow="camera; microphone; geolocation; clipboard-write"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
