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
  FileText,
  Award,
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

const CAREER_CREDENTIALS = [
  {
    role: 'CEO & Founder',
    period: '2018–Present',
    organization: 'Pure Computers',
    orgUrl: 'https://www.PureComp.Net',
    scope:
      'Directing strategic architecture, heterogeneous workstation design, enterprise infrastructure, applied AI pipelines, diagnostics, and client advisory.',
  },
  {
    role: 'Network Administrator',
    period: '2012–2017',
    organization: 'Waveguide Communications',
    scope:
      'Spearheaded multidisciplinary deployment teams executing CAT7 structured cabling, optical fiber fusion splicing, POS topologies, digital signage, and Mac mini fleets across 5,000+ cabins.',
  },
  {
    role: 'Customer Service Representative',
    period: '2018–2021',
    organization: 'ADT LLC',
    scope:
      'Executed high-consequence incident triage and stakeholder resolution in mission-critical operations, transitioning seamlessly to distributed remote workflows during COVID-19.',
  },
  {
    role: 'B.S. Mechanical Engineering',
    period: '2007–2012',
    organization: 'Rochester Institute of Technology (RIT)',
    scope:
      'Foundational continuum mechanics, heat transfer, and design methodology augmented by interdisciplinary inquiry and Coursera certifications.',
  },
];

const COMPUTE_THERMAL_AGENDA = [
  'Architecting heterogeneous workstations and server nodes calibrated for stochastic simulation, rendering, and tensor workloads',
  'Multi-GPU PCIe/NVLink compatibility synthesis, transient power-envelope budgeting, and conjugate thermal management',
  'Closed-loop liquid-cooling topologies, hydraulic impedance validation, and convective/conductive heat-transfer modeling',
  'Component-level fault isolation, board-level remediation, non-destructive data recovery, and digital forensics',
  'Telemetry-driven characterization, burn-in stress regimes, and auditable standard operating procedures',
];

const INFRA_CYBERNETICS_AGENDA = [
  {
    text: 'Enterprise, datacenter-adjacent, and maritime network synthesis across high-density multi-cabin installations',
  },
  {
    text: 'Optical-backbone planning, fusion-splice QA coordination, and fault-tolerant Layer 2/3 segmentation',
  },
  {
    text: 'Cross-stack root-cause analysis spanning silicon, hypervisors, kernels, and routed overlays',
  },
  {
    text: 'Microsoft Power Automate orchestration, schema-validated API bridges, and deterministic ingestion state machines',
  },
  {
    text: 'Sovereign/local LLM deployment, adversarial hardening, and human-in-the-loop governance',
  },
  {
    label: 'Computer Vision Behavioral Detection Framework',
    text: 'Spatiotemporal tracking and multi-stream heuristics engineered for retail shrinkage mitigation',
  },
  {
    label: 'ThermalCore',
    text: 'Exergy-conscious liquid-to-liquid heat-recovery apparatus coupling vapor-compression HVAC rejection with hydronic pool conditioning',
  },
];

const TECHNICAL_APPARATUS = [
  {
    domain: 'Languages & Scripting',
    detail: 'TypeScript, JavaScript, Python (pip, venv, uv, Anaconda/Miniconda, JupyterLab), HTML5, CSS3, POSIX Bash, PowerShell',
  },
  {
    domain: 'Frameworks, Virtualization & Runtime',
    detail: 'React, Vite, Angular, OCI/Docker containers, Hyper-V, VirtualBox, Linux',
  },
  {
    domain: 'CAD, CAE & Thermo-Mechanics',
    detail: 'SolidWorks, AutoCAD, finite-element analysis (FEA) workflows, thermal-fluid network modeling',
  },
  {
    domain: 'AI & Workflow Automation',
    detail: 'OpenAI APIs, quantized/local LLM toolchains, structured prompting, Microsoft Power Automate, ETL/ELT synthesis',
  },
  {
    domain: 'Organizational & Analytical Methods',
    detail: 'Portfolio governance, technical stakeholder translation, epistemic risk framing, 5 Whys causal trees, value-stream mapping',
  },
];

