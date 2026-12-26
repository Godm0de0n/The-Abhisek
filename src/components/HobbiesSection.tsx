import { Bike, Gamepad2, Newspaper } from 'lucide-react';
import { HOBBIES, type HobbyItem } from '../data/cvData';
import { useReveal } from '../hooks/useReveal';

const HOBBY_ICONS: Record<HobbyItem['id'], typeof Newspaper> = {
  'ai-tech-news': Newspaper,
  'bike-rides': Bike,
  'games-anime': Gamepad2,
};

export function HobbiesSection() {
  const reveal = useReveal();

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
              06 · Hobbies
            </div>
            <h2
              className="mt-2 font-display text-3xl font-black tracking-tight text-zinc-950 dark:text-white md:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Beyond the day job.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            When I step away from models and notebooks, you&apos;ll usually find me reading AI news, out on two wheels, or relaxing with games and anime.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          {HOBBIES.map((hobby) => {
            const Icon = HOBBY_ICONS[hobby.id] ?? Newspaper;
            return (
              <article
                key={hobby.id}
                className="flex flex-col justify-between border-t border-zinc-900/12 pt-5 dark:border-white/12"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-xs text-amber-700 dark:text-amber-400">
                      {hobby.index}
                    </span>
                    <Icon
                      className="h-4 w-4 text-zinc-500 dark:text-zinc-400"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-zinc-950 dark:text-white">
                    {hobby.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                    {hobby.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {hobby.description}
                  </p>
                </div>

                <div className="mt-5 font-mono-tabular text-xs text-zinc-600 dark:text-zinc-400">
                  {hobby.tags.join(' · ')}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
