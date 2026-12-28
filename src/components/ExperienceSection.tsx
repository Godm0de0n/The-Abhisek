import { Award } from 'lucide-react';
import { useState } from 'react';
import { EXPERIENCES } from '../data/cvData';
import { useReveal } from '../hooks/useReveal';

interface ExperienceSectionProps {
  isModelExploded: boolean;
  onToggleModelExplode: () => void;
}

export function ExperienceSection({
  isModelExploded,
  onToggleModelExplode,
}: ExperienceSectionProps) {
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(0);
  const reveal = useReveal();

  return (
    <section
      id="experience"
      className="relative z-10 mx-auto flex min-h-[84vh] max-w-[1380px] items-center px-6 py-16 md:py-20"
    >
      <div
        ref={reveal.ref}
        className={`grid w-full grid-cols-1 gap-10 lg:grid-cols-12 items-center reveal-block ${
          reveal.visible ? 'is-visible' : ''
        }`}
      >
        {/* Open Left Window for 3D Career Trajectory & V4Star Beacon */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div data-stage-slot="experience" className="h-[240px] sm:h-[260px] w-full lg:h-auto lg:min-h-[400px]" aria-hidden="true" />
          <button
            type="button"
            onClick={onToggleModelExplode}
            aria-pressed={isModelExploded}
            className="relative z-20 mt-4 rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
          >
            {isModelExploded ? 'Click model to assemble' : 'Click 3D model to explode'}
          </button>
        </div>

        {/* Right Stage: Human career story */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/92 p-5 md:p-7 dark:border-white/12 dark:bg-[#0f1116]/90">
          <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
            03 · Career / Experiences
          </div>
          <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-zinc-950 dark:text-white md:text-5xl">
            Where I&apos;ve worked.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 md:text-base">
            Started as an AI intern wiring up LLM workflows, then joined v4c.ai full-time — moved up from Associate to Data Scientist and picked up a V4Star Award along the way.
          </p>

          <div className="mt-8 divide-y divide-zinc-900/12 dark:divide-white/12">
            {EXPERIENCES.map((exp) => (
              <div key={exp.id} className="py-7 first:pt-2 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-extrabold text-zinc-950 dark:text-white">
                    {exp.company}
                  </h3>
                  <span className="font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                    {exp.location} · {exp.period}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
                  <span>{exp.role}</span>
                  {exp.award && (
                    <span className="inline-flex items-center gap-1 text-zinc-800 dark:text-zinc-200">
                      <span aria-hidden="true">·</span>
                      <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                      {exp.award}
                    </span>
                  )}
                </div>

                {exp.progression && (
                  <div className="mt-4">
                    <div className="inline-flex flex-wrap gap-1 rounded-lg bg-zinc-900/8 p-1 dark:bg-white/8">
                      {exp.progression.map((step, idx) => {
                        const active = selectedRoleIdx === idx;
                        return (
                          <button
                            key={step.title}
                            type="button"
                            onClick={() => setSelectedRoleIdx(idx)}
                            aria-pressed={active}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                              active
                                ? 'bg-amber-500 text-zinc-950'
                                : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                            }`}
                          >
                            {step.title}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                      {exp.progression[selectedRoleIdx].period} · {exp.progression[selectedRoleIdx].highlight}
                    </p>
                  </div>
                )}

                <p className="mt-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {exp.summary}
                </p>

                <div className="mt-4 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                  {exp.platforms.join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
