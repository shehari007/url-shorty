import { env } from '../config/env.js';
import { APP_VERSION } from '../config/version.js';

/**
 * Live threat-intelligence lookups for destination URLs.
 *
 * `risk.ts` scores what a URL *looks like*; this asks services that actually
 * crawl the web whether it *is* known-bad. Two providers, each enabled by its
 * key being present:
 *
 *  - Google Safe Browsing v4 (phishing, malware, unwanted software). Batches
 *    500 URLs per request, so it carries the scheduled rescan.
 *  - URLhaus by abuse.ch (malware distribution URLs). One URL per request, so it
 *    is capped during scans.
 *
 * Plain `fetch`, no SDK: each provider is one POST, and an SDK would add a
 * dependency tree to a serverless bundle for no extra capability.
 */

export type ThreatSource = 'google_safe_browsing' | 'urlhaus';

export interface ThreatMatch {
  url: string;
  source: ThreatSource;
  /** The provider's own label, e.g. `SOCIAL_ENGINEERING` or `malware_download`. */
  threatType: string;
}

export interface ThreatLookup {
  matches: ThreatMatch[];
  /** Providers that failed. Their silence is not a clean verdict. */
  errors: string[];
}

const SAFE_BROWSING_ENDPOINT = 'https://safebrowsing.googleapis.com/v4/threatMatches:find';
const SAFE_BROWSING_MAX_ENTRIES = 500;
const URLHAUS_ENDPOINT = 'https://urlhaus-api.abuse.ch/v1/url/';
const URLHAUS_CONCURRENCY = 8;

export function threatIntelEnabled(): boolean {
  return Boolean(env.SAFE_BROWSING_API_KEY || env.URLHAUS_AUTH_KEY);
}

/** Display name for messages and audit entries. */
export function sourceLabel(source: ThreatSource): string {
  return source === 'google_safe_browsing' ? 'Google Safe Browsing' : 'URLhaus';
}

/* -------------------------------------------------------------------------- */
/*  Providers                                                                 */
/* -------------------------------------------------------------------------- */

interface SafeBrowsingResponse {
  matches?: Array<{ threatType?: string; threat?: { url?: string } }>;
}

