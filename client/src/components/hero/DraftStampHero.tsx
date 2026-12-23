import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Stamp } from 'lucide-react';
import { ChalkStylusCanvas } from './ChalkStylusCanvas';
import { ChalkMarkSplash } from './ChalkMarkSplash';

interface DraftStampHeroProps {
  onStampDraft: (taskTitle: string) => void;
  isAuthenticated: boolean;
}

/** Scales hero headline font size deterministically from length and longest word. */
function computePreviewFontSize(text: string): string {
  const clean = text.trim() || 'Focus, drafted.';
  const longest = clean.split(/\s+/).reduce((max, w) => Math.max(max, w.length), 0);
  const score = Math.max(clean.length, longest * 1.65);

  if (score <= 14) return 'clamp(3.6rem, 8.6vw, 7.6rem)';
  if (score <= 22) return 'clamp(3.0rem, 6.8vw, 6.1rem)';
  if (score <= 34) return 'clamp(2.4rem, 5.1vw, 4.7rem)';
  return 'clamp(1.95rem, 3.8vw, 3.6rem)';
}

export function DraftStampHero({ onStampDraft, isAuthenticated }: DraftStampHeroProps) {
  const [draft, setDraft] = useState('Ship API tests');
  const [stampCount, setStampCount] = useState(0);
  const [splashed, setSplashed] = useState(false);

  const previewText = draft.trim() || 'Focus, drafted.';
  const fontSize = useMemo(() => computePreviewFontSize(previewText), [previewText]);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (splashed) setSplashed(false);
  };

  const handleStampSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    setStampCount((n) => n + 1);
    setSplashed(true);
    window.setTimeout(() => {
      onStampDraft(cleaned);
    }, 320);
  };

  return (
    <section
      aria-label="Draft a task"
      className="draft-grid relative z-10 overflow-x-clip border-b border-[#D9D6CE] bg-white"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-stretch lg:min-h-[680px] lg:grid-cols-12">
        <div className="flex flex-col justify-between px-5 pt-10 pb-10 sm:px-10 lg:col-span-7 lg:border-r lg:border-[#D9D6CE] lg:pt-16 lg:pb-14">
          <div className="relative isolate min-h-[168px] sm:min-h-[220px]">
            <h1
              style={{ fontSize }}
              className="font-display-tight max-w-full break-words font-extrabold uppercase text-[#111110]"
            >
              <span className="relative inline-block">
                {previewText}
                <ChalkMarkSplash active={splashed} stampKey={stampCount} />
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-[#57554F]">
              Type a task for today, press Enter, and stamp it straight into your personal
              MongoDB ledger — complete with status worlds, priority ranking, and live overdue
              signals.
            </p>
          </div>

          <form onSubmit={handleStampSubmit} className="mt-8 max-w-xl">
            <label
              htmlFor="hero-task-input"
              className="sr-only"
            >
              Task title preview
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="hero-task-input"
                type="text"
                maxLength={120}
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder="Type any task title…"
                className="min-h-[52px] flex-1 border border-[#111110] bg-[#F8F7F3] px-4 font-serif text-[17px] text-[#111110] placeholder:text-[#706D65] focus:bg-white focus:outline-2 focus:outline-[#9A2818]"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 border border-[#111110] bg-[#1D2220] px-6 font-mono text-[12px] uppercase tracking-[0.14em] text-[#FAFAF7] transition-colors hover:bg-[#9A2818] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Stamp className="h-4 w-4 text-[#E0B65E]" aria-hidden="true" />
                Draft Task
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 font-mono text-[11px] leading-relaxed text-[#57554F]">
              Press Enter or click Draft Task to stamp and add it to your board.{' '}
              {isAuthenticated
                ? 'Opens the task drawer pre-filled.'
                : 'Sign up or sign in to save it.'}
            </p>
          </form>

          {/* Bottom architectural ledger marks */}
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#D9D6CE] pt-6 font-mono text-[11px] uppercase tracking-[0.12em]">
            <div>
              <dt className="text-[#57554F]">Storage</dt>
              <dd className="mt-1 text-[#111110]">MongoDB + JWT</dd>
            </div>
            <div>
              <dt className="text-[#57554F]">Worlds</dt>
              <dd className="mt-1 text-[#111110]">05 Task States</dd>
            </div>
            <div>
              <dt className="text-[#57554F]">Craft</dt>
              <dd className="mt-1 text-[#111110]">Three.js + GLSL</dd>
            </div>
          </dl>
        </div>

        {/* Right: Separate mobile bottom zone / desktop right stage */}
        <div className="relative flex min-h-[300px] items-center justify-center border-t border-[#D9D6CE] bg-[#F8F7F3] sm:min-h-[360px] lg:col-span-5 lg:min-h-full lg:border-t-0">
          {/* Subtle architectural crosshair ticks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-4 font-mono text-[10px] tracking-[0.16em] text-[#57554F]"
          >
            FIG. 01 — BRASS &amp; WALNUT STAMP
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 bottom-4 font-mono text-[10px] tracking-[0.16em] text-[#57554F]"
          >
            {stampCount > 0 ? `STAMPED ×${stampCount}` : 'AWAITING PRESS'}
          </span>
          <div className="h-[290px] w-full sm:h-[360px] lg:h-[520px]">
            <ChalkStylusCanvas stampTrigger={stampCount} />
          </div>
        </div>
      </div>
    </section>
  );
}
