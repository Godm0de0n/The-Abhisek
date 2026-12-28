import { Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PROFILE } from '../data/cvData';
import { useReveal } from '../hooks/useReveal';
import {
  buildMailtoHref,
  validateContactDraft,
  type ContactDraft,
} from '../utils/portfolioLogic';

interface ContactFooterSectionProps {
  isModelExploded: boolean;
  onToggleModelExplode: () => void;
}

export function ContactFooterSection({
  isModelExploded,
  onToggleModelExplode,
}: ContactFooterSectionProps) {
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState<ContactDraft>({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactDraft, string>>>({});
  const [preparedMailto, setPreparedMailto] = useState<string | null>(null);
  const reveal = useReveal();

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateContactDraft(draft);
    if (!result.valid) {
      setErrors(result.errors);
      setPreparedMailto(null);
      return;
    }
    setErrors({});
    setPreparedMailto(buildMailtoHref(PROFILE.email, draft));
  };

  return (
    <footer
      id="contact"
      className="relative z-10 mx-auto max-w-[1380px] px-6 py-16 md:py-24"
    >
      <div
        ref={reveal.ref}
        className={`grid grid-cols-1 gap-10 lg:grid-cols-12 items-center reveal-block ${
          reveal.visible ? 'is-visible' : ''
        }`}
      >
        <div className="lg:col-span-7 rounded-2xl border border-zinc-900/15 bg-[#f2efe8]/92 p-5 md:p-7 dark:border-white/12 dark:bg-[#0f1116]/90">
          <div className="font-mono-tabular text-xs text-amber-600 dark:text-amber-400">
            06 · Contact Me
          </div>
          <h2 className="mt-3 font-display text-3xl font-black tracking-tight text-zinc-950 dark:text-white md:text-5xl">
            Let&apos;s build something cool.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 md:text-base">
            Hiring for Data Science, GenAI, or ML Engineering? Or just want to talk SQL engines, RAG, or Databricks? Hit me up directly.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-zinc-900/12 py-4 dark:border-white/12">
            <a
              href={`mailto:${PROFILE.email}`}
              className="font-mono-tabular text-sm font-semibold text-zinc-950 hover:text-amber-600 dark:text-white dark:hover:text-amber-400"
            >
              {PROFILE.email}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copy email address"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-900/15 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:border-amber-500 dark:border-white/15 dark:text-zinc-200 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-4 sm:ml-auto">
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-800 hover:text-amber-600 dark:text-zinc-200 dark:hover:text-amber-400"
              >
                <span>LinkedIn</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-800 hover:text-amber-600 dark:text-zinc-200 dark:hover:text-amber-400"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Your name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Alex"
                  className="mt-1.5 w-full rounded-lg border border-zinc-900/20 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="you@company.com"
                  className="mt-1.5 w-full rounded-lg border border-zinc-900/20 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                What&apos;s this about?
              </label>
              <input
                id="contact-subject"
                type="text"
                value={draft.subject}
                onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                placeholder="Role, project idea, or just saying hi"
                className="mt-1.5 w-full rounded-lg border border-zinc-900/20 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white"
              />
              {errors.subject && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.subject}</p>}
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Note
              </label>
              <textarea
                id="contact-message"
                rows={3}
                value={draft.message}
                onChange={(e) => setDraft({ ...draft, message: e.target.value })}
                placeholder="Tell me what you're working on..."
                className="mt-1.5 w-full resize-none rounded-lg border border-zinc-900/20 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white"
              />
              {errors.message && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.message}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Prepare Email</span>
              </button>

              {preparedMailto && (
                <a
                  href={preparedMailto}
                  className="text-xs font-bold text-amber-700 underline hover:text-amber-600 dark:text-amber-400"
                >
                  Open in your email app →
                </a>
              )}
            </div>
          </form>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900/12 pt-5 font-mono-tabular text-xs text-zinc-600 dark:border-white/12 dark:text-zinc-400">
            <span>© {new Date().getFullYear()} {PROFILE.name} · {PROFILE.location}</span>
            <a href="#top" className="hover:text-amber-600 dark:hover:text-amber-400">
              Back to top ↑
            </a>
          </div>
        </div>

        {/* Open Right Window for 3D Twin-Phone Message Relay (shown first on mobile above form) */}
        <div className="order-first lg:order-none lg:col-span-5 flex flex-col items-center">
          <div data-stage-slot="contact" className="h-[240px] sm:h-[260px] w-full lg:h-auto lg:min-h-[420px]" aria-hidden="true" />
          <button
            type="button"
            onClick={onToggleModelExplode}
            aria-pressed={isModelExploded}
            className="relative z-20 mt-4 rounded px-2.5 py-0.5 bg-[#e6e3dc]/85 dark:bg-[#090a0d]/85 font-mono-tabular text-[11px] text-zinc-600 transition-colors hover:text-amber-500 dark:text-zinc-300"
          >
            {isModelExploded ? 'Click model to assemble' : 'Click 3D model to explode'}
          </button>
        </div>
      </div>
    </footer>
  );
}
