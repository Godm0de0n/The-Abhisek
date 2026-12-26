import { Menu, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';
import { PROFILE } from '../data/cvData';

interface HeaderProps {
  scrollProgress: number;
  onOpenAssistant: () => void;
}

const NAV_LINKS = [
  { href: '#datamind', label: 'Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#skills', label: 'Skills' },
  { href: '#hobbies', label: 'Hobbies' },
  { href: '#contact', label: 'Contact' },
];

export function Header({ scrollProgress, onOpenAssistant }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-900/12 bg-[#e6e3dc] dark:border-white/10 dark:bg-[#090a0d]">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-6 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500"
        >
          {PROFILE.name}
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent transition-colors duration-150 hover:text-zinc-950 hover:border-amber-500 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Ask AI + Say Hi */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAssistant}
            aria-label="Ask AI about Abhisek Nag"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/20 bg-[#f2efe8] px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors duration-150 hover:border-amber-500 dark:border-white/15 dark:bg-[#14171f] dark:text-zinc-100 dark:hover:border-amber-500 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <MessageSquare className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>Ask AI</span>
          </button>

          <a
            href="#contact"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors duration-150 hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            Say Hi
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-900/15 text-zinc-900 hover:bg-zinc-900/5 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/10 md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Razor-thin scroll travel progress track */}
      <div className="h-[2px] w-full bg-transparent overflow-hidden" aria-hidden="true">
        <div
          className="h-full origin-left bg-amber-500 transition-transform duration-75"
          style={{ transform: `scaleX(${Math.max(0.02, scrollProgress)})` }}
        />
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-zinc-900/12 bg-[#e6e3dc] px-6 py-4 dark:border-white/10 dark:bg-[#090a0d] md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-semibold text-zinc-800 hover:text-amber-600 dark:text-zinc-200 dark:hover:text-amber-400"
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
