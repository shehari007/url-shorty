'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError, api } from '@/lib/api';
import { hostOf, prettyUrl, timeAgo } from '@/lib/format';
import type { PublicLink } from '@/lib/types';
import { QrDialog } from './QrDialog';
import { ChartIcon, CheckIcon, CopyIcon, QrIcon, ShareIcon, TrashIcon } from './ui/icons';

const HISTORY_KEY = 'shorty:history:v3';
const HISTORY_LIMIT = 15;

interface HistoryEntry {
  code: string;
  shortUrl: string;
  destination: string;
  createdAt: string;
}

type Status = { tone: 'error' | 'ok'; text: string } | null;

function readHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]).filter((entry) => entry?.shortUrl) : [];
  } catch {
    return [];
  }
}

function writeHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
  } catch {
    // Private browsing / quota exceeded: history is a convenience, not a requirement.
  }
}

const bare = (url: string) => url.replace(/^https?:\/\//, '');

export function Shortener() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [result, setResult] = useState<(PublicLink & { reused?: boolean }) | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [qrTarget, setQrTarget] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setHistory(readHistory());
    return () => clearTimeout(copyTimer.current);
  }, []);

  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const url = value.trim();
      if (!url) {
        setStatus({ tone: 'error', text: 'Paste a link to shorten first.' });
        inputRef.current?.focus();
        return;
      }

      setLoading(true);
      setStatus(null);
      try {
        // Forgiving about a missing scheme: people paste bare domains.
        const link = await api.createLink(/^https?:\/\//i.test(url) ? url : `https://${url}`);
        setResult(link);
        setValue('');
        setHistory((current) => {
          const next = [
            { code: link.code, shortUrl: link.shortUrl, destination: link.destination, createdAt: new Date().toISOString() },
            ...current.filter((entry) => entry.shortUrl !== link.shortUrl),
          ].slice(0, HISTORY_LIMIT);
          writeHistory(next);
          return next;
        });
      } catch (error) {
        setResult(null);
        setStatus({ tone: 'error', text: error instanceof ApiError ? error.message : 'Something went wrong. Please try again.' });
        inputRef.current?.focus();
      } finally {
        setLoading(false);
      }
    },
    [value],
  );

  const copy = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 1800);
    } catch {
      setStatus({ tone: 'error', text: 'Could not copy. Select the link and copy it manually.' });
    }
  }, []);

  const share = useCallback(
    async (url: string) => {
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title: 'Shorty link', url });
          return;
        } catch {
          // Share sheet dismissed: fall through to copying.
        }
      }
      void copy(url);
    },
    [copy],
  );

  const removeEntry = useCallback((shortUrl: string) => {
    setHistory((current) => {
      const next = current.filter((entry) => entry.shortUrl !== shortUrl);
      writeHistory(next);
      return next;
    });
  }, []);

  const clearHistory = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    writeHistory([]);
    setHistory([]);
    setConfirmClear(false);
  };

  const analyticsHref = (url: string) => `/analytics?url=${encodeURIComponent(url)}`;

  return (
    <div className="shortener">
      <form className="shortener__form" onSubmit={submit} noValidate>
        <label htmlFor="shorten-url" className="shortener__label">
          URL
        </label>
        <input
          ref={inputRef}
          id="shorten-url"
          className="shortener__input"
          type="url"
          inputMode="url"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="https://example.com/a/very/long/path"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={status?.tone === 'error' || undefined}
          aria-describedby="shorten-status"
          disabled={loading}
        />
        <button type="submit" className="btn btn--primary shortener__submit" aria-busy={loading} disabled={loading}>
          {loading ? <span className="spinner" aria-hidden="true" /> : null}
          {loading ? 'Shortening' : 'Shorten'}
        </button>
      </form>

      <p id="shorten-status" className={`shortener__status shortener__status--${status?.tone ?? 'idle'}`} role="status" aria-live="polite">
        {status?.text}
      </p>

      {result && (
        <section className="result" aria-labelledby="result-heading">
          <div className="result__head">
            <h2 id="result-heading" className="kicker">
              {result.reused ? 'Already shortened, same link' : 'Your short link'}
            </h2>
          </div>

          <a className="result__url" href={result.shortUrl} target="_blank" rel="noopener noreferrer">
            {bare(result.shortUrl)}
          </a>

          <div className="result__actions">
            <button type="button" className="btn btn--primary btn--sm" onClick={() => void copy(result.shortUrl)}>
              {copied === result.shortUrl ? <CheckIcon /> : <CopyIcon />}
              {copied === result.shortUrl ? 'Copied' : 'Copy'}
            </button>
            <button type="button" className="btn btn--sm" onClick={() => setQrTarget(result.shortUrl)}>
              <QrIcon /> QR code
            </button>
            <button type="button" className="btn btn--sm" onClick={() => void share(result.shortUrl)}>
              <ShareIcon /> Share
            </button>
            <Link className="btn btn--sm" href={analyticsHref(result.shortUrl)}>
              <ChartIcon /> Analytics
            </Link>
          </div>

          <dl className="result__meta">
            <div>
              <dt>Destination</dt>
              <dd className="mono" title={result.destination}>
                {prettyUrl(result.destination, 64)}
              </dd>
            </div>
            <div>
              <dt>Saved</dt>
              <dd className="mono">{Math.max(0, result.destination.length - result.shortUrl.length)} characters</dd>
            </div>
          </dl>
        </section>
      )}

      {history.length > 0 && (
        <section className="history" aria-labelledby="history-heading">
          <div className="history__head">
            <h2 id="history-heading" className="kicker">
              Recent, in this browser
            </h2>
            <button
              type="button"
              className="link-btn"
              onClick={clearHistory}
              onBlur={() => setConfirmClear(false)}
              data-danger={confirmClear || undefined}
            >
              {confirmClear ? 'Confirm: clear history' : 'Clear'}
            </button>
          </div>

          <ul className="history__list">
            {history.map((entry) => (
              <li className="history__item" key={entry.shortUrl}>
                <div className="history__body">
                  <a className="history__short" href={entry.shortUrl} target="_blank" rel="noopener noreferrer">
                    {bare(entry.shortUrl)}
                  </a>
                  <span className="history__meta" title={entry.destination}>
                    {hostOf(entry.destination)} · {timeAgo(entry.createdAt)}
                  </span>
                </div>
                <div className="history__actions">
                  <button type="button" className="icon-btn" onClick={() => void copy(entry.shortUrl)} aria-label={`Copy ${bare(entry.shortUrl)}`}>
                    {copied === entry.shortUrl ? <CheckIcon /> : <CopyIcon />}
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setQrTarget(entry.shortUrl)} aria-label={`QR code for ${bare(entry.shortUrl)}`}>
                    <QrIcon />
                  </button>
                  <Link className="icon-btn" href={analyticsHref(entry.shortUrl)} aria-label={`Analytics for ${bare(entry.shortUrl)}`}>
                    <ChartIcon />
                  </Link>
                  <button type="button" className="icon-btn" onClick={() => removeEntry(entry.shortUrl)} aria-label={`Remove ${bare(entry.shortUrl)} from history`}>
                    <TrashIcon />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <QrDialog url={qrTarget} onClose={() => setQrTarget(null)} />
    </div>
  );
}
