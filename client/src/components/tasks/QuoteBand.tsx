import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { extractErrorMessage, quoteApi } from '../../lib/api';
import type { QuoteData } from '../../lib/types';

/** Displays the daily quote loaded via GET /api/quote. */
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
      setError(extractErrorMessage(err, 'Unable to load Quote of the Day right now.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuote(false);
  }, [loadQuote]);

  return (
    <aside
      aria-label="Quote of the day"
      className="border-b border-[#D9D6CE] bg-[#F8F7F3] px-5 py-6 sm:px-8"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#57554F]">
            Quote of the Day {quote?.source ? `· via ${quote.source}` : '· Public REST API'}
          </p>

          {loading ? (
            <div className="mt-2.5 space-y-2" aria-busy="true" aria-live="polite">
              <div className="h-5 w-full max-w-xl animate-pulse bg-[#D9D6CE]" />
              <div className="h-3.5 w-36 animate-pulse bg-[#D9D6CE]" />
            </div>
          ) : error ? (
            <div role="alert" className="mt-2">
              <p className="text-[15px] text-[#9A2818]">{error}</p>
            </div>
          ) : quote ? (
            <blockquote className="mt-2">
              <p className="font-serif text-[20px] italic leading-snug text-[#111110]">
                &ldquo;{quote.text}&rdquo;
              </p>
              <footer className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#57554F]">
                — {quote.author}
              </footer>
            </blockquote>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => loadQuote(true)}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 border border-[#111110] bg-white px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#111110] transition-colors hover:bg-[#111110] hover:text-[#FAFAF7] disabled:opacity-45"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {error ? 'Retry' : 'Refresh'}
        </button>
      </div>
    </aside>
  );
}
