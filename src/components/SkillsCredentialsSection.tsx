import { ArrowDown, ArrowRight, ExternalLink, Lock, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  EDUCATION,
  SKILL_DESCRIPTIONS,
  SUPPORTING_TOOLS,
  type CredentialItem,
} from '../data/cvData';
import {
  filterCredentials,
  filterSkillBreakdown,
  type SkillFilterId,
} from '../utils/portfolioLogic';
import { clamp01 } from '../utils/scrollChoreography';
import { Skill3DIcon } from './Skill3DIcon';

const PRIMARY_SKILL_FILTERS: Array<{
  id: SkillFilterId;
  label: string;
  isPlatformFocus?: boolean;
}> = [
  { id: 'all', label: 'All Pillars' },
  { id: 'databricks', label: 'Databricks', isPlatformFocus: true },
  { id: 'dataiku', label: 'Dataiku DSS', isPlatformFocus: true },
];

const DOMAIN_SKILL_FILTERS: Array<{ id: SkillFilterId; label: string }> = [
  { id: 'platforms', label: 'Data Platforms' },
  { id: 'ai-genai', label: 'ML & GenAI' },
  { id: 'languages', label: 'Python, SQL & Stats' },
];

const CREDENTIAL_FILTERS: Array<{ id: 'all' | CredentialItem['group']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'databricks', label: 'Databricks (5 + 31)' },
  { id: 'dataiku-ibm', label: 'Dataiku & IBM' },
  { id: 'honors', label: 'Awards & Honors' },
];

const HEADER_OFFSET_PX = 70;

// Short rest plateau on both ends so each panel settles cleanly before/after gliding
function easeTrackProgress(raw: number): number {
  const inner = clamp01((raw - 0.06) / 0.88);
  return inner * inner * (3 - 2 * inner);
}

interface SkillsCredentialsSectionProps {
  isModelExploded: boolean;
  onToggleModelExplode: () => void;
}

