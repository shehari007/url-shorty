import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { safeEqual } from '../../lib/crypto.js';
import { AppError } from '../../lib/errors.js';
import { cache, sendOk } from '../../lib/http.js';
import { runThreatScan } from './service.js';

/**
 * `GET /api/cron/threat-scan`, called by Vercel Cron (or any scheduler) with
 * `Authorization: Bearer $CRON_SECRET`. Vercel attaches that header itself when
 * a `CRON_SECRET` environment variable exists on the project.
 */
export async function handleThreatScanCron(req: Request, res: Response) {
  // No secret configured means the endpoint does not exist, not that it is open.
  if (!env.CRON_SECRET) throw AppError.notFound();

  if (!safeEqual(req.headers.authorization ?? '', `Bearer ${env.CRON_SECRET}`)) {
    throw AppError.unauthorized('Invalid cron credentials');
  }

  const summary = await runThreatScan();
  cache.noStore(res);
  return sendOk(res, summary);
}
