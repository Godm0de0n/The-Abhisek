import { SKILL_GROUPS } from '../data/cvData';

const AVAILABLE_SKILLS = new Set(SKILL_GROUPS.flatMap((group) => group.items));

function pickSkills(names: string[]): string[] {
  return names.filter((name) => AVAILABLE_SKILLS.has(name));
}

const ROW_A = pickSkills([
  'Databricks',
  'Dataiku DSS',
  'Apache Spark ML',
  'MLflow',
  'Delta Lake',
  'RAG',
  'AI Agents',
  'XGBoost',
  'TensorFlow',
]);

const ROW_B = pickSkills([
  'Python',
  'SQL',
  'Unity Catalog',
  'Hyperopt',
  'Scikit-learn',
  'LangChain',
  'Hugging Face',
  'Feature Engineering',
  'Vector Search',
  'Statistical Analysis',
]);

export function MarqueeDivider() {
  const trackA = [...ROW_A, ...ROW_A];
  const trackB = [...ROW_B, ...ROW_B];

  return (
    <div
      aria-label="Core Toolkit Showcase"
      className="relative z-10 mt-8 overflow-hidden border-y border-zinc-900/15 bg-[#dad5cb] pt-3.5 pb-5 dark:border-white/10 dark:bg-[#0f1116] md:mt-12"
    >
      <div className="mb-3 flex items-center justify-center gap-2 px-6 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span>Core Stack · From My Data Science Toolkit</span>
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      </div>

      <div className="animate-marquee flex items-center gap-10 pr-10 whitespace-nowrap" aria-hidden="true">
        {trackA.map((item, idx) => (
          <div key={`a-${item}-${idx}`} className="flex items-center gap-10">
            <span className="font-display text-2xl font-black tracking-tight text-zinc-950 dark:text-white md:text-3xl">
              {item}
            </span>
            <span className="h-2 w-2 rotate-45 bg-amber-500" />
          </div>
        ))}
      </div>

      <div className="animate-marquee-reverse mt-3 flex items-center gap-10 pr-10 whitespace-nowrap">
        {trackB.map((item, idx) => (
          <div key={`b-${item}-${idx}`} className="flex items-center gap-10">
            <span className="font-mono-tabular text-sm font-medium text-zinc-700 dark:text-zinc-400">
              {item}
            </span>
            <span className="text-amber-500">/</span>
          </div>
        ))}
      </div>
    </div>
  );
}
