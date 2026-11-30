'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { shortDomain } from '@/lib/config';
import { countryFlag, formatDateTime, fullNumber, prettyUrl } from '@/lib/format';
import type { PublicLinkStats } from '@/lib/types';
import { PageHero } from './PageHero';
import { AlertIcon, SearchIcon } from './ui/icons';

/** Charting is only needed once a lookup returns, so it is not part of the page's initial JS. */
const TrendChart = dynamic(() => import('./charts/TrendChart').then((module) => module.TrendChart), {
  ssr: false,
  loading: () => <div className="skeleton-block" style={{ height: 280 }} />,
});

const STATUS: Record<string, { tone: 'ok' | 'warn' | 'bad' | 'neutral'; label: string }> = {
  active: { tone: 'ok', label: 'Active' },
  expired: { tone: 'warn', label: 'Expired' },
  blocked: { tone: 'bad', label: 'Blocked' },
  deleted: { tone: 'neutral', label: 'Removed' },
  not_found: { tone: 'neutral', label: 'Unknown' },
};

const POINTS = [
  { title: 'Clicks and unique visitors', body: 'Totals, today, this week, and a day-by-day trend across the last 30 days.' },
  { title: 'Where the traffic came from', body: 'Referring sites, countries and device types, each ranked by share.' },
  { title: 'Bots counted separately', body: 'Crawlers and link previews are excluded, so the numbers reflect real people.' },
] as const;