async function querySafeBrowsing(urls: string[], timeoutMs: number): Promise<ThreatMatch[]> {
  const matches: ThreatMatch[] = [];

  for (let start = 0; start < urls.length; start += SAFE_BROWSING_MAX_ENTRIES) {
    const chunk = urls.slice(start, start + SAFE_BROWSING_MAX_ENTRIES);
    const response = await fetch(SAFE_BROWSING_ENDPOINT, {
      method: 'POST',
      // Header rather than `?key=`, so the key never lands in a proxy or access log.
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.SAFE_BROWSING_API_KEY! },
      body: JSON.stringify({
        client: { clientId: 'url-shorty', clientVersion: APP_VERSION },
        threatInfo: {
          threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
          platformTypes: ['ANY_PLATFORM'],
          threatEntryTypes: ['URL'],
          threatEntries: chunk.map((url) => ({ url })),
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) throw new Error(`Safe Browsing responded ${response.status}`);

    const body = (await response.json()) as SafeBrowsingResponse;
    for (const match of body.matches ?? []) {
      // The API echoes each threat entry exactly as submitted.
      if (match.threat?.url) {
        matches.push({ url: match.threat.url, source: 'google_safe_browsing', threatType: match.threatType ?? 'UNKNOWN' });
      }
    }
  }

  return matches;
}

interface UrlhausResponse {
  query_status?: string;
  url_status?: string;
  threat?: string;
}

async function queryUrlhausOne(url: string, timeoutMs: number): Promise<ThreatMatch | null> {
  const response = await fetch(URLHAUS_ENDPOINT, {
    method: 'POST',
    headers: { 'Auth-Key': env.URLHAUS_AUTH_KEY! },
    body: new URLSearchParams({ url }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) throw new Error(`URLhaus responded ${response.status}`);

  const body = (await response.json()) as UrlhausResponse;
  // `no_results` is the clean answer. An `offline` entry is a takedown that has
  // already happened; blocking it forever would punish a site that was cleaned.
  if (body.query_status !== 'ok' || body.url_status === 'offline') return null;
  return { url, source: 'urlhaus', threatType: body.threat ?? 'malware' };
}

async function queryUrlhaus(urls: string[], timeoutMs: number): Promise<ThreatMatch[]> {
  const matches: ThreatMatch[] = [];
  let failure: unknown = null;

  for (let start = 0; start < urls.length; start += URLHAUS_CONCURRENCY) {
    const settled = await Promise.allSettled(
      urls.slice(start, start + URLHAUS_CONCURRENCY).map((url) => queryUrlhausOne(url, timeoutMs)),
    );
    for (const result of settled) {
      if (result.status === 'fulfilled' && result.value) matches.push(result.value);
      if (result.status === 'rejected') failure ??= result.reason;
    }
  }

  // Partial results are still worth acting on; report the failure alongside them.
  if (failure && matches.length === 0) throw failure;
  return matches;
}

/* -------------------------------------------------------------------------- */
/*  Lookups                                                                   */
/* -------------------------------------------------------------------------- */

export interface LookupOptions {
  timeoutMs?: number;
  /** Cap on URLhaus lookups, which cost one request each. */
  urlhausLimit?: number;
}

/** Checks every URL against every configured provider. Never throws. */
export async function lookupThreats(urls: readonly string[], options: LookupOptions = {}): Promise<ThreatLookup> {
  const unique = [...new Set(urls)];
  const timeoutMs = options.timeoutMs ?? env.THREAT_CHECK_TIMEOUT_MS;
  const tasks: Array<{ name: string; run: Promise<ThreatMatch[]> }> = [];

  if (unique.length === 0) return { matches: [], errors: [] };

  if (env.SAFE_BROWSING_API_KEY) {
    tasks.push({ name: 'google_safe_browsing', run: querySafeBrowsing(unique, timeoutMs) });
  }
  if (env.URLHAUS_AUTH_KEY) {
    const subset = options.urlhausLimit === undefined ? unique : unique.slice(0, options.urlhausLimit);
    tasks.push({ name: 'urlhaus', run: queryUrlhaus(subset, timeoutMs) });
  }

  const settled = await Promise.allSettled(tasks.map((task) => task.run));
  const matches: ThreatMatch[] = [];
  const errors: string[] = [];

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') matches.push(...result.value);
    else errors.push(`${tasks[index]!.name}: ${(result.reason as Error)?.message ?? 'failed'}`);
  });

  // One verdict per URL; Safe Browsing is listed first and wins ties.
  const byUrl = new Map<string, ThreatMatch>();
  for (const match of matches) if (!byUrl.has(match.url)) byUrl.set(match.url, match);

  return { matches: [...byUrl.values()], errors };
}

/* -------------------------------------------------------------------------- */
/*  Single-URL check with a verdict cache                                     */
/* -------------------------------------------------------------------------- */

const CACHE_MAX_ENTRIES = 5000;
const CLEAN_TTL_MS = 30 * 60_000;
const THREAT_TTL_MS = 6 * 60 * 60_000;

const verdicts = new Map<string, { match: ThreatMatch | null; expiresAt: number }>();

/** Test hook. */
export function clearThreatCache(): void {
  verdicts.clear();
}

/**
 * Creation-time check. Returns the match, or null when the URL is clean *or*
 * could not be checked: an outage at Google must not take link creation down
 * with it, and the scheduled scan re-checks anything that slipped through.
 */
export async function checkUrl(url: string): Promise<{ match: ThreatMatch | null; errors: string[] }> {
  if (!threatIntelEnabled()) return { match: null, errors: [] };

  const cached = verdicts.get(url);
  if (cached && cached.expiresAt > Date.now()) return { match: cached.match, errors: [] };

  const { matches, errors } = await lookupThreats([url]);
  const match = matches[0] ?? null;

  // Only cache a full answer. A clean result from half the providers is not one.
  if (match || errors.length === 0) {
    if (verdicts.size >= CACHE_MAX_ENTRIES) verdicts.delete(verdicts.keys().next().value!);
    verdicts.set(url, { match, expiresAt: Date.now() + (match ? THREAT_TTL_MS : CLEAN_TTL_MS) });
  }

  return { match, errors };
}
