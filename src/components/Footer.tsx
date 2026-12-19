import React from 'react';
import { Terminal } from 'lucide-react';
import { JekyllTheme } from '../types';
import { profileData } from '../data/profileData';

interface FooterProps {
  currentTheme: JekyllTheme;
  onOpenTerminal: () => void;
}

export const Footer: React.FC<FooterProps> = ({ currentTheme, onOpenTerminal }) => {
  return (
    <footer className="w-full border-t border-edge-strong bg-surface text-ink-muted py-8 font-mono text-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-edge pb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent-ink border border-edge-strong flex items-center justify-center font-bold">
              PC
            </div>
            <div>
              <div className="text-ink font-bold">{profileData.name}</div>
              <div className="text-ink-subtle text-[11px]">{profileData.title}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-ink-muted">
            {profileData.links.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent-ink transition-colors"
                title={link.title}
              >
                {link.title.split(' ')[0]}
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-ink-subtle text-[11px]">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span>
              &copy; {new Date().getFullYear()} {profileData.name}. Pure Computers.
            </span>
            <span>&bull;</span>
            <span className="text-accent-ink font-medium">Pittsford &amp; Rochester, NY</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenTerminal}
              className="text-ink-muted hover:text-accent-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Terminal className="w-3 h-3" />
              <span>CLI Terminal</span>
            </button>
            <span>&bull;</span>
            <span>
              Theme: <strong className="text-ink">{currentTheme.name}</strong>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
