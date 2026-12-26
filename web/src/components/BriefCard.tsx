import { formatPercent, formatRatio, formatRupees } from '@/lib/format';
import { FlagLevel, StockBrief } from '@/lib/types';

const STATUS_NOTE: Partial<Record<StockBrief['status'], string>> = {
  not_enough_history: 'Not enough history',
  no_trade: 'No price for this date',
};

function topLevel(brief: StockBrief): FlagLevel | 'none' {
  // the API sends the most serious flag first
  return brief.flags[0]?.level ?? 'none';
}

function changeTone(change: number | null | undefined): string {
  if (!change) return '';
  return change > 0 ? 'up' : 'down';
}

export function BriefCard({ brief }: { brief: StockBrief }) {
  const { facts } = brief;
  const statusNote = STATUS_NOTE[brief.status];

  return (
    <article className={`card card-${topLevel(brief)}`}>
      <header className="card-head">
        <div>
          <h2 className="card-symbol">{brief.symbol}</h2>
          <p className="card-name">
            {brief.name} · {brief.sector}
          </p>
        </div>
        {facts && (
          <div className="card-price">
            <span className="card-close">{formatRupees(facts.close)}</span>
            {facts.dayChangePct !== null && (
              <span className={`card-change ${changeTone(facts.dayChangePct)}`}>
                {formatPercent(facts.dayChangePct)}
              </span>
            )}
          </div>
        )}
      </header>

      {(brief.flags.length > 0 || statusNote) && (
        <ul className="flags" aria-label="Flags">
          {brief.flags.map((flag) => (
            <li key={flag.code} className={`flag flag-${flag.level}`}>
              <span className="flag-level">{flag.level}</span>
              {flag.label}
            </li>
          ))}
          {statusNote && <li className="flag flag-muted">{statusNote}</li>}
        </ul>
      )}

      <p className="card-sentence">{brief.sentence}</p>

      {brief.status === 'ok' && facts && (
        <dl className="facts">
          <div>
            <dt>Volume ratio</dt>
            <dd>{formatRatio(facts.volumeRatio)}</dd>
          </div>
          <div>
            <dt>20-day high</dt>
            <dd>{formatRupees(facts.high20)}</dd>
          </div>
          <div>
            <dt>20-day low</dt>
            <dd>{formatRupees(facts.low20)}</dd>
          </div>
        </dl>
      )}
    </article>
  );
}