export function SkillsCredentialsSection({
  isModelExploded,
  onToggleModelExplode,
}: SkillsCredentialsSectionProps) {
  const [skillFilter, setSkillFilter] = useState<SkillFilterId>('all');
  const [activeSkill, setActiveSkill] = useState<string | null>('Databricks');
  const [credFilter, setCredFilter] = useState<'all' | CredentialItem['group']>('all');
  const [hoveredCredId, setHoveredCredId] = useState<string | null>(null);
  const [trackProgress, setTrackProgress] = useState(0);

  const sectionWrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const lastReportedRef = useRef<number>(0);

  const skillBreakdown = filterSkillBreakdown(skillFilter, SUPPORTING_TOOLS);
  const visibleSkillGroups = skillBreakdown.groups;
  const visibleCredentials = filterCredentials(credFilter);

  // Smooth scroll-linked horizontal track glide on desktop (lg+)
  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const applyTransform = () => {
      const wrapper = sectionWrapperRef.current;
      const track = trackRef.current;
      if (!wrapper || !track) return;

      const isDesktop = window.innerWidth >= 1024;
      if (!isDesktop) {
        track.style.transform = '';
        if (fillRef.current) fillRef.current.style.transform = 'scaleX(0)';
        return;
      }

      const headerEl = document.querySelector('header');
      const headerH = headerEl ? headerEl.getBoundingClientRect().height : HEADER_OFFSET_PX;
      const rect = wrapper.getBoundingClientRect();
      const stickyViewH = Math.max(1, window.innerHeight - headerH);
      const maxTravel = Math.max(1, rect.height - stickyViewH);
      const raw = clamp01((headerH - rect.top) / maxTravel);
      const eased = prefersReduced ? (raw < 0.5 ? 0 : 1) : easeTrackProgress(raw);

      track.style.transform = `translate3d(${-eased * 50}%, 0, 0)`;
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${Math.max(0.06, eased)})`;
      }

      if (Math.abs(eased - lastReportedRef.current) > 0.02) {
        lastReportedRef.current = eased;
        setTrackProgress(eased);
      }
    };

    const scheduleUpdate = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyTransform);
    };

    applyTransform();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const scrollToPanel = (target: 'skills' | 'credentials') => {
    const wrapper = sectionWrapperRef.current;
    if (!wrapper) return;
    if (window.innerWidth < 1024) {
      const el = document.getElementById(target === 'skills' ? 'skills' : 'credentials-panel');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const headerEl = document.querySelector('header');
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : HEADER_OFFSET_PX;
    const stickyViewH = Math.max(1, window.innerHeight - headerH);
    const maxTravel = Math.max(1, wrapper.offsetHeight - stickyViewH);
    const wrapperTop = wrapper.getBoundingClientRect().top + window.scrollY;
    const destination =
      target === 'skills' ? wrapperTop - headerH : wrapperTop - headerH + maxTravel * 0.96;
    window.scrollTo({ top: Math.max(0, destination), behavior: 'smooth' });
  };

  const handleSelectSkillFilter = (nextFilter: SkillFilterId) => {
    setSkillFilter(nextFilter);
    const nextBreakdown = filterSkillBreakdown(nextFilter, SUPPORTING_TOOLS);
    if (nextFilter === 'databricks' || nextFilter === 'dataiku') {
      setActiveSkill(nextBreakdown.preferredSkill);
      return;
    }
    const stillVisible =
      activeSkill !== null &&
      nextBreakdown.groups.some((group) => group.items.includes(activeSkill));
    if (!stillVisible) {
      setActiveSkill(nextBreakdown.preferredSkill);
    }
  };

  const handleSelectSkill = (item: string) => {
    setActiveSkill((prev) => (prev === item ? null : item));
  };

  const supportingToolsHeading =
    skillFilter === 'databricks'
      ? 'Paired cloud & delivery tools:'
      : skillFilter === 'dataiku'
      ? 'Paired analytics & delivery tools:'
      : 'Other tools:';

  const isOnCredentials = trackProgress >= 0.5;

  return (
    <div
      id="skills"
      ref={sectionWrapperRef}
      className="relative z-10 lg:h-[235vh]"
    >
      {/* Hash navigation anchor marker mapped to track end on desktop */}
      <span
        id="credentials"
        className="hidden lg:block absolute left-0 h-0 w-0"
        style={{ top: 'calc(100% - 100vh + 70px)' }}
        aria-hidden="true"
      />

      {/* Sticky Viewport on Desktop — slides horizontally between 05 Data Science Toolkit & School & Badges */}
      <div className="lg:sticky lg:top-[70px] lg:h-[calc(100vh-70px)] lg:overflow-x-clip lg:overflow-y-hidden lg:flex lg:flex-col lg:justify-center lg:pb-12">
        <div
          ref={trackRef}
          className="flex flex-col lg:w-[200%] lg:flex-row lg:items-center lg:will-change-transform"
        >
          {/* PANEL 1 — Chapter 05: Data Science Toolkit (card on LEFT, 3D Data Lifecycle on RIGHT) */}
          <section
            aria-label="05 Data Science Toolkit"
            className="w-full lg:w-1/2 lg:shrink-0 px-6 py-14 lg:py-2"
          >
            <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/95 p-4 md:px-5 md:py-3.5 dark:border-white/12 dark:bg-[#0f1116]/95 lg:max-h-[calc(100vh-136px)] lg:overflow-y-auto">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
                    05 · Data Science Toolkit
                  </div>
                  <span
                    data-testid="skills-filter-summary"
                    className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400"
                  >
                    {skillBreakdown.contextSummary}
                  </span>
                </div>
                <h2 className="mt-0.5 font-display text-2xl font-black tracking-tight text-zinc-950 dark:text-white md:text-[30px] lg:leading-tight">
                  What I actually use.
                </h2>
                <p className="mt-1 max-w-2xl text-[12px] leading-snug text-zinc-700 dark:text-zinc-300">
                  My core work turns raw tables into dependable ML models, statistical checks, and grounded AI agents. I&apos;m especially proficient on platforms like Databricks and Dataiku DSS — pairing Spark ML, feature engineering, Python, and SQL for production.
                </p>

                <div
                  role="group"
                  aria-label="Filter technical skills"
                  className="mt-2.5 flex flex-wrap items-center gap-1.5"
                >
                  {PRIMARY_SKILL_FILTERS.map((f) => {
                    const active = skillFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`skill-filter-${f.id}`}
                        onClick={() => handleSelectSkillFilter(f.id)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'bg-amber-500 text-zinc-950'
                            : f.isPlatformFocus
                            ? 'border border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300 dark:hover:bg-amber-400/20'
                            : 'bg-zinc-900/8 text-zinc-700 hover:bg-zinc-900/15 dark:bg-white/8 dark:text-zinc-300 dark:hover:bg-white/15'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}

                  <span
                    aria-hidden="true"
                    className="mx-0.5 hidden h-4 w-px bg-zinc-900/15 dark:bg-white/15 sm:inline-block"
                  />

                  {DOMAIN_SKILL_FILTERS.map((f) => {
                    const active = skillFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`skill-filter-${f.id}`}
                        onClick={() => handleSelectSkillFilter(f.id)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-900/8 text-zinc-700 hover:bg-zinc-900/15 dark:bg-white/8 dark:text-zinc-300 dark:hover:bg-white/15'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}

                  {skillFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleSelectSkillFilter('all')}
                      className="ml-auto font-mono-tabular text-[11px] font-semibold text-amber-700 underline-offset-2 hover:underline dark:text-amber-400 whitespace-nowrap shrink-0"
                    >
                      Reset to all
                    </button>
                  )}
                </div>

                <div
                  className={`mt-2.5 border-t border-zinc-900/12 pt-2 dark:border-white/12 ${
                    visibleSkillGroups.length > 1
                      ? 'grid grid-cols-1 gap-x-4 gap-y-2 lg:grid-cols-[1.42fr_1fr]'
                      : 'space-y-2'
                  }`}
                >
                  {visibleSkillGroups.map((group, idx) => {
                    const groupActiveSkill =
                      activeSkill && group.items.includes(activeSkill) ? activeSkill : null;
                    const spanFull = visibleSkillGroups.length <= 1 || idx === 0;

                    return (
                      <div
                        key={group.id}
                        className={`${
                          spanFull ? 'lg:col-span-2' : ''
                        } ${
                          idx > 0
                            ? 'border-t border-zinc-900/12 pt-2.5 dark:border-white/12'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-sm font-extrabold text-zinc-950 dark:text-white">
                            {String(idx + 1).padStart(2, '0')} · {group.category}
                          </h3>
                          {group.id === 'platforms' && (
                            <span className="font-mono-tabular text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                              {skillFilter === 'databricks'
                                ? 'Databricks Lakehouse Ecosystem'
                                : skillFilter === 'dataiku'
                                ? 'Dataiku DSS Enterprise Studio'
                                : 'Core Proficiency · Databricks & Dataiku DSS'}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                          {group.description}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {group.items.map((item) => {
                            const selected = item === activeSkill;
                            const highlightedPlatform =
                              item === 'Databricks' || item === 'Dataiku DSS';
                            return (
                              <button
                                key={item}
                                type="button"
                                onClick={() => handleSelectSkill(item)}
                                aria-expanded={selected}
                                className={`rounded border px-1.5 py-[2px] text-[10.5px] leading-tight font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-500 ${
                                  selected
                                    ? 'border-amber-500 bg-amber-500 text-zinc-950 font-semibold'
                                    : highlightedPlatform
                                    ? 'border-amber-500/45 bg-amber-500/12 text-amber-800 hover:border-amber-500 dark:text-amber-300'
                                    : 'border-zinc-900/15 bg-zinc-900/[0.03] text-zinc-800 hover:border-amber-500 dark:border-white/12 dark:bg-white/[0.03] dark:text-zinc-200 dark:hover:border-amber-500'
                                }`}
                              >
                                {item}
                              </button>
                            );
                          })}
                        </div>

                        {groupActiveSkill && (
                          <div
                            data-testid="active-skill-detail"
                            className="mt-1.5 flex items-center gap-3 rounded-xl border border-amber-500/35 bg-zinc-900/[0.04] px-2.5 py-1.5 dark:bg-white/[0.04]"
                          >
                            <Skill3DIcon skill={groupActiveSkill} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-xs font-extrabold text-amber-700 dark:text-amber-400">
                                  {groupActiveSkill}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setActiveSkill(null)}
                                  aria-label={`Close ${groupActiveSkill} details`}
                                  className="inline-flex h-5 w-5 items-center justify-center rounded text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-snug text-zinc-700 dark:text-zinc-300">
                                {SKILL_DESCRIPTIONS[groupActiveSkill]}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {skillBreakdown.supportingTools.length > 0 && (
                  <div
                    data-testid="supporting-tools-row"
                    className="mt-2 border-t border-zinc-900/10 pt-2 font-mono-tabular text-[10px] leading-snug text-zinc-600 dark:border-white/10 dark:text-zinc-400"
                  >
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      {supportingToolsHeading}
                    </span>{' '}
                    {skillBreakdown.supportingTools.join(' · ')}
                  </div>
                )}
              </div>

              {/* Open Right Window for 3D End-to-End Data Lifecycle */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div
                  data-stage-slot="skills"
                  data-stage-dynamic="true"
                  className="h-[220px] w-full lg:h-auto lg:min-h-[468px]"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={onToggleModelExplode}
                  aria-pressed={isModelExploded}
                  className="relative z-20 mt-6 rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
                >
                  {isModelExploded ? 'Click model to assemble' : 'Click 3D model to explode'}
                </button>
              </div>
            </div>
          </section>

          {/* PANEL 2 — School & Badges: Degrees, certs, and recognition */}
          <section
            id="credentials-panel"
            aria-label="School and Badges"
            className="w-full lg:w-1/2 lg:shrink-0 px-6 py-14 lg:py-2"
          >
            <div className="mx-auto w-full max-w-[1380px] rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/95 p-5 md:p-6 dark:border-white/12 dark:bg-[#0f1116]/95">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
                    School &amp; Badges
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-zinc-950 dark:text-white md:text-3xl lg:text-[34px] lg:leading-tight">
                    Degrees, certs, and recognition.
                  </h2>
                </div>

                <div
                  role="group"
                  aria-label="Filter certifications and honors"
                  className="flex flex-wrap gap-1.5"
                >
                  {CREDENTIAL_FILTERS.map((f) => {
                    const active = credFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setCredFilter(f.id)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-900/8 text-zinc-700 hover:bg-zinc-900/15 dark:bg-white/8 dark:text-zinc-300 dark:hover:bg-white/15'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Education Row */}
              <div className="mt-4 grid grid-cols-1 gap-4 border-y border-zinc-900/12 py-3.5 dark:border-white/12 md:grid-cols-2">
                {EDUCATION.map((edu) => (
                  <div key={edu.id} className="flex flex-col justify-between gap-1">
                    <div className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                      {edu.period}
                    </div>
                    <h3 className="font-display text-lg font-extrabold leading-snug text-zinc-950 dark:text-white md:text-xl">
                      {edu.institution}
                    </h3>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-zinc-700 dark:text-zinc-300 md:text-[13px]">
                      <span className="font-medium">{edu.degree}</span>
                      <span className="font-mono-tabular text-[11px] font-bold text-amber-700 dark:text-amber-400">
                        CGPA {edu.cgpa}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Certifications Grid */}
              <div
                className={`mt-4 grid grid-cols-1 gap-x-5 gap-y-3.5 sm:grid-cols-2 ${
                  visibleCredentials.length <= 2
                    ? 'lg:grid-cols-2'
                    : visibleCredentials.length === 3 || visibleCredentials.length === 6
                    ? 'lg:grid-cols-3'
                    : 'lg:grid-cols-4'
                }`}
              >
                {visibleCredentials.map((cred, idx) => {
                  const isHovered = hoveredCredId === cred.id;
                  const colCount =
                    visibleCredentials.length <= 2
                      ? 2
                      : visibleCredentials.length === 3 || visibleCredentials.length === 6
                      ? 3
                      : 4;
                  const alignRightOnDesktop = idx % colCount >= Math.ceil(colCount / 2);
                  const openDownwardOnDesktop = idx < colCount;

                  return (
                    <article
                      key={cred.id}
                      data-testid={`cred-card-${cred.id}`}
                      onMouseEnter={() => setHoveredCredId(cred.id)}
                      onMouseLeave={() =>
                        setHoveredCredId((prev) => (prev === cred.id ? null : prev))
                      }
                      onFocus={() => setHoveredCredId(cred.id)}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) {
                          setHoveredCredId((prev) => (prev === cred.id ? null : prev));
                        }
                      }}
                      className="group relative border-t border-zinc-900/12 pt-2.5 transition-colors hover:border-amber-500/70 dark:border-white/12 dark:hover:border-amber-400/60"
                    >
                      {isHovered && (
                        <div
                          data-testid="credential-hover-popup"
                          role="region"
                          aria-label={`${cred.title} credential webpage preview`}
                          className={`absolute z-30 ${
                            openDownwardOnDesktop ? 'top-full pt-2' : 'bottom-full pb-2'
                          } ${
                            cred.previewImageUrl
                              ? 'w-[min(24rem,calc(100vw-3rem))]'
                              : 'w-72 max-w-[calc(100vw-3rem)]'
                          } ${
                            alignRightOnDesktop
                              ? 'left-0 lg:left-auto lg:right-0'
                              : 'left-0'
                          }`}
                        >
                          {cred.previewImageUrl ? (
                            <div className="overflow-hidden rounded-xl border border-amber-500/50 bg-[#fbf9f4] shadow-2xl dark:border-amber-400/40 dark:bg-[#14171f]">
                              <div className="flex items-center justify-between gap-2 border-b border-zinc-900/10 bg-zinc-900/[0.06] px-3 py-2 dark:border-white/10 dark:bg-white/[0.05]">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                                    <span className="h-2 w-2 rounded-full bg-zinc-400/70 dark:bg-zinc-600" />
                                    <span className="h-2 w-2 rounded-full bg-zinc-400/70 dark:bg-zinc-600" />
                                    <span className="h-2 w-2 rounded-full bg-amber-500/80" />
                                  </span>
                                  <Lock
                                    className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate font-mono-tabular text-[11px] text-zinc-700 dark:text-zinc-300">
                                    {cred.credentialUrl?.replace(/^https?:\/\//, '')}
                                  </span>
                                </div>
                                {cred.credentialUrl && (
                                  <a
                                    href={cred.credentialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex shrink-0 items-center gap-1 font-mono-tabular text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                                  >
                                    Open
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>

                              <a
                                href={cred.credentialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block aspect-[16/10] w-full overflow-hidden bg-white focus-visible:outline-2 focus-visible:outline-amber-500"
                              >
                                <img
                                  src={cred.previewImageUrl}
                                  alt={`${cred.title} official verification webpage`}
                                  className="h-full w-full object-cover object-top"
                                />
                              </a>

                              <div className="flex items-center justify-between gap-3 border-t border-zinc-900/10 px-3 py-2 dark:border-white/10">
                                <div className="min-w-0">
                                  <div className="truncate font-mono-tabular text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                                    {cred.credentialPlatform ?? cred.issuer}
                                  </div>
                                  {cred.credentialId && (
                                    <code className="block truncate font-mono-tabular text-[10px] text-zinc-700 dark:text-zinc-300">
                                      {cred.credentialId}
                                    </code>
                                  )}
                                </div>
                                {cred.credentialUrl && (
                                  <a
                                    href={cred.credentialUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-500 px-2 py-1 font-mono-tabular text-[11px] font-bold text-zinc-950 transition-colors hover:bg-amber-400"
                                  >
                                    Visit page
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-amber-500/45 bg-[#fbf9f4] p-3.5 shadow-xl dark:border-amber-400/35 dark:bg-[#14171f]">
                              <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{cred.credentialPlatform ?? cred.issuer}</span>
                              </div>
                              <div className="mt-1.5 font-display text-sm font-bold leading-snug text-zinc-950 dark:text-white">
                                {cred.title}
                              </div>
                              {cred.credentialId && (
                                <div className="mt-2 rounded-lg border border-zinc-900/10 bg-zinc-900/[0.04] px-2.5 py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
                                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                    Credential Details
                                  </div>
                                  <code className="mt-0.5 block break-all font-mono-tabular text-[10px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                                    {cred.credentialId}
                                  </code>
                                </div>
                              )}
                              {cred.credentialUrl && (
                                <a
                                  href={cred.credentialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2.5 inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 rounded-sm"
                                >
                                  View verified credential
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <div className="font-mono-tabular text-[11px] text-amber-700 dark:text-amber-400 truncate">
                          {cred.issuer} · {cred.yearOrDetail}
                        </div>
                        {cred.credentialUrl && (
                          <a
                            href={cred.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Verify ${cred.title}`}
                            className="inline-flex shrink-0 items-center gap-1 font-mono-tabular text-[10px] font-semibold text-zinc-600 transition-colors hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400"
                          >
                            Verify
                            <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-[13.5px] font-bold leading-tight text-zinc-950 dark:text-white">
                        {cred.credentialUrl ? (
                          <a
                            href={cred.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition-colors hover:text-amber-600 dark:hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 rounded-sm"
                          >
                            {cred.title}
                          </a>
                        ) : (
                          cred.title
                        )}
                      </h3>
                      <p className="mt-1 text-[11px] leading-snug text-zinc-600 dark:text-zinc-400">
                        {cred.notes}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Desktop horizontal scroll rail pinned inside bottom edge of sticky viewport */}
        <div className="hidden lg:flex lg:absolute lg:bottom-3 lg:left-1/2 lg:-translate-x-1/2 lg:z-20 w-[calc(100%-3rem)] max-w-[1332px] items-center justify-between gap-6 rounded-lg border border-zinc-900/12 bg-[#f2efe8]/92 px-4 py-1.5 font-mono-tabular text-[11px] dark:border-white/12 dark:bg-[#0f1116]/92">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => scrollToPanel('skills')}
              aria-pressed={!isOnCredentials}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                !isOnCredentials
                  ? 'text-amber-700 font-semibold dark:text-amber-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              05 · Data Science Toolkit
            </button>
            <div className="h-[2px] w-28 overflow-hidden rounded-full bg-zinc-900/15 dark:bg-white/15" aria-hidden="true">
              <div
                ref={fillRef}
                className="h-full w-full origin-left bg-amber-500"
                style={{ transform: 'scaleX(0.06)' }}
              />
            </div>
            <button
              type="button"
              onClick={() => scrollToPanel('credentials')}
              aria-pressed={isOnCredentials}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                isOnCredentials
                  ? 'text-amber-700 font-semibold dark:text-amber-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              School &amp; Badges
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
            {isOnCredentials ? (
              <>
                <ArrowDown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>Scroll to continue</span>
              </>
            ) : (
              <>
                <span>Scroll sideways to School &amp; Badges</span>
                <ArrowRight className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