export function LinkAnalytics() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PublicLinkStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const lookup = useCallback(
    async (raw: string) => {
      const target = raw.trim();
      if (!target) {
        setInputError('Paste a Shorty link to look up.');
        return;
      }

      setLoading(true);
      setError(null);
      setInputError(null);

      try {
        const result = await api.linkStats(target);
        setData(result);
        // Keep the URL shareable without a full navigation.
        router.replace(`/analytics?url=${encodeURIComponent(target)}`, { scroll: false });
      } catch (caught) {
        setData(null);
        setError(caught instanceof ApiError ? caught.message : 'Something went wrong. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  /**
   * `?url=` is read from the location on mount rather than with useSearchParams,
   * which would opt this page out of prerendering and leave the hero copy out of
   * the served HTML.
   */
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get('url');
    if (preset) {
      setInput(preset);
      void lookup(preset);
    }
    // Mount-only; later lookups come from the search box.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void lookup(input);
  };

  const status = data ? (STATUS[data.link.status] ?? STATUS.not_found!) : null;

  return (
    <>
      <PageHero
        eyebrow="Analytics"
        title="See how any short link is really performing."
        lede={
          <>
            Paste a <span className="mono">{shortDomain}</span> link to get its click history. Aggregate figures are
            public for every Shorty link, so you can check one you did not create.
          </>
        }
        points={POINTS}
        aside={
          <form className="panel" onSubmit={onSubmit} noValidate role="search" aria-labelledby="lookup-title">
            <h2 id="lookup-title" className="panel__title">
              Look up a link
            </h2>
            <p className="panel__hint">The full short URL, or just the code after the slash.</p>
            <div className="lookup">
              <label htmlFor="lookup-url" className="sr-only">
                Shorty link to analyse
              </label>
              <input
                id="lookup-url"
                className="input mono"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setInputError(null);
                }}
                placeholder={`${shortDomain}/abc123`}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={inputError ? true : undefined}
                aria-describedby="lookup-msg"
              />
              <button type="submit" className="btn btn--primary" aria-busy={loading} disabled={loading}>
                {loading ? <span className="spinner" aria-hidden="true" /> : <SearchIcon />}
                <span>Look up</span>
              </button>
            </div>
            <p id="lookup-msg" className={inputError ? 'field__error' : 'field__hint'}>
              {inputError ?? 'Individual visitor details are never shown. Only totals and breakdowns are public.'}
            </p>
          </form>
        }
      />

      <div className="container results-wrap" aria-live="polite" aria-busy={loading}>
        {loading && (
          <div className="results" aria-hidden="true">
            <div className="skeleton-block" style={{ height: 136 }} />
            <div className="skeleton-block" style={{ height: 112 }} />
            <div className="skeleton-block" style={{ height: 320 }} />
          </div>
        )}

        {!loading && error && (
          <div className="notice notice--bad" role="alert">
            <AlertIcon />
            <div>
              <p className="notice__title">We could not load that link</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {!loading && data && (
          <div className="results">
            <section className="card link-summary" aria-labelledby="summary-heading">
              <div className="link-summary__head">
                <h2 id="summary-heading" className="link-summary__url">
                  <a href={data.link.shortUrl} target="_blank" rel="noopener noreferrer">
                    {data.link.shortUrl.replace(/^https?:\/\//, '')}
                  </a>
                </h2>
                {status && <span className={`pill pill--${status.tone}`}>{status.label}</span>}
              </div>

              <dl className="summary-grid">
                <div>
                  <dt>Destination</dt>
                  <dd className="mono truncate" title={data.link.destination}>
                    {prettyUrl(data.link.destination, 60)}
                  </dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>{formatDateTime(data.link.createdAt)}</dd>
                </div>
                <div>
                  <dt>Last click</dt>
                  <dd>{formatDateTime(data.link.lastClickedAt, 'Never clicked')}</dd>
                </div>
              </dl>

              {data.link.status === 'blocked' && (
                <div className="notice notice--bad">
                  <AlertIcon />
                  <div>
                    <p className="notice__title">This link has been blocked</p>
                    <p>It was disabled for abuse and no longer redirects.</p>
                  </div>
                </div>
              )}
              {data.link.status === 'expired' && (
                <div className="notice notice--warn">
                  <AlertIcon />
                  <div>
                    <p className="notice__title">This link has expired</p>
                    <p>It no longer redirects to its destination.</p>
                  </div>
                </div>
              )}
            </section>

            <dl className="figures figures--boxed">
              <Figure label="Total clicks" value={data.totals.totalVisits} />
              <Figure label="Unique visitors" value={data.totals.uniqueVisitors} />
              <Figure label="Clicks today" value={data.totals.visitsToday} />
              <Figure label="Last 7 days" value={data.totals.visitsLast7Days} />
            </dl>

            <div className="results__split">
              <section className="card" aria-labelledby="trend-heading">
                <h2 id="trend-heading" className="card__title">
                  Clicks, last 30 days
                </h2>
                {data.daily.length > 0 ? (
                  <TrendChart
                    data={data.daily.map((point) => ({ date: point.date, value: point.visits }))}
                    label="Clicks"
                    height={280}
                  />
                ) : (
                  <p className="empty">No clicks recorded yet.</p>
                )}
              </section>

              <section className="card" aria-labelledby="devices-heading">
                <h2 id="devices-heading" className="card__title">
                  Devices
                </h2>
                <ShareList
                  rows={data.devices.map((row) => ({
                    key: row.device,
                    name: row.device.charAt(0).toUpperCase() + row.device.slice(1),
                    value: row.visits,
                  }))}
                />
                {data.totals.botVisits > 0 && (
                  <p className="card__note">
                    {fullNumber(data.totals.botVisits)} further visits were identified as bots or link previews and are
                    excluded from every figure on this page.
                  </p>
                )}
              </section>
            </div>

            <div className="results__pair">
              <section className="card" aria-labelledby="referrers-heading">
                <h2 id="referrers-heading" className="card__title">
                  Top referrers
                </h2>
                <ShareList rows={data.referrers.map((row) => ({ key: row.referrer, name: row.referrer, value: row.visits }))} />
              </section>

              <section className="card" aria-labelledby="countries-heading">
                <h2 id="countries-heading" className="card__title">
                  Top countries
                </h2>
                <ShareList
                  rows={data.countries.map((row) => ({
                    key: row.country,
                    name: `${countryFlag(row.country)}  ${row.country}`,
                    value: row.visits,
                  }))}
                />
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div className="figure">
      <dt className="figure__label">{label}</dt>
      <dd className="figure__value tabular">{fullNumber(value)}</dd>
    </div>
  );
}

/** Ranked breakdown: name, proportion bar, count, share of total. */
function ShareList({ rows }: { rows: { key: string; name: string; value: number }[] }) {
  if (rows.length === 0) return <p className="empty">No data yet.</p>;

  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  const max = Math.max(...rows.map((row) => row.value), 1);

  return (
    <ul className="share-list">
      {rows.map((row) => (
        <li className="share-row" key={row.key}>
          <span className="share-row__name truncate" title={row.name}>
            {row.name}
          </span>
          <span className="share-row__bar" aria-hidden="true">
            <span style={{ width: `${Math.max(2, Math.round((row.value / max) * 100))}%` }} />
          </span>
          <span className="share-row__value tabular">{fullNumber(row.value)}</span>
          <span className="share-row__pct tabular">{Math.round((row.value / total) * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}