const SELECTED_DEPLOYMENTS = [
  {
    artifact: 'Interactive Portfolio / CV',
    artifactUrl: 'https://nate-mina.github.io/Portfolio-CV/#portfolio',
    scope: 'React/TypeScript curriculum vitae, telemetry index, and longitudinal case archive',
    links: [
      { label: 'Portal', url: 'https://nate-mina.github.io/Portfolio-CV/#portfolio' },
      { label: 'Repository', url: 'https://github.com/Nate-Mina/Portfolio-CV' },
    ],
  },
  {
    artifact: 'ThermalCore v5.0',
    artifactUrl: 'https://nate-mina.github.io/Portfolio-CV/pull-house-heat-to-pool.html',
    scope: 'Coupled HVAC heat-rejection, enthalpy recovery, and evaporation simulator',
    links: [{ label: 'Simulation', url: 'https://nate-mina.github.io/Portfolio-CV/pull-house-heat-to-pool.html' }],
  },
  {
    artifact: 'VitalStats Clinical Supplement Matrix',
    artifactUrl: 'https://nate-mina.github.io/Portfolio-CV/supplement_portal.html',
    scope: 'Evidence-indexed pharmacological and nutraceutical synthesis portal',
    links: [{ label: 'Matrix', url: 'https://nate-mina.github.io/Portfolio-CV/supplement_portal.html' }],
  },
  {
    artifact: 'Custom Deep-Learning Workstation',
    artifactUrl: 'https://nate-mina.github.io/Portfolio-CV/#cases',
    scope: 'Liquid-cooled, multi-GPU compute dossier and thermal-acoustic trade study',
    links: [{ label: 'Dossiers', url: 'https://nate-mina.github.io/Portfolio-CV/#cases' }],
  },
  {
    artifact: 'AI-Driven Customer Ingest Pipeline',
    artifactUrl: 'https://nate-mina.github.io/Portfolio-CV/#cases',
    scope: 'Probabilistic classification, provenance logging, and deterministic dispatch architecture',
    links: [{ label: 'Dossiers', url: 'https://nate-mina.github.io/Portfolio-CV/#cases' }],
  },
];

const PINNED_REPOSITORIES = [
  {
    name: 'Portfolio-CV',
    language: 'TypeScript',
    url: 'https://github.com/Nate-Mina/Portfolio-CV',
    summary: 'Interactive curriculum vitae, canonical link graph, and engineering monograph hub',
  },
  {
    name: 'DomInNATEly',
    language: 'TypeScript',
    url: 'https://github.com/Nate-Mina/DomInNATEly',
    summary: 'Discography archive, acoustic experiments, and multimedia publishing platform',
  },
  {
    name: 'Polymath',
    language: 'TypeScript',
    url: 'https://github.com/Nate-Mina/Polymath',
    summary:
      'Psychometrically calibrated diagnostic instrument probing cross-domain analytical transfer across 15 STEM curricula and 5 classical humanities',
  },
  {
    name: 'Polymath-Odds',
    language: 'HTML',
    url: 'https://github.com/Nate-Mina/Polymath-Odds',
    summary:
      'Quantitative and historiographical exposition on polymathic rarity, selection bias, and institutional recognition lag',
  },
];

const POLYMATHIC_PRAXIS = [
  {
    title: 'Mathematical Physics & Constitutional Design',
    body: "Sustained engagement with quantum formalism, special relativity, harmonic/Fourier analysis, and Stokes' theorem; authored a formal institutional white paper proposing a Tri-Presidential System integrating executive collegiality with an explicit plebiscitary veto.",
  },
  {
    title: 'Controlled-Environment Botany',
    body: 'Vegetative propagation via Malus air layering and adventitious rooting, paired with Nutrient Film Technique (NFT) hydroponic manifolds for closed-loop cultivation.',
  },
  {
    title: 'Sonic Composition & Poetics (@DomInNATEly)',
    body: 'Multi-timbral production traversing alternative metal, rap-rock, Midwest emo, neo-soul, hard rock, hip-hop, and indie rock (drawing timbre and structural lineage from 10 Years, Weedeater, Electric Wizard, Death Cab for Cutie, and Ren).',
  },
  {
    title: 'Somatic Discipline, Athletics & Culture',
    body: 'Hypertrophy training, combative arts, and tennis; longitudinal patronage of the Buffalo Bills, Buffalo Sabres, and Pittsburgh Steelers; Genesee River ambulation, cue sports, live festivals, and multi-display simulation rigs.',
  },
  {
    title: 'Lineage & Memorial',
    body: 'Parents Kathie Joy Eberhardt & Karmy Ramses Mina; siblings Rebecca Mina, Susan Mina, Jennifer Moorhead, and David Mina; daughter Julliana Mina. In enduring memory of Leonidas, whose vigilance altered my trajectory.',
  },
];

