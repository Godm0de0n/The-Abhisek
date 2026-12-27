import { Menu, MessageSquare, Moon, Settings, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PROFILE } from '../data/cvData';
import type { ThemeMode } from '../utils/portfolioLogic';

interface HeaderProps {
  scrollProgress: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
}

const NAV_LINKS = [
  { href: '#top', label: 'Introduction', desktopLgOnly: true },
  { href: '#datamind', label: 'Projects' },
  { href: '#experience', label: 'Career' },
  { href: '#skills', label: 'Skills' },
  { href: '#hobbies', label: 'Hobbies' },
  { href: '#contact', label: 'Contact Me' },
];

export function Header({ scrollProgress, theme, onToggleTheme, onOpenAssistant }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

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

        {/* Zone 2: Single-line nav links aligned with section names */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`${
                link.desktopLgOnly ? 'hidden lg:inline-block' : ''
              } whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent transition-colors duration-150 hover:text-zinc-950 hover:border-amber-500 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Ask AI + Say Hi + Settings */}
        <div className="flex items-center gap-2 shrink-0">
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

          {/* Settings popover (Appearance: Light / Dark only for now) */}
          <div ref={settingsRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              aria-haspopup="dialog"
              aria-label="Open settings"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                settingsOpen
                  ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-white'
                  : 'border-zinc-900/20 bg-[#f2efe8] text-zinc-900 hover:border-amber-500 dark:border-white/15 dark:bg-[#14171f] dark:text-zinc-100 dark:hover:border-amber-500'
              }`}
            >
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Settings</span>
            </button>

            {settingsOpen && (
              <div
                role="dialog"
                aria-label="Settings"
                className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-zinc-900/15 bg-[#f2efe8] p-3.5 shadow-xl dark:border-white/15 dark:bg-[#12151d]"
              >
                <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Settings
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Appearance
                  </span>
                  <div className="inline-flex rounded-lg bg-zinc-900/8 p-0.5 dark:bg-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'light') onToggleTheme();
                      }}
                      aria-pressed={theme === 'light'}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        theme === 'light'
                          ? 'bg-amber-500 text-zinc-950'
                          : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                      }`}
                    >
                      <Sun className="h-3 w-3" aria-hidden="true" />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'dark') onToggleTheme();
                      }}
                      aria-pressed={theme === 'dark'}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        theme === 'dark'
                          ? 'bg-amber-500 text-zinc-950'
                          : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                      }`}
                    >
                      <Moon className="h-3 w-3" aria-hidden="true" />
                      <span>Dark</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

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
