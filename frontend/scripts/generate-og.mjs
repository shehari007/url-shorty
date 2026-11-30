/**
 * Brand asset generator, run by hand, not part of the build.
 *
 *   node scripts/generate-og.mjs
 *
 * Renders the social card once, at two sizes, using Satori (the same engine
 * behind `src/app/opengraph-image.tsx`) so the static asset and the route
 * output stay visually identical:
 *
 *   public/og.png                    1200x630  OpenGraph / Twitter / blog hero
 *   public/github-social-preview.png 1280x640  GitHub, Settings > Social preview
 *
 * Fonts are pulled from Google Fonts on first run and cached in
 * `.cache/fonts/` (gitignored) rather than vendored, so the repo carries no
 * font binaries. Satori reads ttf/otf/woff but NOT woff2, hence the legacy
 * user-agent below, which makes the CSS API hand back woff.
 */
import { ImageResponse } from 'next/og.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FONT_CACHE = join(ROOT, '.cache', 'fonts');

/** A UA old enough that Google Fonts serves woff instead of woff2. */
const LEGACY_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_6_8) AppleWebKit/534.57.2 (KHTML, like Gecko) Version/5.1.7 Safari/534.57.2';

async function loadFont(family, weight, file) {
  const cached = join(FONT_CACHE, file);
  if (existsSync(cached)) return readFile(cached);

  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`,
    { headers: { 'User-Agent': LEGACY_UA } },
  ).then((r) => r.text());

  const url = css.match(/https:\/\/fonts\.gstatic\.com[^)]+/)?.[0];
  if (!url) throw new Error(`Could not resolve a font URL for ${family} ${weight}`);

  const data = Buffer.from(await fetch(url).then((r) => r.arrayBuffer()));
  await mkdir(FONT_CACHE, { recursive: true });
  await writeFile(cached, data);
  return data;
}

/* Element helper, so this file needs no JSX transform. */
const h = (type, props = {}, ...children) => ({
  type,
  props: { ...props, ...(children.length ? { children: children.length === 1 ? children[0] : children } : {}) },
});

/* Palette, mirroring the light theme in src/app/globals.css. */
const C = {
  paper: '#F5F3EE',
  raised: '#FCFBF8',
  ink: '#16150F',
  ink2: '#47443C',
  ink3: '#6B675D',
  rule: '#D8D4C9',
  signal: '#C03C17',
};

const SHORT_DOMAIN = 'short.msyb.dev';
const LONG_URL = 'https://shop.example.com/collections/summer-2026/linen-overshirt-natural?variant=40211&utm_source=newsletter';

/** The "/." mark on an ink tile, matching src/app/icon.svg. */
const mark = (s) =>
  h(
    'svg',
    { width: s, height: s, viewBox: '0 0 32 32', fill: 'none' },
    h('rect', { width: 32, height: 32, rx: 7, fill: C.ink }),
    h('path', { d: 'M18.8 7.2 12.2 24.8', stroke: C.paper, strokeWidth: 3.4, strokeLinecap: 'round' }),
    h('circle', { cx: 22.2, cy: 22.6, r: 2.6, fill: '#E8491D' }),
  );

const mono = (text, style = {}) =>
  h('div', { style: { display: 'flex', fontFamily: 'IBM Plex Mono', fontWeight: 500, ...style } }, text);

function card({ width, height }) {
  const pad = Math.round(width * 0.06);
  return h(
    'div',
    {
      style: {
        width,
        height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: pad,
        background: C.paper,
        color: C.ink,
        fontFamily: 'Schibsted Grotesk',
      },
    },
    /* Brand row */
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: 16 } },
      mark(52),
      h('div', { style: { display: 'flex', fontSize: 34, fontWeight: 800, letterSpacing: -1 } }, 'Shorty'),
      mono('URL', { fontSize: 18, color: C.ink3, letterSpacing: 2, marginTop: 6 }),
      mono(SHORT_DOMAIN, { marginLeft: 'auto', fontSize: 22, color: C.ink3 }),
    ),
    /* Headline */
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', fontSize: 112, fontWeight: 800, lineHeight: 0.94, letterSpacing: -5 } },
      h('div', { style: { display: 'flex' } }, 'Long links,'),
      h('div', { style: { display: 'flex' } }, 'made short', h('span', { style: { color: C.signal } }, '.')),
    ),
    /* Specimen */
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 22, borderTop: `2px solid ${C.ink}` } },
      mono(LONG_URL, { fontSize: 19, color: C.ink3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 18 } },
        mono(`${SHORT_DOMAIN}/`, { fontSize: 38, color: C.ink }),
        mono('k3P9xa', { fontSize: 38, color: C.signal, fontWeight: 600, marginLeft: -18 }),
        mono('FREE · QR CODES · CLICK ANALYTICS · OPEN SOURCE', { marginLeft: 'auto', fontSize: 16, color: C.ink3, letterSpacing: 1.5 }),
      ),
    ),
  );
}

const fonts = [
  { name: 'Schibsted Grotesk', data: await loadFont('Schibsted+Grotesk', 800, 'schibsted-800.woff'), weight: 800, style: 'normal' },
  { name: 'IBM Plex Mono', data: await loadFont('IBM+Plex+Mono', 500, 'plexmono-500.woff'), weight: 500, style: 'normal' },
  { name: 'IBM Plex Mono', data: await loadFont('IBM+Plex+Mono', 600, 'plexmono-600.woff'), weight: 600, style: 'normal' },
];

const targets = [
  { file: 'public/og.png', width: 1200, height: 630 },
  { file: 'public/github-social-preview.png', width: 1280, height: 640 },
];

for (const { file, width, height } of targets) {
  const png = Buffer.from(await new ImageResponse(card({ width, height }), { width, height, fonts }).arrayBuffer());
  await writeFile(join(ROOT, file), png);
  console.log(`${file.padEnd(34)} ${width}x${height}  ${(png.length / 1024).toFixed(0)} KB`);
}