const DIGITAL_FOOTPRINT_LINKS = [
  { label: 'GitHub', sub: 'Nate-Mina', url: 'https://github.com/Nate-Mina' },
  { label: 'LinkedIn', sub: 'in/DomInNATEly', url: 'https://www.linkedin.com/in/DomInNATEly' },
  { label: 'Pure Computers', sub: 'PureComp.Net', url: 'https://www.PureComp.Net' },
  { label: 'Portfolio / CV', sub: 'nate-mina.github.io', url: 'https://nate-mina.github.io/Portfolio-CV' },
  { label: 'Music Portfolio', sub: 'DomInNATEly', url: 'https://nate-mina.github.io/DomInNATEly' },
  { label: 'Beacons', sub: 'p_c/aboutme', url: 'https://beacons.ai/p_c/aboutme' },
  { label: 'YouTube', sub: '@DomInNATEly', url: 'https://www.youtube.com/@DomInNATEly' },
  { label: 'TikTok', sub: '@DomInNATEly', url: 'https://www.tiktok.com/@DomInNATEly' },
  { label: 'Instagram', sub: '@DomInNATEly', url: 'https://www.instagram.com/@DomInNATEly' },
  { label: 'Threads', sub: '@DomInNATEly', url: 'https://www.threads.net/@DomInNATEly' },
  { label: 'Facebook', sub: 'NateMina', url: 'https://www.facebook.com/NateMina' },
  { label: 'FB Music', sub: '@DomInNATEly', url: 'https://www.facebook.com/DomInNATEly' },
  { label: 'Email', sub: 'nate@purecomp.onmicrosoft.com', url: 'mailto:nate@purecomp.onmicrosoft.com' },
];

