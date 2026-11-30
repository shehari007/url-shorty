import { and, desc, eq, gte, inArray, isNull, or, sql } from 'drizzle-orm';
import { env } from '../../config/env.js';
import { db } from '../../db/index.js';
import { links } from '../../db/schema.js';
import { logger } from '../../lib/logger.js';
import { lookupThreats, sourceLabel, threatIntelEnabled, type ThreatMatch } from '../../lib/threat-intel.js';
import { extractHostname } from '../../lib/url-safety.js';
import { recordAudit } from '../admin/audit.js';

/**
 * Automatic takedown of links whose destination a threat feed has confirmed as
 * phishing or malware. Runs on three triggers so nobody has to sign in to do it:
 *
 *  - `creation`: someone tries to shorten a URL that is already listed.
 *  - `report`:   an abuse report arrives and the destination checks out as bad.
 *  - `scan`:     the scheduled sweep finds a live link that has *turned* bad
 *                since it was created, which is the common phishing pattern.
 *
 * Every takedown is written to the audit log with no actor, so the console
 * shows what the system did and why, and a moderator can reverse it.
 */

export type QuarantineTrigger = 'creation' | 'report' | 'scan';

const SYSTEM_CLIENT = { ip: 'system', userAgent: 'shorty-threat-intel' };
const DAY_MS = 24 * 60 * 60_000;
/** A batch of 500 is one Safe Browsing request; give it more room than a single lookup. */
const SCAN_TIMEOUT_MS = 10_000;
/** URLhaus costs one request per URL, so only the most recently active get it. */
const URLHAUS_SCAN_LIMIT = 100;

async function quarantineLinks(ids: number[], match: ThreatMatch, trigger: QuarantineTrigger): Promise<number> {
  if (ids.length === 0) return 0;

  const note = `Auto-blocked: ${sourceLabel(match.source)} (${match.threatType})`;
  const [result] = await db
    .update(links)
    // A moderator's existing note is kept; the audit entry carries the detail.
    .set({ blacklisted: 1, flagged: 1, adminNote: sql`COALESCE(${links.adminNote}, ${note})` })
    .where(and(inArray(links.id, ids), eq(links.blacklisted, 0)));

  const host = extractHostname(match.url);
  await Promise.all(
    ids.map((id) =>
      recordAudit({
        actor: null,
        action: 'link.auto_blocked',
        entity: 'link',
        entityId: id,
        meta: { trigger, source: match.source, threatType: match.threatType, host },
        client: SYSTEM_CLIENT,
      }),
    ),
  );

  logger.warn({ ids, host, trigger, source: match.source, threatType: match.threatType }, 'links auto-blocked by threat intel');
  return result.affectedRows;
}

/** Blocks every live link pointing at the destination with this hash. */
export async function quarantineDestination(
  urlHash: string,
  match: ThreatMatch,
  trigger: QuarantineTrigger,
): Promise<number> {
  const rows = await db
    .select({ id: links.id })
    .from(links)
    .where(and(eq(links.urlHash, urlHash), eq(links.blacklisted, 0), isNull(links.deletedAt)));

  return quarantineLinks(
    rows.map((row) => row.id),
    match,
    trigger,
  );
}

/* -------------------------------------------------------------------------- */
/*  Scheduled scan                                                            */
/* -------------------------------------------------------------------------- */

export interface ThreatScanSummary {
  enabled: boolean;
  /** Distinct destinations checked. */
  scanned: number;
  threats: number;
  linksBlocked: number;
  errors: string[];
  durationMs: number;
}

async function scan(): Promise<ThreatScanSummary> {
  const startedAt = Date.now();
  const summary: ThreatScanSummary = { enabled: threatIntelEnabled(), scanned: 0, threats: 0, linksBlocked: 0, errors: [], durationMs: 0 };
  if (!summary.enabled) return summary;

  // Links that are live *and* in use. A link nobody has clicked in a month
  // harms nobody, and the next click puts it back inside the window.
  const since = new Date(Date.now() - env.THREAT_SCAN_LOOKBACK_DAYS * DAY_MS);
  const rows = await db
    .select({ id: links.id, url: links.mainUrl })
    .from(links)
    .where(
      and(
        eq(links.blacklisted, 0),
        eq(links.expiredStatus, 0),
        isNull(links.deletedAt),
        or(gte(links.lastClickedAt, since), gte(links.timeIssued, since)),
      ),
    )
    // Most recently active first, so a capped batch covers the links that matter.
    .orderBy(desc(sql`COALESCE(${links.lastClickedAt}, ${links.timeIssued})`))
    .limit(env.THREAT_SCAN_BATCH);

  const idsByUrl = new Map<string, number[]>();
  for (const row of rows) {
    const ids = idsByUrl.get(row.url);
    if (ids) ids.push(row.id);
    else idsByUrl.set(row.url, [row.id]);
  }

  const { matches, errors } = await lookupThreats([...idsByUrl.keys()], {
    timeoutMs: SCAN_TIMEOUT_MS,
    urlhausLimit: URLHAUS_SCAN_LIMIT,
  });

  for (const match of matches) {
    summary.linksBlocked += await quarantineLinks(idsByUrl.get(match.url) ?? [], match, 'scan');
  }

  summary.scanned = idsByUrl.size;
  summary.threats = matches.length;
  summary.errors = errors;
  summary.durationMs = Date.now() - startedAt;

  if (errors.length) logger.error({ errors }, 'threat scan: one or more providers failed');
  logger.info({ ...summary, errors: undefined }, 'threat scan complete');
  return summary;
}

let inFlight: Promise<ThreatScanSummary> | null = null;

/** Joins a scan already in progress rather than starting a second, which would double-audit. */
export function runThreatScan(): Promise<ThreatScanSummary> {
  inFlight ??= scan().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * In-process schedule for the long-running server (`src/index.ts`). Serverless
 * deployments use the cron endpoint instead, since nothing stays up to tick.
 */
export function startThreatScanSchedule(): void {
  if (env.THREAT_SCAN_INTERVAL_MIN === 0 || !threatIntelEnabled()) return;

  const tick = () => {
    runThreatScan().catch((error: unknown) => logger.error({ err: error }, 'threat scan failed'));
  };

  // First pass shortly after boot rather than a full interval later.
  setTimeout(tick, 30_000).unref();
  setInterval(tick, env.THREAT_SCAN_INTERVAL_MIN * 60_000).unref();
  logger.info({ everyMinutes: env.THREAT_SCAN_INTERVAL_MIN }, 'threat scan scheduled');
}
