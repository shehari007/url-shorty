import { fullNumber } from '@/lib/format';
import type { PlatformStats } from '@/lib/types';

/**
 * Live platform totals. A server component: the figures are fetched with the
 * page and arrive as text in the HTML, with no client code at all.
 */

const FIGURES: { key: keyof PlatformStats; label: string }[] = [
  { key: 'totalLinks', label: 'Links shortened' },
  { key: 'totalClicks', label: 'Clicks served' },
  { key: 'qrDownloads', label: 'QR codes downloaded' },
  { key: 'linksToday', label: 'Created today' },
];

export function StatsBand({ totals }: { totals: PlatformStats }) {
  return (
    <dl className="figures">
      {FIGURES.map((figure) => (
        <div className="figure" key={figure.key}>
          <dt className="figure__label">{figure.label}</dt>
          <dd className="figure__value tabular">{fullNumber(totals[figure.key])}</dd>
        </div>
      ))}
    </dl>
  );
}
