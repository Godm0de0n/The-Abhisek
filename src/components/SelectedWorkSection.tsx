import { ArrowDown, ArrowRight, ArrowUpRight, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CASE_STUDIES, type ProjectCaseStudy } from '../data/cvData';
import { DATAMIND_PRESETS, runSimulatedSqlPipeline } from '../utils/portfolioLogic';
import { clamp01, type ChapterId } from '../utils/scrollChoreography';

interface OcrStage {
  id: string;
  step: string;
  tool: string;
  title: string;
  summary: string;
  inputSample: string;
  outputSample: string;
}

const ATTORNEY_MODULES: OcrStage[] = [
  {
    id: 'insight',
    step: '01',
    tool: 'Doc Insight',
    title: 'Understand dense paperwork in minutes',
    summary:
      'Upload a contract or legal file and let Genkit AI pull out the key points in plain language — saving you hours of squinting at legal jargon.',
    inputSample: 'Long, confusing legal file',
    outputSample: 'Clear, digestible AI takeaways',
  },
  {
    id: 'guidance',
    step: '02',
    tool: 'Legal Help',
    title: 'Quick clarity when a need comes up',
    summary:
      'Ask everyday legal questions and get structured AI guidance right away so you know what to ask or look for before talking to a lawyer.',
    inputSample: 'Everyday legal question',
    outputSample: 'Helpful, easy-to-follow guidance',
  },
  {
    id: 'locator',
    step: '03',
    tool: 'Lawyer Locator',
    title: 'Find real help without endless searching',
    summary:
      'When AI guidance is not enough and you need a real professional, quickly locate relevant lawyers inside the same app.',
    inputSample: 'Location & legal need',
    outputSample: 'Relevant lawyer connections',
  },
  {
    id: 'platform',
    step: '04',
    tool: 'Next.js + FB',
    title: 'Built for everyday speed & access',
    summary:
      'A clean, responsive Next.js, TypeScript, Tailwind & shadcn/ui app backed by Firebase Auth, Firestore, and Cloud Storage — led with 9 classmates.',
    inputSample: 'My project (10-student team)',
    outputSample: '+60% accuracy · ~7 hrs saved',
  },
];

interface SelectedWorkSectionProps {
  explodedMap: Partial<Record<ChapterId, boolean>>;
  onToggleModelExplode: (id: ChapterId) => void;
}

const HEADER_OFFSET_PX = 70;
// Short rest plateau on both ends so each case study settles cleanly before/after gliding
function easeTrackProgress(raw: number): number {
  const inner = clamp01((raw - 0.06) / 0.88);
  return inner * inner * (3 - 2 * inner);
}

