import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 5000;

let cachedQuote = null;
let cacheExpiresAt = 0;

function normalizeQuotePayload(payload, source) {
  if (Array.isArray(payload) && payload[0]?.q) {
    return {
      text: String(payload[0].q).trim(),
      author: String(payload[0].a || 'Unknown').trim(),
      source,
    };
  }
  if (payload?.quote) {
    return {
      text: String(payload.quote).trim(),
      author: String(payload.author || 'Unknown').trim(),
      source,
    };
  }
  if (payload?.content) {
    return {
      text: String(payload.content).trim(),
      author: String(payload.author || 'Unknown').trim(),
      source,
    };
  }
  return null;
}

async function fetchQuoteFromUrl(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Upstream returned HTTP ${response.status}`);
    }
    const data = await response.json();
    const hostname = new URL(url).hostname;
    const normalized = normalizeQuotePayload(data, hostname);
    if (!normalized || !normalized.text) {
      throw new Error('Upstream returned unexpected quote format');
    }
    return normalized;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function getQuoteOfTheDay(req, res, next) {
  try {
    const forceRefresh = req.query.refresh === 'true';

    if (!forceRefresh && cachedQuote && Date.now() < cacheExpiresAt) {
      return res.status(200).json({
        success: true,
        cached: true,
        data: cachedQuote,
      });
    }

    const candidates = [env.quoteApiUrl, env.quoteFallbackApiUrl].filter(Boolean);
    let lastError = null;

    for (const url of candidates) {
      try {
        const quote = await fetchQuoteFromUrl(url);
        cachedQuote = {
          ...quote,
          fetchedAt: new Date().toISOString(),
        };
        cacheExpiresAt = Date.now() + CACHE_TTL_MS;

        return res.status(200).json({
          success: true,
          cached: false,
          data: cachedQuote,
        });
      } catch (err) {
        lastError = err;
      }
    }

    throw new ApiError(
      503,
      'Quote of the Day service is temporarily unavailable. Please retry shortly.',
      [{ field: 'quote', message: lastError?.message || 'Upstream request failed' }]
    );
  } catch (error) {
    return next(error);
  }
}

export function resetQuoteCache() {
  cachedQuote = null;
  cacheExpiresAt = 0;
}
