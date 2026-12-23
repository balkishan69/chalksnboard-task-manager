import { useCallback, useEffect, useState } from 'react';
import { extractErrorMessage, quoteApi } from '../../lib/api';
import type { QuoteData } from '../../lib/types';
import { RefreshIcon } from '../icons/HandDrawnIcons';

/** Quote of the Day written in chalk directly on the board. */
export function QuoteBand() {
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQuote = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError('');
    try {
      const data = await quoteApi.get(forceRefresh);
      setQuote(data);
    } catch (err) {
      setQuote(null);
      setError(extractErrorMessage(err, 'Could not load Quote of the Day.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuote(false);
  }, [loadQuote]);

  return (
    <section
      aria-label="Quote of the day"
      className="chalk-surface rounded-xl px-5 py-5 sm:px-7 sm:py-6"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8CC7E8]">
            Quote of the Day {quote?.source ? `· ${quote.source}` : ''}
          </p>

          {loading ? (
            <div className="mt-3 space-y-2" aria-busy="true" aria-live="polite">
              <div className="h-5 w-full max-w-lg rounded bg-[#F2F4EF]/20" />
              <div className="h-4 w-36 rounded bg-[#F2F4EF]/15" />
            </div>
          ) : error ? (
            <div role="alert" className="mt-2">
              <p className="text-[15px] font-bold text-[#F08A8A]">{error}</p>
            </div>
          ) : quote ? (
            <blockquote className="mt-2">
              <p className="text-[19px] leading-snug text-[#F2F4EF]">
                &ldquo;{quote.text}&rdquo;
              </p>
              <footer className="mt-1.5 text-[14px] text-[#F6D35B]">
                — {quote.author}
              </footer>
            </blockquote>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => loadQuote(true)}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-md border-2 border-[#F2F4EF]/50 bg-[#1F3D36] px-4 py-2 text-[14px] font-bold text-[#F2F4EF] transition-colors hover:border-[#F6D35B] hover:text-[#F6D35B] disabled:opacity-50"
        >
          <RefreshIcon className="h-4 w-4" />
          <span>{error ? 'Try again' : 'New quote'}</span>
        </button>
      </div>
    </section>
  );
}
