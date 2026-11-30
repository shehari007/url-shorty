import { ImageResponse } from 'next/og';
import { SITE, shortDomain } from '@/lib/config';

export const alt = `${SITE.fullName}, free URL shortener with QR codes and click analytics`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Social preview card, rendered at build time by Satori. Same layout as
 * `scripts/generate-og.mjs` (which writes the static `public/og.png`), but with
 * this deployment's short domain.
 *
 * The brand fonts are fetched once at build. If that fails (an offline build),
 * Satori's bundled font is used instead, so the build never breaks over it.
 */

/** A UA old enough that Google Fonts serves woff, which Satori reads (woff2 it does not). */
const LEGACY_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_6_8) AppleWebKit/534.57.2 (KHTML, like Gecko) Version/5.1.7 Safari/534.57.2';

async function loadFont(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`, {
      headers: { 'User-Agent': LEGACY_UA },
    }).then((response) => response.text());
    const url = css.match(/https:\/\/fonts\.gstatic\.com[^)]+/)?.[0];
    return url ? await fetch(url).then((response) => response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

const C = { paper: '#F5F3EE', ink: '#16150F', ink3: '#6B675D', signal: '#C03C17' };
const LONG_URL = 'https://shop.example.com/collections/summer-2026/linen-overshirt-natural?variant=40211&utm_source=newsletter';

export default async function OpengraphImage() {
  const [display, mono, monoBold] = await Promise.all([
    loadFont('Schibsted+Grotesk', 800),
    loadFont('IBM+Plex+Mono', 500),
    loadFont('IBM+Plex+Mono', 600),
  ]);

  const fonts = [
    display && { name: 'Schibsted Grotesk', data: display, weight: 800 as const, style: 'normal' as const },
    mono && { name: 'IBM Plex Mono', data: mono, weight: 500 as const, style: 'normal' as const },
    monoBold && { name: 'IBM Plex Mono', data: monoBold, weight: 600 as const, style: 'normal' as const },
  ].filter((font): font is NonNullable<typeof font> => Boolean(font));

  const monoStyle = { display: 'flex', fontFamily: 'IBM Plex Mono', fontWeight: 500 } as const;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: C.paper,
          color: C.ink,
          fontFamily: 'Schibsted Grotesk',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="52" height="52" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="7" fill={C.ink} />
            <path d="M18.8 7.2 12.2 24.8" stroke={C.paper} strokeWidth="3.4" strokeLinecap="round" />
            <circle cx="22.2" cy="22.6" r="2.6" fill="#E8491D" />
          </svg>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>Shorty</div>
          <div style={{ ...monoStyle, fontSize: 18, color: C.ink3, letterSpacing: 2, marginTop: 6 }}>URL</div>
          <div style={{ ...monoStyle, marginLeft: 'auto', fontSize: 22, color: C.ink3 }}>{shortDomain}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 112, fontWeight: 800, lineHeight: 0.94, letterSpacing: -5 }}>
          <div style={{ display: 'flex' }}>Long links,</div>
          <div style={{ display: 'flex' }}>
            made short<span style={{ color: C.signal }}>.</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 22, borderTop: `2px solid ${C.ink}` }}>
          <div style={{ ...monoStyle, fontSize: 19, color: C.ink3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {LONG_URL}
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ ...monoStyle, fontSize: 38 }}>{shortDomain}/</div>
            <div style={{ ...monoStyle, fontSize: 38, fontWeight: 600, color: C.signal }}>k3P9xa</div>
            <div style={{ ...monoStyle, marginLeft: 'auto', fontSize: 16, color: C.ink3, letterSpacing: 1.5 }}>
              FREE · QR CODES · CLICK ANALYTICS · OPEN SOURCE
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
