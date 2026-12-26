const ROW_A = [
  'Databricks Lakehouse',
  'Zero-Hallucination SQL',
  'Apache Spark ML',
  'Dataiku DSS',
  'SQLite WASM',
  'Grounded RAG',
];

const ROW_B = [
  'Next.js + Genkit',
  'Python & SQL',
  'Google Gemini API',
  'Hyperopt',
  'TypeScript & React',
  'LangChain',
];

export function MarqueeDivider() {
  const trackA = [...ROW_A, ...ROW_A];
  const trackB = [...ROW_B, ...ROW_B];

  return (
    <div
      className="relative z-10 overflow-hidden border-y border-zinc-900/15 bg-[#dad5cb] py-5 dark:border-white/10 dark:bg-[#0f1116]"
      aria-hidden="true"
    >
      <div className="animate-marquee flex items-center gap-10 whitespace-nowrap">
        {trackA.map((item, idx) => (
          <div key={`a-${item}-${idx}`} className="flex items-center gap-10">
            <span className="font-display text-2xl font-black tracking-tight text-zinc-950 dark:text-white md:text-3xl">
              {item}
            </span>
            <span className="h-2 w-2 rotate-45 bg-amber-500" />
          </div>
        ))}
      </div>

      <div className="animate-marquee-reverse mt-3 flex items-center gap-10 whitespace-nowrap">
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
