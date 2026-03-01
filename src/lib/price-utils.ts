import type { PriceQuote } from '@/app/api/prices/route';

export type { PriceQuote };

export async function fetchPrices(tickers: string[]): Promise<PriceQuote[]> {
  if (tickers.length === 0) return [];

  const response = await fetch('/api/prices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tickers }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch prices`);
  }

  const data = await response.json();
  return data.quotes;
}
