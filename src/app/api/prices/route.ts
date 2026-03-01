import { NextRequest, NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';

export interface PriceQuote {
  ticker: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  marketState: string | null;
  lastUpdated: string;
  error?: string;
}

const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tickers } = body;

    if (!Array.isArray(tickers) || tickers.length === 0) {
      return NextResponse.json(
        { error: 'tickers must be a non-empty array of strings.' },
        { status: 400 }
      );
    }

    if (tickers.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 tickers per request.' },
        { status: 400 }
      );
    }

    // Validate tickers are strings
    const validTickers = tickers.filter(
      (t: unknown): t is string => typeof t === 'string' && t.trim().length > 0
    );

    if (validTickers.length === 0) {
      return NextResponse.json(
        { error: 'No valid ticker symbols provided.' },
        { status: 400 }
      );
    }

    // Fetch quotes for all tickers in parallel
    const quotes = await Promise.allSettled(
      validTickers.map(async (ticker: string): Promise<PriceQuote> => {
        try {
          const quote = await yf.quote(ticker);
          return {
            ticker: ticker.toUpperCase(),
            price: quote.regularMarketPrice ?? null,
            change: quote.regularMarketChange ?? null,
            changePercent: quote.regularMarketChangePercent ?? null,
            marketState: (quote.marketState as string) ?? null,
            lastUpdated: new Date().toISOString(),
          };
        } catch {
          return {
            ticker: ticker.toUpperCase(),
            price: null,
            change: null,
            changePercent: null,
            marketState: null,
            lastUpdated: new Date().toISOString(),
            error: `Failed to fetch price for ${ticker}`,
          };
        }
      })
    );

    const results: PriceQuote[] = quotes.map((result) =>
      result.status === 'fulfilled'
        ? result.value
        : {
            ticker: 'UNKNOWN',
            price: null,
            change: null,
            changePercent: null,
            marketState: null,
            lastUpdated: new Date().toISOString(),
            error: 'Request failed',
          }
    );

    return NextResponse.json({ quotes: results });
  } catch (error) {
    console.error('Price API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prices.' },
      { status: 500 }
    );
  }
}