export function SelectedWorkSection({
  explodedMap,
  onToggleModelExplode,
}: SelectedWorkSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(DATAMIND_PRESETS[0].id);
  const [simulateDropAttack, setSimulateDropAttack] = useState<boolean>(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [activeOcrStageId, setActiveOcrStageId] = useState<string>(ATTORNEY_MODULES[0].id);
  const [modalProject, setModalProject] = useState<ProjectCaseStudy | null>(null);
  const [trackProgress, setTrackProgress] = useState(0);

  const sectionWrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const lastReportedRef = useRef<number>(0);

  const datamind = CASE_STUDIES[0];
  const aiAttorney = CASE_STUDIES[1];
  const activePreset = DATAMIND_PRESETS.find((p) => p.id === selectedPresetId) ?? DATAMIND_PRESETS[0];
  const pipelineResult = simulateDropAttack
    ? runSimulatedSqlPipeline(selectedPresetId, 'DROP TABLE customers;')
    : runSimulatedSqlPipeline(selectedPresetId);
  const activeStage = ATTORNEY_MODULES.find((s) => s.id === activeOcrStageId) ?? ATTORNEY_MODULES[0];

  useEffect(() => {
    if (!modalProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalProject]);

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

  const scrollToPanel = (target: 'datamind' | 'attorney') => {
    const wrapper = sectionWrapperRef.current;
    if (!wrapper) return;
    if (window.innerWidth < 1024) {
      const el = document.getElementById(target);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const headerEl = document.querySelector('header');
    const headerH = headerEl ? headerEl.getBoundingClientRect().height : HEADER_OFFSET_PX;
    const stickyViewH = Math.max(1, window.innerHeight - headerH);
    const maxTravel = Math.max(1, wrapper.offsetHeight - stickyViewH);
    const wrapperTop = wrapper.getBoundingClientRect().top + window.scrollY;
    const destination =
      target === 'datamind' ? wrapperTop - headerH : wrapperTop - headerH + maxTravel * 0.96;
    window.scrollTo({ top: Math.max(0, destination), behavior: 'smooth' });
  };

  const handleTestDrop = () => {
    setSimulateDropAttack(true);
    setShakeKey((k) => k + 1);
  };

  const isOnAttorney = trackProgress >= 0.5;

  return (
    <div
      id="work"
      ref={sectionWrapperRef}
      className="relative z-10 lg:h-[235vh]"
    >
      {/* Hash navigation anchor markers mapped to track start and end */}
      <span id="datamind" className="hidden lg:block absolute top-0 left-0 h-0 w-0" aria-hidden="true" />
      <span
        id="attorney"
        className="hidden lg:block absolute left-0 h-0 w-0"
        style={{ top: 'calc(100% - 100vh + 70px)' }}
        aria-hidden="true"
      />

      {/* Sticky Viewport on Desktop — slides horizontally between 02 DataMind AI & 03 AI-Attorney */}
      <div className="lg:sticky lg:top-[70px] lg:h-[calc(100vh-70px)] lg:overflow-x-clip lg:overflow-y-hidden lg:flex lg:flex-col lg:justify-center lg:pb-12">
        <div
          ref={trackRef}
          className="flex flex-col lg:w-[200%] lg:flex-row lg:items-center lg:will-change-transform"
        >
          {/* PANEL 1 — Chapter 02: DataMind AI (3D model on LEFT, workbench on RIGHT) */}
          <section
            aria-label="02 DataMind AI"
            className="w-full lg:w-1/2 lg:shrink-0 px-6 py-14 lg:py-2"
          >
            <span id="datamind-mobile" className="sr-only">DataMind AI</span>
            <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              {/* Open Left Window for 3D Folder -> Website -> Dashboard Pipeline */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div
                  data-stage-slot="datamind"
                  data-stage-dynamic="true"
                  className="h-[220px] w-full lg:h-auto lg:min-h-[380px]"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onToggleModelExplode('datamind')}
                  aria-pressed={Boolean(explodedMap.datamind)}
                  className="relative z-20 mt-3 rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
                >
                  {explodedMap.datamind ? 'Click model to assemble' : 'Click 3D model to explode'}
                </button>
              </div>

              {/* Right Stage: Copy + Interactive Grounded SQL Workbench */}
              <article className="lg:col-span-7 rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/95 p-4 md:p-5 dark:border-white/12 dark:bg-[#0f1116]/95">
                <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="text-amber-600 dark:text-amber-400">02 · {datamind.period}</span>
                  <span aria-hidden="true">·</span>
                  <span>Everyday Data &amp; SQL Helper</span>
                </div>

                <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-zinc-950 dark:text-white md:text-3xl lg:text-[34px] lg:leading-tight">
                  {datamind.title}
                </h2>
                <p className="mt-0.5 text-sm font-medium text-amber-700 dark:text-amber-400">
                  {datamind.subtitle}
                </p>
                <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {datamind.architecture}
                </p>

                {/* Interactive Workbench Controls */}
                <div className="mt-3 border-t border-zinc-900/12 pt-3 dark:border-white/12">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DATAMIND_PRESETS.map((preset) => {
                      const active = !simulateDropAttack && preset.id === selectedPresetId;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setSimulateDropAttack(false);
                            setSelectedPresetId(preset.id);
                          }}
                          aria-pressed={active}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                            active
                              ? 'bg-amber-500 text-zinc-950'
                              : 'bg-zinc-900/8 text-zinc-700 hover:bg-zinc-900/15 dark:bg-white/8 dark:text-zinc-300 dark:hover:bg-white/15'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleTestDrop}
                      aria-pressed={simulateDropAttack}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        simulateDropAttack
                          ? 'border-red-500 bg-red-500/15 text-red-700 dark:text-red-300'
                          : 'border-red-500/40 text-red-700 hover:bg-red-500/10 dark:text-red-300'
                      }`}
                    >
                      Try DROP Attack
                    </button>
                  </div>

                  {/* Pipeline readout */}
                  <div
                    key={simulateDropAttack ? `shake-${shakeKey}` : selectedPresetId}
                    className={`mt-2.5 space-y-2 ${simulateDropAttack ? 'animate-guard-shake' : ''}`}
                  >
                    <div>
                      <div className="font-mono-tabular text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        1 · Planned SQL ({simulateDropAttack ? 'Blocked Test Payload' : activePreset.label})
                      </div>
                      <code className="mt-1 block overflow-x-auto rounded-lg bg-zinc-950 px-2.5 py-2 font-mono-tabular text-[11.5px] leading-snug text-zinc-100">
                        {pipelineResult.plannedSql}
                      </code>
                    </div>

                    <div
                      className={`flex items-start gap-2.5 text-xs font-medium ${
                        pipelineResult.status === 'blocked'
                          ? 'text-red-700 dark:text-red-300'
                          : 'text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {pipelineResult.status === 'blocked' ? (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        <strong className="font-semibold">
                          2 · SQL Guard ({pipelineResult.status === 'blocked' ? 'Blocked' : 'Passed'}):
                        </strong>{' '}
                        {pipelineResult.guardMessage}
                      </span>
                    </div>

                    {pipelineResult.status === 'executed' && selectedPresetId === 'fk-pk-joins' && (
                      <div className="overflow-x-auto pt-1">
                        <svg
                          viewBox="0 0 600 96"
                          className="h-20 w-full min-w-[440px]"
                          role="img"
                          aria-label="Discovered foreign-key to primary-key relationships"
                        >
                          <line
                            x1="150"
                            y1="48"
                            x2="225"
                            y2="48"
                            className="animate-dash-flow stroke-amber-500"
                            strokeWidth="2"
                          />
                          <line
                            x1="375"
                            y1="48"
                            x2="450"
                            y2="48"
                            className="animate-dash-flow stroke-sky-400"
                            strokeWidth="2"
                          />
                          <rect x="8" y="18" width="142" height="60" rx="8" className="fill-zinc-900 stroke-zinc-700" strokeWidth="1.5" />
                          <text x="79" y="42" textAnchor="middle" className="fill-zinc-100 text-[11px] font-bold">orders</text>
                          <text x="79" y="60" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">customer_id · FK</text>

                          <rect x="225" y="18" width="150" height="60" rx="8" className="fill-zinc-900 stroke-amber-500" strokeWidth="1.5" />
                          <text x="300" y="42" textAnchor="middle" className="fill-zinc-100 text-[11px] font-bold">customers</text>
                          <text x="300" y="60" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">id · PK (N:1)</text>

                          <rect x="450" y="18" width="142" height="60" rx="8" className="fill-zinc-900 stroke-zinc-700" strokeWidth="1.5" />
                          <text x="521" y="42" textAnchor="middle" className="fill-zinc-100 text-[11px] font-bold">payments</text>
                          <text x="521" y="60" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">order_id · 1:1</text>
                        </svg>
                      </div>
                    )}

                    {pipelineResult.rows.length > 0 && (
                      <div className="overflow-x-auto border-t border-zinc-900/12 pt-2 dark:border-white/12">
                        <table className="w-full text-left text-xs font-mono-tabular">
                          <thead>
                            <tr className="text-zinc-500 dark:text-zinc-400">
                              {pipelineResult.columns.map((col) => (
                                <th key={col} className="py-1 pr-4 font-medium">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-900/8 dark:divide-white/8 text-zinc-900 dark:text-zinc-200">
                            {pipelineResult.rows.map((row, idx) => (
                              <tr key={idx}>
                                {pipelineResult.columns.map((col) => (
                                  <td key={col} className="py-1 pr-4 whitespace-nowrap">
                                    {String(row[col])}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {pipelineResult.synthesis}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900/12 pt-3.5 dark:border-white/12">
                  <span className="font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                    {datamind.stack.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalProject(datamind)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  >
                    <span>Read the full story</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>
          </section>

          {/* PANEL 2 — Chapter 03: AI-Attorney (card on LEFT, 3D Legal OCR on RIGHT) */}
          <section
            aria-label="03 AI-Attorney"
            className="w-full lg:w-1/2 lg:shrink-0 px-6 py-14 lg:py-4"
          >
            <div className="mx-auto grid w-full max-w-[1380px] grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              {/* Left Stage: Copy + 4-Stage OCR Lens Pipeline */}
              <article className="lg:col-span-7 rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/95 p-5 md:p-7 dark:border-white/12 dark:bg-[#0f1116]/95">
                <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="text-amber-600 dark:text-amber-400">03 · {aiAttorney.period}</span>
                  <span aria-hidden="true">·</span>
                  <span>Everyday Legal Helper</span>
                </div>

                <h2 className="mt-2 font-display text-3xl font-black tracking-tight text-zinc-950 dark:text-white md:text-4xl">
                  {aiAttorney.title}
                </h2>
                <p className="mt-1.5 text-sm font-medium text-amber-700 dark:text-amber-400 md:text-base">
                  {aiAttorney.subtitle}
                </p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {aiAttorney.architecture}
                </p>

                {/* 4-Stage Pipeline Selector */}
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ATTORNEY_MODULES.map((stage) => {
                    const active = stage.id === activeOcrStageId;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => setActiveOcrStageId(stage.id)}
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                          active
                            ? 'border-amber-500 bg-amber-500 text-zinc-950'
                            : 'border-zinc-900/12 bg-white/50 text-zinc-700 hover:border-amber-500/60 dark:border-white/12 dark:bg-white/5 dark:text-zinc-300'
                        }`}
                      >
                        <div className="font-mono-tabular text-[11px] font-bold opacity-80">
                          {stage.step} · {stage.tool}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-zinc-900/12 pt-4 dark:border-white/12">
                  <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-white md:text-xl">
                    {activeStage.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {activeStage.summary}
                  </p>

                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs font-mono-tabular">
                    <div className="border-t border-zinc-900/12 pt-2 dark:border-white/12">
                      <div className="text-zinc-500 dark:text-zinc-400">In</div>
                      <div className="mt-0.5 text-zinc-900 dark:text-zinc-100">{activeStage.inputSample}</div>
                    </div>
                    <div className="border-t border-amber-500/50 pt-2">
                      <div className="text-amber-700 dark:text-amber-400">Out</div>
                      <div className="mt-0.5 text-zinc-900 dark:text-zinc-100">{activeStage.outputSample}</div>
                    </div>
                  </div>
                </div>

                {/* Verified Impact Strip */}
                <div className="mt-5 grid grid-cols-3 gap-4 border-t border-zinc-900/12 pt-4 dark:border-white/12">
                  <div>
                    <div className="font-mono-tabular text-2xl font-bold text-amber-600 dark:text-amber-400">
                      +60%
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">Accuracy jump</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-2xl font-bold text-zinc-950 dark:text-white">
                      ~7 hrs
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">Paperwork saved</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-2xl font-bold text-zinc-950 dark:text-white">
                      10
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">Student team</div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900/12 pt-4 dark:border-white/12">
                  <span className="font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                    {aiAttorney.stack.join(' · ')}
                  </span>
                  <div className="flex items-center gap-4">
                    {aiAttorney.repoUrl && (
                      <a
                        href={aiAttorney.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 hover:text-amber-600 dark:text-zinc-300 dark:hover:text-amber-400 whitespace-nowrap shrink-0"
                      >
                        <span>GitHub</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setModalProject(aiAttorney)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                    >
                      <span>Read the full story</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Open Right Window for 3D Legal OCR Scanner */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div
                  data-stage-slot="attorney"
                  data-stage-dynamic="true"
                  className="h-[220px] w-full lg:h-auto lg:min-h-[430px]"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onToggleModelExplode('attorney')}
                  aria-pressed={Boolean(explodedMap.attorney)}
                  className="relative z-20 mt-4 rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
                >
                  {explodedMap.attorney ? 'Click model to assemble' : 'Click 3D model to explode'}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Desktop horizontal scroll rail pinned inside bottom edge of sticky viewport */}
        <div className="hidden lg:flex lg:absolute lg:bottom-3 lg:left-1/2 lg:-translate-x-1/2 lg:z-20 w-[calc(100%-3rem)] max-w-[1332px] items-center justify-between gap-6 rounded-lg border border-zinc-900/12 bg-[#f2efe8]/92 px-4 py-1.5 font-mono-tabular text-[11px] dark:border-white/12 dark:bg-[#0f1116]/92">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => scrollToPanel('datamind')}
              aria-pressed={!isOnAttorney}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                !isOnAttorney
                  ? 'text-amber-700 font-semibold dark:text-amber-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              02 · DataMind AI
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
              onClick={() => scrollToPanel('attorney')}
              aria-pressed={isOnAttorney}
              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                isOnAttorney
                  ? 'text-amber-700 font-semibold dark:text-amber-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              03 · AI-Attorney
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
            {isOnAttorney ? (
              <>
                <ArrowDown className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>Scroll to continue</span>
              </>
            ) : (
              <>
                <span>Scroll sideways to AI-Attorney</span>
                <ArrowRight className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              </>
            )}
          </span>
        </div>
      </div>

      {/* Case Study Modal */}
      {modalProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setModalProject(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-900/15 bg-[#f2efe8] p-6 shadow-2xl dark:border-white/15 dark:bg-[#0f1116] md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
                  {modalProject.period} · {modalProject.stack.join(' · ')}
                </div>
                <h3
                  id="case-study-modal-title"
                  className="mt-2 font-display text-2xl font-black text-zinc-950 dark:text-white md:text-3xl"
                >
                  {modalProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalProject(null)}
                aria-label="Close case study details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-900/15 text-zinc-800 hover:bg-zinc-900/10 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              <div>
                <div className="font-semibold text-zinc-950 dark:text-white">Why it matters in real life</div>
                <p className="mt-1">{modalProject.problem}</p>
              </div>
              <div>
                <div className="font-semibold text-zinc-950 dark:text-white">How I solved it with AI</div>
                <p className="mt-1">{modalProject.architecture}</p>
              </div>
              <div>
                <div className="font-semibold text-zinc-950 dark:text-white">How it saves time &amp; helps</div>
                <ul className="mt-2 space-y-1.5 list-disc pl-5">
                  {modalProject.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-zinc-900/12 pt-4 dark:border-white/12">
                <div className="font-semibold text-zinc-950 dark:text-white">Real-world outcome</div>
                <ul className="mt-2 space-y-1.5 list-disc pl-5">
                  {modalProject.verifiedOutcomes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {modalProject.repoUrl && (
                  <a
                    href={modalProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-400"
                  >
                    <span>View repository on GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
