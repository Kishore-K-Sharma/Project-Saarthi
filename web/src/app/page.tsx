'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { BriefCard } from '@/components/BriefCard';
import { getBrief } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Brief, DateRange } from '@/lib/types';

type BriefState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; brief: Brief };

function BriefView() {
  const router = useRouter();
  const requestedDate = useSearchParams().get('date') ?? undefined;

  const [state, setState] = useState<BriefState>({ status: 'loading' });
  const [dataRange, setDataRange] = useState<DateRange | null>(null);

  useEffect(() => {
    // Ignore the response if the date changed while we were waiting for it.
    let stale = false;
    setState({ status: 'loading' });

    getBrief(requestedDate)
      .then((brief) => {
        if (stale) return;
        setState({ status: 'ready', brief });
        setDataRange(brief.dataRange);
      })
      .catch((error: Error) => {
        if (!stale) setState({ status: 'error', message: error.message });
      });

    return () => {
      stale = true;
    };
  }, [requestedDate]);

  function showDate(date: string) {
    router.push(date ? `/?date=${date}` : '/');
  }

  const brief = state.status === 'ready' ? state.brief : null;
  const pickedDate = brief?.date ?? requestedDate ?? '';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Morning brief</h1>
          <p className="as-of">{brief ? `Data as of ${formatDate(brief.date)}` : ''}</p>
        </div>
        <label className="date-picker">
          <span>Brief date</span>
          <input
            type="date"
            value={pickedDate}
            min={dataRange?.from}
            max={dataRange?.to}
            onChange={(event) => showDate(event.target.value)}
          />
        </label>
      </div>

      {state.status === 'loading' && <p className="notice">Loading the brief…</p>}

      {state.status === 'error' && (
        <div className="notice notice-error" role="alert">
          <p>{state.message}</p>
          {requestedDate && (
            <button type="button" className="button" onClick={() => showDate('')}>
              Show the latest brief
            </button>
          )}
        </div>
      )}

      {brief && brief.items.length === 0 && (
        <div className="notice">
          <p>Your watchlist is empty, so there is nothing to brief yet.</p>
          <Link href="/watchlist" className="button">
            Add stocks
          </Link>
        </div>
      )}

      {brief && brief.items.length > 0 && (
        <div className="cards">
          {brief.items.map((item) => (
            <BriefCard key={item.symbol} brief={item} />
          ))}
        </div>
      )}
    </>
  );
}

export default function BriefPage() {
  // useSearchParams needs a Suspense boundary for the page to prerender.
  return (
    <Suspense fallback={<p className="notice">Loading the brief…</p>}>
      <BriefView />
    </Suspense>
  );
}
