import { Award, Bike, BrainCircuit, Cpu, Database, Gamepad2, GraduationCap, Sparkles } from 'lucide-react';
import type { ComponentType } from 'react';

export interface PersonaBubble {
  id: string;
  eyebrow: string;
  label: string;
  detail: string;
  href: string;
  accent: 'amber' | 'cyan' | 'emerald';
  positionClass: string;
  collapsedOffsetClass: string;
  floatVariant: 'a' | 'b';
  delayMs: number;
  lineStart: [number, number];
  lineEnd: [number, number];
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export const HERO_PERSONA_BUBBLES: PersonaBubble[] = [
  {
    id: 'databricks',
    eyebrow: 'Platform · 5x',
    label: 'Databricks',
    detail: 'Spark ML · Delta',
    href: '#skills',
    accent: 'amber',
    positionClass: 'top-[2%] -left-[4%]',
    collapsedOffsetClass: 'translate-x-28 translate-y-24',
    floatVariant: 'a',
    delayMs: 20,
    lineStart: [50, 50],
    lineEnd: [12, 10],
    Icon: Database,
  },
  {
    id: 'dataiku',
    eyebrow: 'Studio · 6x',
    label: 'Dataiku DSS',
    detail: 'AutoML · MLOps',
    href: '#skills',
    accent: 'cyan',
    positionClass: 'top-[2%] -right-[4%]',
    collapsedOffsetClass: '-translate-x-28 translate-y-24',
    floatVariant: 'b',
    delayMs: 65,
    lineStart: [50, 50],
    lineEnd: [88, 10],
    Icon: Cpu,
  },
  {
    id: 'genai',
    eyebrow: 'Core Work',
    label: 'Data Projects',
    detail: 'SQL & AI Agents',
    href: '#datamind',
    accent: 'emerald',
    positionClass: 'top-[25%] -left-[7%]',
    collapsedOffsetClass: 'translate-x-36 translate-y-10',
    floatVariant: 'b',
    delayMs: 110,
    lineStart: [50, 50],
    lineEnd: [10, 32],
    Icon: BrainCircuit,
  },
  {
    id: 'v4star',
    eyebrow: 'v4c.ai Honor',
    label: 'V4Star Award',
    detail: 'Data Scientist',
    href: '#experience',
    accent: 'amber',
    positionClass: 'top-[25%] -right-[6%]',
    collapsedOffsetClass: '-translate-x-36 translate-y-10',
    floatVariant: 'a',
    delayMs: 155,
    lineStart: [50, 50],
    lineEnd: [90, 32],
    Icon: Award,
  },
  {
    id: 'edu',
    eyebrow: 'Education',
    label: 'IIT Ropar AI',
    detail: 'Minor · 9.02 CSE',
    href: '#credentials',
    accent: 'cyan',
    positionClass: 'bottom-[24%] -left-[7%]',
    collapsedOffsetClass: 'translate-x-36 -translate-y-10',
    floatVariant: 'a',
    delayMs: 200,
    lineStart: [50, 50],
    lineEnd: [10, 68],
    Icon: GraduationCap,
  },
  {
    id: 'bikes',
    eyebrow: 'Hobby · Road',
    label: 'Riding India',
    detail: 'Highway trips',
    href: '#hobbies',
    accent: 'emerald',
    positionClass: 'bottom-[24%] -right-[6%]',
    collapsedOffsetClass: '-translate-x-36 -translate-y-10',
    floatVariant: 'b',
    delayMs: 245,
    lineStart: [50, 50],
    lineEnd: [90, 68],
    Icon: Bike,
  },
  {
    id: 'ainews',
    eyebrow: 'Hobby · AI',
    label: 'AI Tech Radar',
    detail: 'Papers & tools',
    href: '#hobbies',
    accent: 'amber',
    positionClass: 'bottom-[1%] -left-[3%]',
    collapsedOffsetClass: 'translate-x-28 -translate-y-24',
    floatVariant: 'b',
    delayMs: 290,
    lineStart: [50, 50],
    lineEnd: [14, 91],
    Icon: Sparkles,
  },
  {
    id: 'anime',
    eyebrow: 'Hobby · Downtime',
    label: 'Games & Anime',
    detail: 'Worlds & stories',
    href: '#hobbies',
    accent: 'cyan',
    positionClass: 'bottom-[1%] -right-[3%]',
    collapsedOffsetClass: '-translate-x-28 -translate-y-24',
    floatVariant: 'a',
    delayMs: 335,
    lineStart: [50, 50],
    lineEnd: [86, 91],
    Icon: Gamepad2,
  },
];

const ACCENT_STYLES: Record<
  PersonaBubble['accent'],
  { border: string; iconBg: string; eyebrow: string }
> = {
  amber: {
    border: 'border-amber-500/45 hover:border-amber-400',
    iconBg: 'bg-amber-500/18 text-amber-700 dark:text-amber-300',
    eyebrow: 'text-amber-700 dark:text-amber-400',
  },
  cyan: {
    border: 'border-sky-500/45 hover:border-sky-400',
    iconBg: 'bg-sky-500/18 text-sky-700 dark:text-sky-300',
    eyebrow: 'text-sky-700 dark:text-sky-400',
  },
  emerald: {
    border: 'border-emerald-500/45 hover:border-emerald-400',
    iconBg: 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300',
    eyebrow: 'text-emerald-700 dark:text-emerald-400',
  },
};

interface HeroPersonaBubblesProps {
  expanded: boolean;
  variant: 'desktop' | 'mobile';
}

export function HeroPersonaBubbles({ expanded, variant }: HeroPersonaBubblesProps) {
  if (variant === 'mobile') {
    if (!expanded) return null;
    return (
      <div
        data-testid="hero-bubbles-mobile"
        className="mb-4 grid grid-cols-2 gap-2"
      >
        {HERO_PERSONA_BUBBLES.map((bubble) => {
          const style = ACCENT_STYLES[bubble.accent];
          const Icon = bubble.Icon;
          return (
            <a
              key={bubble.id}
              href={bubble.href}
              style={{ transitionDelay: `${bubble.delayMs}ms` }}
              className={`group flex items-center gap-2 rounded-2xl border ${style.border} bg-[#f5f2eb]/95 px-2.5 py-2 shadow-lg transition-all duration-300 hover:-translate-y-0.5 dark:bg-[#10131a]/95`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden={true} />
              </span>
              <span className="min-w-0">
                <span className={`block font-mono-tabular text-[9px] font-semibold uppercase tracking-wide ${style.eyebrow}`}>
                  {bubble.eyebrow}
                </span>
                <span className="block truncate font-display text-xs font-extrabold text-zinc-950 dark:text-white">
                  {bubble.label}
                </span>
              </span>
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <div
      data-testid="hero-bubbles-desktop"
      aria-hidden={!expanded}
      className="pointer-events-none absolute inset-0 z-10 overflow-visible"
    >
      {/* Subtle radial dashed connector lines from character center toward expanded bubbles */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`h-full w-full transition-opacity duration-500 ${
          expanded ? 'opacity-45' : 'opacity-0'
        }`}
      >
        {HERO_PERSONA_BUBBLES.map((bubble) => (
          <line
            key={bubble.id}
            x1={bubble.lineStart[0]}
            y1={bubble.lineStart[1]}
            x2={bubble.lineEnd[0]}
            y2={bubble.lineEnd[1]}
            stroke={
              bubble.accent === 'cyan'
                ? '#38bdf8'
                : bubble.accent === 'emerald'
                ? '#10b981'
                : '#f59e0b'
            }
            strokeWidth="0.32"
            strokeDasharray="1.4 1.6"
          />
        ))}
      </svg>

      {/* Spring-expanding floating skill, credential, career & hobby bubbles */}
      {HERO_PERSONA_BUBBLES.map((bubble) => {
        const style = ACCENT_STYLES[bubble.accent];
        const Icon = bubble.Icon;
        const floatClass =
          expanded && bubble.floatVariant === 'a'
            ? 'animate-bubble-float-a'
            : expanded && bubble.floatVariant === 'b'
            ? 'animate-bubble-float-b'
            : '';

        return (
          <div
            key={bubble.id}
            style={{
              transitionDelay: `${expanded ? bubble.delayMs : 0}ms`,
              transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            className={`absolute ${bubble.positionClass} transition-all duration-500 ${
              expanded
                ? 'pointer-events-auto scale-100 opacity-100 translate-x-0 translate-y-0'
                : `pointer-events-none scale-50 opacity-0 ${bubble.collapsedOffsetClass}`
            }`}
          >
            <a
              href={bubble.href}
              tabIndex={expanded ? 0 : -1}
              data-testid={`hero-bubble-${bubble.id}`}
              className={`group flex items-center gap-2.5 rounded-full border ${style.border} bg-[#f5f2eb]/95 py-1.5 pl-2 pr-3.5 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:-translate-y-0.5 dark:bg-[#10131a]/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${floatClass}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.iconBg}`}
              >
                <Icon className="h-4 w-4" aria-hidden={true} />
              </span>
              <span className="text-left leading-tight whitespace-nowrap">
                <span className={`block font-mono-tabular text-[9px] font-semibold uppercase tracking-wide ${style.eyebrow}`}>
                  {bubble.eyebrow}
                </span>
                <span className="block font-display text-xs font-extrabold text-zinc-950 dark:text-white">
                  {bubble.label}
                </span>
                <span className="block font-mono-tabular text-[10px] text-zinc-600 dark:text-zinc-400">
                  {bubble.detail}
                </span>
              </span>
            </a>
          </div>
        );
      })}
    </div>
  );
}
