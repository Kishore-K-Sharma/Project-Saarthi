'use client';

import { useEffect, useState } from 'react';
import { addToWatchlist, getInstruments, getWatchlist, removeFromWatchlist } from '@/lib/api';
import { Instrument } from '@/lib/types';

export default function WatchlistPage() {
  const [instruments, setInstruments] = useState<Instrument[] | null>(null);
  const [watched, setWatched] = useState<Set<string>>(new Set());
  const [busySymbol, setBusySymbol] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getInstruments(), getWatchlist()])
      .then(([all, watchlist]) => {
        setInstruments(all);
        setWatched(new Set(watchlist.map((item) => item.symbol)));
      })
      .catch((cause: Error) => setError(cause.message));
  }, []);

  async function toggle(symbol: string) {
    const isWatched = watched.has(symbol);
    setBusySymbol(symbol);
    setError(null);

    try {
      await (isWatched ? removeFromWatchlist(symbol) : addToWatchlist(symbol));

      const next = new Set(watched);
      if (isWatched) next.delete(symbol);
      else next.add(symbol);
      setWatched(next);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusySymbol(null);
    }
  }

  const onList = instruments?.filter((instrument) => watched.has(instrument.symbol)) ?? [];
  const available = instruments?.filter((instrument) => !watched.has(instrument.symbol)) ?? [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Watchlist</h1>
          <p className="as-of">Stocks on this list appear in the morning brief.</p>
        </div>
      </div>

      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {!instruments && !error && <p className="notice">Loading stocks…</p>}

      {instruments && (
        <>
          <StockList
            title={`On your watchlist (${onList.length})`}
            emptyText="Nothing here yet. Add a stock from the list below."
            stocks={onList}
            actionLabel="Remove"
            busySymbol={busySymbol}
            onAction={toggle}
          />
          <StockList
            title="Available stocks"
            emptyText="Every available stock is already on your watchlist."
            stocks={available}
            actionLabel="Add"
            busySymbol={busySymbol}
            onAction={toggle}
          />
        </>
      )}
    </>
  );
}

interface StockListProps {
  title: string;
  emptyText: string;
  stocks: Instrument[];
  actionLabel: 'Add' | 'Remove';
  busySymbol: string | null;
  onAction: (symbol: string) => void;
}

function StockList({ title, emptyText, stocks, actionLabel, busySymbol, onAction }: StockListProps) {
  return (
    <section className="stock-section">
      <h2>{title}</h2>
      {stocks.length === 0 ? (
        <p className="empty">{emptyText}</p>
      ) : (
        <ul className="stock-list">
          {stocks.map((stock) => (
            <li key={stock.symbol} className="stock-row">
              <div>
                <span className="stock-symbol">{stock.symbol}</span>
                <span className="stock-name">
                  {stock.name} · {stock.sector}
                </span>
              </div>
              <button
                type="button"
                className={actionLabel === 'Add' ? 'button' : 'button button-quiet'}
                disabled={busySymbol !== null}
                onClick={() => onAction(stock.symbol)}
                aria-label={`${actionLabel} ${stock.symbol}`}
              >
                {busySymbol === stock.symbol ? '…' : actionLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
