import {
  Bike,
  Camera,
  Code2,
  Gamepad2,
  Newspaper,
  PackageCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { HOBBIES } from '../data/cvData';
import { useReveal } from '../hooks/useReveal';
import type { ThemeMode } from '../utils/portfolioLogic';
import { HobbiesDiorama3D, type HobbyBagItemId } from './HobbiesDiorama3D';

interface HobbiesSectionProps {
  theme: ThemeMode;
}

const HOBBY_CONTROLS: Array<{
  id: HobbyBagItemId;
  label: string;
  itemName: string;
  Icon: typeof Camera;
}> = [
  { id: 'photography', label: 'Photography', itemName: 'Camera', Icon: Camera },
  { id: 'riding', label: 'Riding', itemName: 'Bike', Icon: Bike },
  { id: 'gaming', label: 'Gaming', itemName: 'Mouse & Keyboard', Icon: Gamepad2 },
  { id: 'coding', label: 'Coding', itemName: 'Laptop', Icon: Code2 },
  { id: 'ai', label: 'AI', itemName: 'AI Newspaper', Icon: Newspaper },
  { id: 'anime', label: 'Anime', itemName: 'Action Figure', Icon: Sparkles },
];

export function HobbiesSection({ theme }: HobbiesSectionProps) {
  const reveal = useReveal();
  const [selectedId, setSelectedId] = useState<HobbyBagItemId | null>(null);

  const activeHobby = selectedId
    ? HOBBIES.find((h) => h.id === selectedId) ?? null
    : null;
  const activeControl = selectedId
    ? HOBBY_CONTROLS.find((c) => c.id === selectedId) ?? null
    : null;

  return (
    <section
      id="hobbies"
      className="relative z-10 mx-auto max-w-[1380px] px-6 py-16 md:py-20"
    >
      <div
        ref={reveal.ref}
        className={`rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/92 p-6 md:p-9 dark:border-white/12 dark:bg-[#0f1116]/90 reveal-block ${
          reveal.visible ? 'is-visible' : ''
        }`}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
              05 · Hobbies
            </div>
            <h2
              className="mt-2 font-display text-3xl font-black tracking-tight text-zinc-950 dark:text-white md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              What&apos;s in my bag.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Click any hobby below — or tap an item peeking out of the bag — to pull it out and read the story behind it.
          </p>
        </div>

        {/* Interactive 3D Explorer Bag */}
        <div className="mt-7">
          <HobbiesDiorama3D
            theme={theme}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        {/* Properly Named Hobby Selector Buttons */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            aria-pressed={selectedId === null}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
              selectedId === null
                ? 'border-amber-500 bg-amber-500 text-zinc-950'
                : 'border-zinc-900/15 bg-white/55 text-zinc-700 hover:border-amber-500/60 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300'
            }`}
          >
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Put Back</span>
          </button>

          {HOBBY_CONTROLS.map(({ id, label, Icon }) => {
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(active ? null : id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                  active
                    ? 'border-amber-500 bg-amber-500 text-zinc-950'
                    : 'border-zinc-900/15 bg-white/55 text-zinc-800 hover:border-amber-500/60 hover:text-amber-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:text-amber-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Detail Story Panel (Replaces legacy 01 / 02 / 03 cards) */}
        <div
          key={selectedId ?? 'empty'}
          className="mt-6 border-t border-zinc-900/12 pt-6 dark:border-white/12"
        >
          {activeHobby && activeControl ? (
            <div className="max-w-3xl space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs text-amber-700 dark:text-amber-400">
                <span className="font-bold">{activeHobby.index} · {activeHobby.title}</span>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-600 dark:text-zinc-400">{activeControl.itemName}</span>
              </div>
              <h3 className="font-display text-2xl font-extrabold text-zinc-950 dark:text-white">
                {activeHobby.subtitle}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 md:text-[15px]">
                {activeHobby.description}
              </p>
              <div className="pt-1 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                {activeHobby.tags.join(' · ')}
              </div>
            </div>
          ) : (
            <div className="max-w-2xl">
              <div className="font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-400">
                Bag Closed · 6 Items Inside
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 md:text-[15px]">
                Everything I enjoy outside my day job is packed inside this bag — a camera, a blue bike, a mouse and keyboard, a coding laptop, an AI newspaper, and an anime action figure. Pick any hobby button above or click a peeking item inside to pull it out and read more.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