export const AboutMePage: React.FC<AboutMePageProps> = ({
  currentTheme,
  onOpenTerminal,
  onOpenGallery,
  onNavigateTab,
}) => {
  const [viewMode, setViewMode] = useState<'simple' | 'autobiography'>('simple');
  const [currentPage, setCurrentPage] = useState<'both' | 1 | 2>('both');
  const [heroImgSrc, setHeroImgSrc] = useState<string>(
    'https://github.com/user-attachments/assets/356cea10-a442-4a97-8cf8-37e0a701736a'
  );

  const switchView = (mode: 'simple' | 'autobiography') => {
    setViewMode(mode);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (viewMode === 'simple') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Identity & Header Card */}
        <section
          className={`p-6 sm:p-8 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              {/* Clickable Portrait */}
              <button
                type="button"
                onClick={onOpenGallery}
                disabled={!onOpenGallery}
                className={`relative w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border border-edge-strong bg-surface-inset shrink-0 text-left ${
                  onOpenGallery ? 'cursor-pointer group' : 'cursor-default'
                }`}
                title={onOpenGallery ? 'Open photo gallery' : 'Dominate your fate'}
              >
                <img
                  src={heroImgSrc}
                  alt="Dominate your fate"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (heroImgSrc !== profileData.avatarUrl) {
                      setHeroImgSrc(profileData.avatarUrl);
                    } else {
                      handleImageError(e, 'MAIN.jpg');
                    }
                  }}
                />
                {onOpenGallery && (
                  <span className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Maximize2 className="w-5 h-5 text-white" />
                  </span>
                )}
              </button>

              <div className="space-y-2.5">
                <div className="text-xs font-mono text-ink-muted flex flex-wrap items-center gap-2">
                  <span>Personal Profile</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="text-accent-ink font-semibold">@DomInNATEly</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight text-balance">
                  Nathaniel (Nate) K. Mina
                </h1>

                <p className="text-sm sm:text-base font-semibold text-accent-ink">
                  CEO &amp; Mechanical Engineer
                </p>

                <p className="text-xs sm:text-sm text-ink-body leading-relaxed">
                  B.S. Mechanical Engineering (RIT) &amp; Coursera Certifications{' '}
                  <span aria-hidden="true">&middot;</span> Rochester, NY (Henrietta, Pittsford &amp; Charlotte)
                  <br />
                  Founder &amp; CEO of{' '}
                  <a
                    href="https://www.PureComp.Net"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent-ink hover:underline"
                  >
                    Pure Computers
                  </a>
                </p>

                <nav
                  aria-label="Primary profile links"
                  className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs font-mono font-semibold text-accent-ink"
                >
                  <a
                    href="https://nate-mina.github.io/Portfolio-CV"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline whitespace-nowrap"
                  >
                    Portfolio / CV
                  </a>
                  <span className="text-ink-subtle" aria-hidden="true">&middot;</span>
                  <a
                    href="https://github.com/Nate-Mina/Portfolio-CV"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline whitespace-nowrap"
                  >
                    Portfolio Source
                  </a>
                  <span className="text-ink-subtle" aria-hidden="true">&middot;</span>
                  <a
                    href="https://www.PureComp.Net"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline whitespace-nowrap"
                  >
                    Pure Computers
                  </a>
                  <span className="text-ink-subtle" aria-hidden="true">&middot;</span>
                  <a
                    href="https://nate-mina.github.io/DomInNATEly"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline whitespace-nowrap"
                  >
                    Music Portfolio
                  </a>
                </nav>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap sm:flex-nowrap md:flex-col gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => switchView('autobiography')}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Read Detailed Autobiography</span>
              </button>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('resume')}
                  className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-accent-ink shrink-0" />
                  <span>Open Full CV &amp; Resume</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Executive Overview */}
        <section className="space-y-4 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Executive Overview
          </h2>
          <div className="space-y-4 text-sm sm:text-base text-ink-body leading-relaxed">
            <p>
              Chief Executive Officer and mechanical engineer operating at the nexus of{' '}
              <strong className="text-ink font-semibold">
                bespoke compute architectures, enterprise infrastructure, applied machine intelligence,
                deterministic automation, and interdisciplinary R&amp;D
              </strong>
              . Holding a <strong className="text-ink font-semibold">B.S. in Mechanical Engineering from the Rochester Institute of Technology (RIT)</strong>{' '}
              complemented by interdisciplinary coursework and Coursera credentials, I synthesize
              first-principles thermodynamics, power-delivery constraints, network topology, and
              reproducible documentation into production-grade systems.
            </p>
            <p>
              As Founder and CEO of{' '}
              <a
                href="https://www.PureComp.Net"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent-ink hover:underline"
              >
                Pure Computers
              </a>
              , I advise organizations, research cohorts, and discerning clients on translating
              ambiguous operational specifications into resilient assets&mdash;prioritizing mean
              time between failures, total cost of ownership, serviceability,
              cryptographic/operational hygiene, and empirically verifiable throughput over ephemeral
              prototypes.
            </p>
          </div>
        </section>

        {/* Career & Credentials */}
        <section className="space-y-5 border-t border-edge pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Career &amp; Credentials
            </h2>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('resume')}
                className="text-xs font-mono font-semibold text-accent-ink hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View Full CV</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className={`rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} overflow-x-auto`}>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-edge text-xs font-mono text-ink-muted bg-surface-inset">
                  <th className="py-3 px-4 font-semibold">Role / Credential</th>
                  <th className="py-3 px-4 font-semibold">Organization</th>
                  <th className="py-3 px-4 font-semibold">Scope &amp; Empirical Highlights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {CAREER_CREDENTIALS.map((row) => (
                  <tr key={`${row.role}-${row.organization}`} className="align-top">
                    <td className="py-3.5 px-4 font-semibold text-ink whitespace-nowrap">
                      {row.role}
                    </td>
                    <td className="py-3.5 px-4 text-ink-body whitespace-nowrap">
                      {row.orgUrl ? (
                        <a
                          href={row.orgUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-accent-ink hover:underline"
                        >
                          {row.organization}
                        </a>
                      ) : (
                        <span className="font-medium text-ink">{row.organization}</span>
                      )}
                      <span className="block text-xs font-mono tabular-nums text-ink-muted mt-0.5">
                        ({row.period})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-ink-body leading-relaxed">
                      {row.scope}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verified Coursera Certifications */}
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-mono font-bold text-ink flex items-center gap-2">
              <Award className="w-4 h-4 text-accent-ink" />
              <span>Verified Coursera Certifications</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profileData.certifications.map((cert) => (
                <div
                  key={cert.name}
                  className="p-3.5 rounded-xl bg-surface-inset border border-edge flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    {cert.url ? (
                      <a
                        href={cert.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs sm:text-sm font-semibold text-ink hover:text-accent-ink hover:underline transition-colors"
                      >
                        {cert.name}
                      </a>
                    ) : (
                      <span className="text-xs sm:text-sm font-semibold text-ink">{cert.name}</span>
                    )}
                    {cert.issuer && (
                      <span className="block text-xs text-ink-muted mt-0.5">{cert.issuer}</span>
                    )}
                  </div>
                  {cert.url && (
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-mono font-semibold text-accent-ink hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Verify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Systems Engineering & Research Agenda */}
        <section className="space-y-5 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Systems Engineering &amp; Research Agenda
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-semibold text-ink">
                Compute Topologies &amp; Thermal-Fluid Architecture
              </h3>
              <ul className="space-y-2.5 text-sm text-ink-body leading-relaxed list-disc pl-5">
                {COMPUTE_THERMAL_AGENDA.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-base sm:text-lg font-semibold text-ink">
                Distributed Infrastructure, Cybernetics &amp; Applied AI
              </h3>
              <ul className="space-y-2.5 text-sm text-ink-body leading-relaxed list-disc pl-5">
                {INFRA_CYBERNETICS_AGENDA.map((item) => (
                  <li key={item.text}>
                    {item.label ? (
                      <>
                        <strong className="text-ink font-semibold">{item.label}:</strong> {item.text}
                      </>
                    ) : (
                      item.text
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Technical Apparatus & Competencies */}
        <section className="space-y-4 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Technical Apparatus &amp; Competencies
          </h2>
          <dl className="divide-y divide-edge border-y border-edge">
            {TECHNICAL_APPARATUS.map((item) => (
              <div
                key={item.domain}
                className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline"
              >
                <dt className="md:col-span-4 text-sm font-semibold text-ink">
                  {item.domain}
                </dt>
                <dd className="md:col-span-8 text-sm text-ink-body font-mono leading-relaxed">
                  {item.detail}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Selected Deployments & Case Studies + Pinned Repositories */}
        <section className="space-y-6 border-t border-edge pt-8">
          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Selected Deployments &amp; Case Studies
            </h2>
            <div className={`rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} overflow-x-auto`}>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-edge text-xs font-mono text-ink-muted bg-surface-inset">
                    <th className="py-3 px-4 font-semibold">Artifact</th>
                    <th className="py-3 px-4 font-semibold">Monograph / Functional Scope</th>
                    <th className="py-3 px-4 font-semibold">References</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {SELECTED_DEPLOYMENTS.map((row) => (
                    <tr key={row.artifact} className="align-top">
                      <td className="py-3 px-4 font-semibold whitespace-nowrap">
                        <a
                          href={row.artifactUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-ink hover:underline"
                        >
                          {row.artifact}
                        </a>
                      </td>
                      <td className="py-3 px-4 text-ink-body leading-relaxed">{row.scope}</td>
                      <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {row.links.map((link, idx) => (
                            <React.Fragment key={link.label}>
                              {idx > 0 && <span className="text-ink-subtle" aria-hidden="true">&middot;</span>}
                              <a
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-accent-ink hover:underline font-semibold"
                              >
                                {link.label}
                              </a>
                            </React.Fragment>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h3 className="text-lg font-bold text-ink tracking-tight">Pinned Repositories</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PINNED_REPOSITORIES.map((repo) => (
                <a
                  key={repo.name}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-5 rounded-2xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} hover:border-emerald-500/60 transition-colors space-y-2 block group`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-base font-bold text-ink group-hover:text-accent-ink transition-colors">
                      {repo.name}
                    </span>
                    <span className="text-xs font-mono text-ink-muted shrink-0">
                      {repo.language}
                    </span>
                  </div>
                  <p className="text-sm text-ink-body leading-relaxed">{repo.summary}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Polymathic Inquiry & Extracurricular Praxis */}
        <section className="space-y-4 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Polymathic Inquiry &amp; Extracurricular Praxis
          </h2>
          <p className="text-sm sm:text-base text-ink-body leading-relaxed">
            My intellectual aperture encompasses mechanical engineering, formal mathematics, inferential
            statistics, systems administration, pharmacology and clinical diagnostics, kinematics,
            theoretical physics, structural contracting, and sonic composition.
          </p>
          <ul className="space-y-3 text-sm text-ink-body leading-relaxed list-disc pl-5">
            {POLYMATHIC_PRAXIS.map((item) => (
              <li key={item.title}>
                <strong className="text-ink font-semibold">{item.title}:</strong> {item.body}
              </li>
            ))}
          </ul>
        </section>

        {/* Methodological Synthesis & Advisory Posture */}
        <section className="space-y-4 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Methodological Synthesis &amp; Advisory Posture
          </h2>
          <p className="text-sm sm:text-base text-ink-body leading-relaxed">
            Across hardware bring-up, multi-site network transitions, and applied AI instrumentation,
            my operating thesis treats engineering as an empirical discipline governed by observability,
            reversibility, and failure-mode containment. Rather than conflating model fluency with
            operational authority, I pair deterministic guardrails, schema-enforced routing, and
            physical thermal margins with explicit human sign-off at every high-consequence boundary.
          </p>
          <ul className="space-y-2.5 text-sm text-ink-body leading-relaxed list-disc pl-5">
            <li>
              <strong className="text-ink font-semibold">Epistemic Hygiene &amp; Verification:</strong>{' '}
              Instrumenting workloads before optimization, separating hypothesis-driven R&amp;D from
              production SLAs, and maintaining traceable provenance across artifacts.
            </li>
            <li>
              <strong className="text-ink font-semibold">Cross-Disciplinary Transfer:</strong>{' '}
              Importing conservation laws, control-theory intuition, and institutional mechanics from
              mechanical engineering and governance research into software and organizational design.
            </li>
          </ul>
        </section>

        {/* Correspondence & Digital Footprint */}
        <section className="space-y-5 border-t border-edge pt-8">
          <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Correspondence &amp; Digital Footprint
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {DIGITAL_FOOTPRINT_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target={item.url.startsWith('mailto:') ? undefined : '_blank'}
                rel={item.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                className="p-3 rounded-xl bg-surface-inset hover:bg-surface-hover border border-edge transition-colors min-w-0"
              >
                <span className="block text-xs font-bold text-ink truncate">{item.label}</span>
                <span className="block text-[11px] font-mono text-ink-muted truncate mt-0.5">
                  {item.sub}
                </span>
              </a>
            ))}
          </div>

          <div className="space-y-2 text-sm text-ink-body leading-relaxed pt-2">
            <div>
              <strong className="text-ink font-semibold">Electronic Mail:</strong>{' '}
              <a
                href="mailto:nate@purecomp.onmicrosoft.com"
                className="font-mono text-accent-ink hover:underline"
              >
                nate@purecomp.onmicrosoft.com
              </a>{' '}
              <span aria-hidden="true">&middot;</span>{' '}
              <a
                href="mailto:furtheraptitudes@gmail.com"
                className="font-mono text-accent-ink hover:underline"
              >
                furtheraptitudes@gmail.com
              </a>
            </div>
            <div>
              <strong className="text-ink font-semibold">Telephony:</strong>{' '}
              <a href="tel:+15854841764" className="font-mono text-accent-ink hover:underline tabular-nums">
                (585) 484-1764
              </a>
            </div>
            <div>
              <strong className="text-ink font-semibold">Channels (@DomInNATEly):</strong>{' '}
              <a href="https://www.youtube.com/@DomInNATEly" target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">YouTube</a>
              {' · '}
              <a href="https://www.tiktok.com/@DomInNATEly" target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">TikTok</a>
              {' · '}
              <a href="https://www.instagram.com/@DomInNATEly" target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">Instagram</a>
              {' · '}
              <a href="https://www.threads.net/@DomInNATEly" target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">Threads</a>
              {' · '}
              <a href="https://www.facebook.com/NateMina" target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">Facebook</a>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted pt-1">
              For advisory mandates, R&amp;D collaborations, or executive engagements, please stipulate
              the problem statement, target topology, boundary constraints, schedule, and acceptance criteria.
            </p>
          </div>
        </section>

        {/* Closing Motto & Actions */}
        <footer className="border-t border-edge pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm sm:text-base font-bold text-ink tracking-wide">
            Synthesize. Engineer. Automate. Explicate. Compose.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => switchView('autobiography')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Detailed Autobiography</span>
            </button>
            <button
              type="button"
              onClick={onOpenTerminal}
              className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink-body border border-edge-strong font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>CLI Terminal</span>
            </button>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header & Page Navigation Controls */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => switchView('simple')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-accent-ink border border-edge-strong text-xs font-mono font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to About Me</span>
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

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-b border-edge pb-5">
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-ink-muted flex items-center gap-2">
              <span>Executive Memoir &amp; Career Synthesis</span>
              <span aria-hidden="true">&middot;</span>
              <span>2-Page Edition</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-mono font-bold text-ink tracking-tight text-balance">
              About Nathaniel (Nate) Mina
            </h1>
            <p className="text-xs sm:text-sm font-sans text-ink-body">
              The concise two-page synthesis of my autobiography inspired alongside my book{' '}
              <a
                href="https://nate-mina.github.io/E.MUSK-AUTOBIO-PARODY/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-ink font-mono font-semibold hover:underline inline-flex items-center gap-1"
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
              type="button"
              onClick={() => setCurrentPage('both')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                currentPage === 'both'
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Complete (2 Pages)
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                currentPage === 1
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Page 1: The Engineer
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(2)}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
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
          <span>
            <strong className="text-ink">B.S. Mechanical Engineering</strong> &middot; RIT (7% Cohort)
          </span>
          <span>
            <strong className="text-ink">CEO &amp; Founder</strong> &middot; Pure Computers
          </span>
          <span>
            <strong className="text-ink">Artist &amp; Composer</strong> &middot; DomInNATEly
          </span>
          <a
            href="https://www.tiktok.com/@dominnately"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-ink hover:underline inline-flex items-center gap-1"
          >
            <Radio className="w-3 h-3" />
            <span>@dominnately</span>
          </a>
        </div>
      </div>

      {/* PAGE 1 */}
      {(currentPage === 'both' || currentPage === 1) && (
        <article className={`p-8 sm:p-10 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
          <div className="flex items-center justify-between border-b border-edge pb-4">
            <div>
              <div className="text-xs font-mono text-accent-ink font-bold">Page 01 / 02</div>
              <h2 className="text-lg sm:text-xl font-mono font-bold text-ink mt-0.5">
                Part I: The Analytical Blueprint &amp; The Crucible
              </h2>
              <p className="text-xs font-mono text-ink-muted">
                Bunker Foundations &middot; RIT&apos;s 7% Crucible &middot; Marine IT &amp; Siemens &middot; The Napkin Bucket List
              </p>
            </div>
            <span className="hidden sm:inline-block text-xs font-mono text-ink-muted">
              Deterministic Systems
            </span>
          </div>

          <div className="space-y-4 font-sans text-ink-body text-sm sm:text-base leading-relaxed">
            <p>
              I have spent my life approaching reality through a first-principles engineering lens. Raised in Henrietta, New York
              amid volatile domestic friction, I quickly discovered that while human behavior can feel unpredictable, the physical universe
              is bound by unyielding laws. When shouting matches shook the house, my father and I physically rebuilt our basement into
              a subterranean sanctuary&mdash;learning early that concrete, copper circuits, and deterministic logic offered safety when emotional
              systems failed.
            </p>

            <p>
              Transitioning abruptly from home study to public high school in the 9th grade, administrators warned I was at risk of failing.
              My response was to treat the classroom as an empirical laboratory: I took exhaustive, graduate-level notes and graduated with
              a <strong className="text-ink">99.4% GPA</strong>, simultaneously reverse-engineering high school social dynamics through self-deprecating humor and athletics.
            </p>

            <div className="p-5 rounded-2xl bg-surface-inset border border-edge space-y-3 my-4">
              <div className="text-xs font-mono text-accent-ink font-bold flex items-center gap-2">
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
              <strong className="text-ink"> tension pneumothorax</strong>&mdash;a life-threatening lung collapse that compressed my thoracic cavity. At Highland Hospital,
              an initial quarter-inch chest tube was prematurely removed; my lung immediately re-collapsed, and doctors impaled a crude
              one-inch PVC pipe directly between my ribs for ten days of agonizing immobility. Fainting from pain before my finger could
              depress the nurse call switch, I experienced the total stripping of bodily control.
            </p>

            <p>
              Lying in that bed, convinced death was near, I scrawled a fearless <strong className="text-ink">bucket list on a hospital napkin</strong>, vowing
              to compress a lifetime of risk, enterprise, and intensity into a single decade.
              <strong className="text-accent-ink font-mono ml-1">I completed every single item on that napkin by age 27.</strong>
              Yet at the bottom of the list lay the unoptimized question: <em>&ldquo;Now what?&rdquo;</em>
            </p>
          </div>

          <div className="pt-4 border-t border-edge flex items-center justify-between text-xs font-mono text-ink-subtle">
            <span>The System &amp; The Soul &middot; Part I Summary</span>
            {currentPage === 1 && (
              <button
                type="button"
                onClick={() => setCurrentPage(2)}
                className="text-accent-ink hover:underline flex items-center gap-1 font-bold cursor-pointer"
              >
                <span>Proceed to Page 2</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </article>
      )}

      {/* PAGE 2 */}
      {(currentPage === 'both' || currentPage === 2) && (
        <article className={`p-8 sm:p-10 rounded-3xl border ${currentTheme.borderClass} ${currentTheme.cardBgClass} space-y-6`}>
          <div className="flex items-center justify-between border-b border-edge pb-4">
            <div>
              <div className="text-xs font-mono text-accent-ink font-bold">Page 02 / 02</div>
              <h2 className="text-lg sm:text-xl font-mono font-bold text-ink mt-0.5">
                Part II: The Creative Awakening &amp; The Polymath Soul
              </h2>
              <p className="text-xs font-mono text-ink-muted">
                Cognitive Debugging &middot; Becoming DomInNATEly &middot; Pure Computers &middot; Applied Thermodynamics
              </p>
            </div>
            <span className="hidden sm:inline-block text-xs font-mono text-ink-muted">
              Creative &amp; Philosophical Synthesis
            </span>
          </div>

          <div className="space-y-4 font-sans text-ink-body text-sm sm:text-base leading-relaxed">
            <p>
              The post-operative recovery introduced pharmaceutical opioids. When someone noted that intranasal ingestion yielded
              ~95% bioavailability versus ~50% oral absorption, my analytical mind fell into a lethal trap: weaponizing efficiency against
              my own survival. Breaking free required treating the mind as software. Through <strong className="text-ink">AVRT (Addictive Voice Recognition Training)</strong>,
              I learned cognitive debugging: isolating the primitive addictive voice (&ldquo;The Beast&rdquo;) as corrupted background malware
              and commanding prefrontal executive authority: <em>&ldquo;I hear you; I will not comply.&rdquo;</em>
            </p>

            <div className="p-6 rounded-2xl bg-surface-inset border border-edge-strong space-y-3 my-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-mono text-accent-ink font-bold flex items-center gap-2">
                  <Music className="w-4 h-4" />
                  <span>The Unexpected Muse: DomInNATEly Music</span>
                </span>
                <a
                  href="https://nate-mina.github.io/DomInNATEly/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-accent-ink hover:underline font-semibold flex items-center gap-1"
                >
                  <span>Listen on Music Portfolio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-sm font-sans text-ink leading-relaxed">
                If you had asked me in high school or while grinding through fluid mechanics at RIT what I would be doing today,
                <strong> writing original music and producing albums would have been the absolute LAST thing I ever envisioned myself doing.</strong>
                {' '}In school, I was strictly the guy with the graphing calculator, the tennis racket, and the circuit schematics.
              </p>
              <p className="text-xs font-sans text-ink-body leading-relaxed">
                Yet as I healed, I discovered that mathematics can diagnose a system failure, but it cannot express the ache of survival.
                Under the artist moniker <strong className="text-ink font-mono">DomInNATEly</strong>, sound synthesis became applied physics
                elevated into emotional truth&mdash;merging acoustic frequency envelopes, heavy guitar riffs, and melodic ballads to express what
                no differential equation ever could.
              </p>
            </div>

            <p>
              This realization culminated in love and philosophy. When relationships were tested by past trauma firewalls, my instinct was
              to present formal game theory and the <strong className="text-ink">Trust Equation</strong>:
              <span className="font-mono text-accent-ink font-bold mx-1">T = (R + I) / S</span>
              (Trust = Reliability + Intimacy / Self-Orientation). But human hearts are not algorithms to be solved. Love requires accepting
              vulnerability without a mathematical guarantee.
            </p>

            <p>
              Today, I channel this polymath union of discipline and art into my daily work. As CEO of <strong className="text-ink">Pure Computers</strong> (www.PureComp.Net),
              I design bespoke liquid-cooled workstations, multi-GPU AI compute clusters, and managed IT pipelines with zero tolerance for failure.
              At home, I designed a closed-loop <strong className="text-ink">residential-to-pool thermodynamic heat-recovery system</strong>, routing heat from compute
              nodes to warm outdoor pool water&mdash;defying conventional utility bills through deterministic thermal engineering.
            </p>

            <blockquote className="p-4 rounded-2xl bg-surface-inset border border-edge font-mono text-xs sm:text-sm text-ink-body italic">
              &ldquo;Surviving the human condition ultimately requires accepting chaos, embracing vulnerability, and recognizing that love,
              trust, and healing reside in spaces that no calculator can ever fully map. The equation does not resolve. You solve it anyway.&rdquo;
            </blockquote>
          </div>

          <div className="pt-4 border-t border-edge flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <button
              type="button"
              onClick={() => switchView('simple')}
              className="text-accent-ink hover:underline font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to About Me</span>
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
                className="px-3.5 py-1.5 rounded-xl bg-surface-elevated hover:bg-surface-hover text-ink border border-edge-strong font-bold flex items-center gap-1.5 transition-all"
              >
                <Music className="w-3.5 h-3.5" />
                <span>DomInNATEly Music</span>
              </a>

              <button
                type="button"
                onClick={onOpenTerminal}
                className="px-3.5 py-1.5 rounded-xl bg-surface hover:bg-surface-hover text-accent-ink border border-edge font-bold flex items-center gap-1.5 transition-all cursor-pointer"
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
