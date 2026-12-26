import { ArrowDownRight, Mail, Moon, Sun } from 'lucide-react';
import { PROFILE, PROOF_METRICS } from '../data/cvData';
import type { ThemeMode } from '../utils/portfolioLogic';
import { HeroPersonaBubbles } from './HeroPersonaBubbles';

interface HeroSectionProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  isCoreExploded: boolean;
  onToggleCoreExplode: () => void;
}

export function HeroSection({
  theme,
  onToggleTheme,
  isCoreExploded,
  onToggleCoreExplode,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative z-10 mx-auto flex min-h-[calc(100vh-76px)] max-w-[1380px] flex-col justify-between px-6 pt-4 pb-12 lg:pt-12 lg:pb-16"
    >
      {/* Dedicated Mobile 3D Slot cleanly above headline */}
      <div className="lg:hidden">
        <div data-stage-slot="core" className="h-[220px] w-full" aria-hidden="true" />
        <div className="mb-3 flex justify-center">
          <button
            type="button"
            onClick={onToggleCoreExplode}
            aria-pressed={isCoreExploded}
            className="rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
          >
            {isCoreExploded ? 'Collapse skills & hobbies bubbles' : 'Tap robot to expand bubbles'}
          </button>
        </div>
        <HeroPersonaBubbles expanded={isCoreExploded} variant="mobile" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left column: bold human typography, right half stays open for the 3D AI Lattice */}
        <div className="lg:col-span-6 rounded-2xl bg-[#e6e3dc]/90 p-5 dark:bg-[#090a0d]/88 lg:rounded-none lg:bg-transparent lg:p-0 dark:lg:bg-transparent">
          <div className="inline-flex flex-wrap items-center gap-4">
            <p className="font-mono-tabular text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span>{PROFILE.role}</span>
              <span className="mx-2 text-amber-500" aria-hidden="true">
                ·
              </span>
              <span>{PROFILE.location}</span>
            </p>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/20 bg-[#f2efe8]/90 px-3 py-1.5 text-xs font-medium text-zinc-900 transition-colors duration-150 hover:border-amber-500 dark:border-white/15 dark:bg-[#111318]/90 dark:text-zinc-100 dark:hover:border-amber-500 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Studio Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
                  <span>Obsidian Dark</span>
                </>
              )}
            </button>
          </div>

          <h1
            className="mt-5 font-display text-[clamp(2.55rem,5.1vw,4.55rem)] font-black leading-[0.98] tracking-tight text-zinc-950 dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            {PROFILE.headline}
          </h1>

          <p className="mt-5 max-w-xl rounded-xl bg-[#e6e3dc]/86 p-4 text-[15px] leading-relaxed text-zinc-800 dark:bg-[#090a0d]/82 dark:text-zinc-300 md:text-base lg:bg-transparent lg:p-0 dark:lg:bg-transparent">
            {PROFILE.subheadline}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <a
              href="#datamind"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <span>See What I Built</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-900/25 bg-[#f2efe8]/90 px-5 py-3 text-sm font-semibold text-zinc-950 transition-transform duration-150 hover:-translate-y-0.5 hover:border-amber-500 dark:border-white/20 dark:bg-[#111318]/90 dark:text-white dark:hover:border-amber-500 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Drop a Note</span>
            </a>

            <div className="inline-flex items-center gap-2">
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Abhisek Nag's LinkedIn profile"
                title="LinkedIn"
                className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-lg border border-zinc-900/25 bg-[#f2efe8]/90 text-zinc-900 transition-transform duration-150 hover:-translate-y-0.5 hover:border-amber-500 hover:text-amber-600 dark:border-white/20 dark:bg-[#111318]/90 dark:text-zinc-100 dark:hover:border-amber-500 dark:hover:text-amber-400 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <svg
                  className="h-[18px] w-[18px]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                </svg>
              </a>

              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Abhisek Nag's GitHub profile"
                title="GitHub"
                className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-lg border border-zinc-900/25 bg-[#f2efe8]/90 text-zinc-900 transition-transform duration-150 hover:-translate-y-0.5 hover:border-amber-500 hover:text-amber-600 dark:border-white/20 dark:bg-[#111318]/90 dark:text-zinc-100 dark:hover:border-amber-500 dark:hover:text-amber-400 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <svg
                  className="h-[18px] w-[18px]"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21C9.5 20.77 9.5 20.14 9.5 19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26C14.5 19.6 14.5 20.68 14.5 21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Right column reserves exact live DOM anchor for the 3D Hero Robot + Expanding World Bubbles */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-center justify-end">
          <div className="relative w-full min-h-[450px]">
            <div data-stage-slot="core" className="h-[450px] w-full" aria-hidden="true" />
            <HeroPersonaBubbles expanded={isCoreExploded} variant="desktop" />
          </div>
          <button
            type="button"
            data-testid="hero-expand-toggle"
            onClick={onToggleCoreExplode}
            aria-pressed={isCoreExploded}
            className="relative z-20 mt-3 rounded-lg border border-zinc-900/15 bg-[#e6e3dc]/90 px-3 py-1 font-mono-tabular text-[11px] font-medium text-zinc-700 transition-colors hover:border-amber-500 hover:text-amber-600 dark:border-white/15 dark:bg-[#090a0d]/90 dark:text-zinc-300 dark:hover:text-amber-400"
          >
            {isCoreExploded ? 'Collapse skills & hobbies bubbles' : 'Click robot to expand bubbles'}
          </button>
        </div>
      </div>

      {/* Bottom unboxed hairline proof strip */}
      <div className="mt-8 grid grid-cols-1 gap-5 border-t border-zinc-900/15 pt-6 dark:border-white/15 sm:grid-cols-2 lg:grid-cols-4">
        {PROOF_METRICS.map((metric) => (
          <div key={metric.label} className="rounded-lg bg-[#e6e3dc]/76 p-2 dark:bg-[#090a0d]/72 lg:bg-transparent lg:p-0 dark:lg:bg-transparent">
            <div className="font-mono-tabular text-2xl font-bold tracking-tight text-zinc-950 dark:text-white md:text-3xl">
              {metric.value}
            </div>
            <div className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {metric.label}
            </div>
            <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              {metric.context}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
