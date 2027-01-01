import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { Terminal as TerminalIcon, X, Maximize2, Minimize2, Play, Gamepad2 } from 'lucide-react';
import { profileData } from '../data/profileData';
import { exportCvPdf } from '../utils/exportPdfCv';
import { useModalA11y } from '../hooks/useModalA11y';

const DosGorillaGame = lazy(() =>
  import('./DosGorillaGame').then((m) => ({ default: m.DosGorillaGame }))
);

interface TerminalModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeThemeName: string;
}

interface CommandLog {
  command: string;
  output: React.ReactNode;
}

export const TerminalModal: React.FC<TerminalModalProps> = ({ isOpen, onClose, activeThemeName }) => {
  const [inputVal, setInputVal] = useState('');
  const [logs, setLogs] = useState<CommandLog[]>([
    {
      command: 'jekyll build --trace',
      output: (
        <div className="text-emerald-700 dark:text-emerald-400 space-y-1 font-mono text-xs">
          <div>Configuration file: /workspace/_config.yml</div>
          <div>Source: /workspace</div>
          <div>Destination: /workspace/_site</div>
          <div>Incremental build: disabled</div>
          <div>Generating...</div>
          <div className="text-ink-body">
            Reading markdown: index.md, resume.md, links.md, case-studies.md...
          </div>
          <div className="text-emerald-800 dark:text-emerald-300 font-semibold">
            &gt; Build completed successfully in 0.42s. Theme applied: [{activeThemeName}]
          </div>
          <div className="text-ink-muted">Type &apos;help&apos; for available Jekyll CLI commands.</div>
        </div>
      ),
    },
  ]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGorillaGameActive, setIsGorillaGameActive] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useModalA11y({ isOpen, onClose, contentRef: dialogRef, initialFocusRef: inputRef });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  if (!isOpen) return null;

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim().toLowerCase();
    if (!cmd) return;

    let outputNode: React.ReactNode = null;

    switch (cmd) {
      case 'help':
        outputNode = (
          <div className="space-y-1 text-ink-body text-xs font-mono">
            <div className="text-amber-700 dark:text-amber-400 font-semibold">Available Jekyll & Systems CLI Commands:</div>
            <div><span className="text-yellow-400 font-bold">gorilla</span> - Launch MS-DOS QBasic Gorillas (1991 Banana Thrower game)</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">jekyll build</span> - Simulate Jekyll static site build process</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">export cv</span> - Export & download official CV in PDF format</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">cat resume.md</span> - Output Nathaniel Mina&apos;s raw CV/Resume</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">cat _config.yml</span> - Inspect Jekyll theme & site metadata</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">links</span> - List all bio links and social endpoints</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">sysinfo</span> - Output workstation & system architecture spec</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">efficiency</span> - Print system efficiency equation</div>
            <div><span className="text-emerald-700 dark:text-emerald-400">clear</span> - Clear terminal window</div>
          </div>
        );
        break;

      case 'gorilla':
      case 'gorillas':
      case 'dos gorilla':
      case 'gorilla.bas':
      case 'gorillas.bas':
      case 'banana':
      case 'play gorilla':
      case 'play gorillas':
      case 'qbasic':
        setIsGorillaGameActive(true);
        setIsExpanded(true);
        outputNode = (
          <div className="text-yellow-400 space-y-1 text-xs font-mono">
            <div className="font-bold">🍌 Launching MS-DOS QBasic GORILLAS.BAS (1991)...</div>
            <div className="text-ink-body">Loading EGA graphics simulation & physics engine...</div>
            <div className="text-emerald-700 dark:text-emerald-400">&gt; Game started! Click &apos;EXIT TO CLI&apos; anytime to return to terminal shell.</div>
          </div>
        );
        break;

      case 'export cv':
      case 'export pdf':
      case 'download cv':
      case 'download resume':
        void exportCvPdf().catch((err) => {
          console.error('Failed to generate PDF from CLI:', err);
        });
        outputNode = (
          <div className="text-emerald-700 dark:text-emerald-400 space-y-1 text-xs font-mono">
            <div className="font-bold">✔ Generating PDF Document...</div>
            <div className="text-ink-body">File: Nathaniel_Mina_CV_Resume.pdf</div>
            <div className="text-ink-muted">Triggered direct browser download.</div>
          </div>
        );
        break;

      case 'jekyll build':
      case 'jekyll serve':
        outputNode = (
          <div className="text-emerald-700 dark:text-emerald-400 space-y-1 text-xs font-mono">
            <div>Building site with Jekyll theme [{activeThemeName}]...</div>
            <div>Liquid templates parsed. GitHub Pages deployment target: gh-pages</div>
            <div className="text-sky-800 dark:text-sky-300">Server address: http://localhost:4000/</div>
            <div className="text-ink-muted">Server running... press CTRL-C to stop.</div>
          </div>
        );
        break;

      case 'cat resume.md':
      case 'resume':
        outputNode = (
          <div className="space-y-2 text-ink-body text-xs font-mono bg-surface-inset p-3 rounded border border-edge">
            <div className="text-emerald-700 dark:text-emerald-400 font-bold"># {profileData.name}</div>
            <div className="text-ink-muted">{profileData.title} | {profileData.location}</div>
            <div className="text-amber-800 dark:text-amber-300">Website: {profileData.website} | Email: {profileData.emails[0]}</div>
            <div className="border-t border-edge pt-2 text-ink-body">{profileData.missionStatement}</div>
            <div className="text-sky-700 dark:text-sky-400">Formula: {profileData.efficiencyFormulaLatex}</div>
          </div>
        );
        break;

      case 'cat _config.yml':
        outputNode = (
          <div className="text-amber-800 dark:text-amber-300 text-xs font-mono whitespace-pre bg-surface-inset p-3 rounded border border-edge">
{`title: ${profileData.name} - Pure Computers
description: ${profileData.bioSummary}
theme: jekyll-theme-${activeThemeName.toLowerCase().replace(/\s+/g, '-')}
baseurl: ""
url: "https://${profileData.links[0].displayUrl}"
author:
  name: "${profileData.name}"
  email: "${profileData.emails[0]}"
  location: "${profileData.location}"
plugins:
  - jekyll-seo-tag
  - jekyll-sitemap
  - jekyll-katex`}
          </div>
        );
        break;

      case 'links':
        outputNode = (
          <div className="space-y-1 text-xs font-mono">
            <div className="text-sky-700 dark:text-sky-400 font-bold mb-1">=== Pure Computers Link Tree ===</div>
            {profileData.links.map((link) => (
              <div key={link.id} className="flex justify-between items-center text-ink-body">
                <span className="text-emerald-700 dark:text-emerald-400">{link.title}:</span>
                <a href={link.url} target="_blank" rel="noreferrer" className="text-ink-muted underline hover:text-white">
                  {link.displayUrl}
                </a>
              </div>
            ))}
          </div>
        );
        break;

      case 'sysinfo':
        outputNode = (
          <div className="text-ink-body space-y-1 text-xs font-mono bg-surface-inset p-3 rounded border border-edge">
            <div className="text-emerald-700 dark:text-emerald-400 font-bold">WORKSTATION & LAB SPECIFICATION</div>
            <div>[CPU]: Dual AMD EPYC / High-Clock Intel Xeon Scalable</div>
            <div>[GPU]: Multi-GPU Custom Liquid Cooled Node (Compute / LLM Inference)</div>
            <div>[OS]: Linux Kernel / Hardened Custom Workstation Runtime</div>
            <div>[Automation]: Power Automate Workflows & Local Fine-tuned LLM Hooks</div>
            <div>[Company]: Pure Computers (Pittsford & Rochester, NY)</div>
          </div>
        );
        break;

      case 'efficiency':
        outputNode = (
          <div className="text-amber-800 dark:text-amber-300 text-xs font-mono bg-surface-inset p-3 rounded border border-edge">
            <div>Systemic Efficiency Formula:</div>
            <div className="text-emerald-700 dark:text-emerald-400 font-bold my-1">
              &eta; = Value-Generated Throughput / (Energy + Time Capital Expended)
            </div>
            <div className="text-ink-muted">Target: Eliminate friction, minimize human error, maximize throughput.</div>
          </div>
        );
        break;

      case 'clear':
        setLogs([]);
        setInputVal('');
        return;

      default:
        outputNode = (
          <div className="text-rose-400 text-xs font-mono">
            Command not recognized: &apos;{cmd}&apos;. Type &apos;help&apos; for available commands.
          </div>
        );
    }

    setLogs((prev) => [...prev, { command: inputVal, output: outputNode }]);
    setInputVal('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Terminal emulator"
        tabIndex={-1}
        className={`relative w-full ${
          isExpanded || isGorillaGameActive ? 'max-w-5xl h-[88vh]' : 'max-w-2xl h-[550px]'
        } rounded-xl border border-edge-strong bg-surface-inset shadow-2xl flex flex-col overflow-hidden transition-all duration-200`}
      >
        {/* Terminal Window Header */}
        <div className="flex items-center justify-between bg-surface px-4 py-2.5 border-b border-edge">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Close terminal"
              onClick={onClose}
              className="w-3 h-3 rounded-full bg-rose-500/80 cursor-pointer border-0 p-0"
            />
            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
            <span className="ml-2 text-xs font-mono text-ink-muted flex items-center gap-1.5">
              <TerminalIcon className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              nate@purecomp-gh-pages: ~/site
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* DOS Gorillas Game Toggle Button */}
            <button
              onClick={() => {
                const nextState = !isGorillaGameActive;
                setIsGorillaGameActive(nextState);
                if (nextState) setIsExpanded(true);
              }}
              className={`px-2.5 py-1 rounded text-xs font-mono flex items-center gap-1.5 transition-colors border ${
                isGorillaGameActive
                  ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-800 dark:text-amber-300 border-amber-600'
                  : 'bg-accent-soft hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 border-emerald-600/70'
              }`}
              title="Play MS-DOS QBasic Gorillas Banana Thrower"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-yellow-400" />
              <span className="hidden sm:inline">{isGorillaGameActive ? 'View CLI' : 'Play Gorillas (DOS)'}</span>
              <span className="sm:hidden">{isGorillaGameActive ? 'CLI' : 'Gorillas'}</span>
            </button>

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Terminal Body: Either DOS Gorillas Game or Shell Output */}
        {isGorillaGameActive ? (
          <div className="flex-1 p-2 sm:p-4 overflow-y-auto bg-surface-inset flex flex-col items-center justify-start">
            <div className="w-full max-w-4xl">
              <Suspense
                fallback={
                  <div className="py-20 text-center text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    Loading MS-DOS QBasic Gorillas...
                  </div>
                }
              >
                <DosGorillaGame
                  onExit={() => {
                    setIsGorillaGameActive(false);
                    setLogs((prev) => [
                      ...prev,
                      {
                        command: 'exit',
                        output: (
                          <div className="text-amber-700 dark:text-amber-400 space-y-0.5 text-xs font-mono">
                            <div>[MS-DOS GORILLAS] Game session ended.</div>
                            <div className="text-ink-muted">Returned to nate@purecomp-gh-pages: ~/site</div>
                          </div>
                        ),
                      },
                    ]);
                  }}
                />
              </Suspense>
            </div>
          </div>
        ) : (
          <>
            {/* Terminal Output Area */}
            <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-4">
              {logs.map((log, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center gap-2 text-ink-muted">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">$</span>
                    <span className="text-ink font-semibold">{log.command}</span>
                  </div>
                  <div className="pl-4">{log.output}</div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Terminal Input Bar */}
            <form onSubmit={handleCommand} className="flex items-center gap-2 p-3 bg-surface border-t border-edge">
              <span className="text-emerald-700 dark:text-emerald-400 font-bold text-xs font-mono">$</span>
              <input
                ref={inputRef}
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Type 'gorilla' (play banana game), 'help', 'export cv'..."
                className="flex-1 bg-transparent border-none text-xs font-mono text-ink focus:outline-none placeholder:text-slate-600"
                autoFocus
              />
              <button
                type="submit"
                className="p-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
