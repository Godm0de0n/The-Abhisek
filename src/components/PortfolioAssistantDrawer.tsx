import { RotateCcw, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatHistoryTurn } from '../utils/assistantValidation';

interface PortfolioAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STARTER_QUESTIONS = [
  'What does Abhisek actually do at v4c.ai?',
  'How does DataMind AI stop SQL hallucinations?',
  'Which Databricks & Dataiku certs does he have?',
  'Tell me about AI-Attorney (Next.js & Genkit)',
];

function renderInlineSegments(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="font-mono-tabular text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-amber-500"
              />
              <span>{renderInlineSegments(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineSegments(trimmed)}</p>;
      })}
    </div>
  );
}

export function PortfolioAssistantDrawer({ open, onClose }: PortfolioAssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatHistoryTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, error]);

  const sendQuestion = async (rawQuestion: string, historySnapshot?: ChatHistoryTurn[]) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) return;

    const priorHistory = historySnapshot ?? messages;
    const nextHistory: ChatHistoryTurn[] = [
      ...priorHistory,
      { role: 'user', text: trimmed },
    ];

    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLastFailedPrompt(null);
    setLoading(true);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        setError(
          payload.error ||
            'Unable to get a response right now. Please try again.'
        );
        setLastFailedPrompt(trimmed);
        return;
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: payload.reply! }]);
    } catch {
      setError('Network error while contacting the assistant. Please try again.');
      setLastFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || loading) return;
    const withoutTrailingUser = messages.slice(0, -1);
    void sendQuestion(lastFailedPrompt, withoutTrailingUser);
  };

  const handleReset = () => {
    if (loading) return;
    setMessages([]);
    setError(null);
    setLastFailedPrompt(null);
    inputRef.current?.focus();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-in flex h-full w-full max-w-md flex-col border-l border-zinc-900/15 bg-[#f2efe8] shadow-2xl dark:border-white/15 dark:bg-[#0f1116]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-900/12 px-5 py-4 dark:border-white/12">
          <div>
            <h2
              id="assistant-drawer-title"
              className="font-display text-lg font-extrabold text-zinc-950 dark:text-white"
            >
              Ask about Abhisek
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              Grounded strictly in his CV — no made-up answers.
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                aria-label="Clear conversation"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-900/15 px-2.5 text-xs font-medium text-zinc-700 hover:border-amber-500 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-900/15 text-zinc-700 hover:border-amber-500 dark:border-white/15 dark:text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Conversation */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-zinc-900/12 bg-white/60 p-4 text-sm leading-relaxed text-zinc-800 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-300">
                Ask me short questions about Abhisek&apos;s resume, experience at v4c.ai or SkyQuest, DataMind AI, AI-Attorney, or his skills and certifications. Anything unrelated will be declined.
              </div>

              <div>
                <div className="font-mono-tabular text-xs text-zinc-500 dark:text-zinc-400">
                  Quick questions
                </div>
                <div className="mt-2.5 flex flex-col gap-2">
                  {STARTER_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void sendQuestion(question)}
                      className="rounded-xl border border-zinc-900/15 bg-white/70 px-3.5 py-2.5 text-left text-xs font-medium text-zinc-900 transition-colors hover:border-amber-500 hover:text-amber-700 dark:border-white/12 dark:bg-zinc-950/70 dark:text-zinc-200 dark:hover:border-amber-500 dark:hover:text-amber-400"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((turn, idx) => (
                <div
                  key={`${turn.role}-${idx}`}
                  className={`flex ${
                    turn.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      turn.role === 'user'
                        ? 'bg-amber-500 font-medium text-zinc-950 whitespace-pre-wrap'
                        : 'border border-zinc-900/12 bg-white/80 text-zinc-900 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200'
                    }`}
                  >
                    {turn.role === 'user' ? (
                      turn.text
                    ) : (
                      <FormattedReply text={turn.text} />
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start" role="status" aria-live="polite">
                  <div className="rounded-2xl border border-zinc-900/12 bg-white/80 px-4 py-3 font-mono-tabular text-xs text-zinc-600 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-400">
                    Checking CV notes...
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-900 dark:text-red-200"
                >
                  <p>{error}</p>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="mt-2 font-bold underline"
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-zinc-900/12 bg-[#e6e3dc] p-4 dark:border-white/12 dark:bg-[#090a0d]"
        >
          <label htmlFor="assistant-question-input" className="sr-only">
            Ask a question about Abhisek Nag
          </label>
          <div className="flex items-center gap-2">
            <input
              id="assistant-question-input"
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={1000}
              placeholder="Ask about projects, roles, or tools..."
              className="min-w-0 flex-1 rounded-lg border border-zinc-900/20 bg-white px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none disabled:opacity-60 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-bold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
