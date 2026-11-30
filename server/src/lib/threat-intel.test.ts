import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `config/env.ts` parses at import, so the keys must exist before it loads.
vi.hoisted(() => {
  process.env.SAFE_BROWSING_API_KEY = 'sb-test-key';
  process.env.URLHAUS_AUTH_KEY = 'uh-test-key';
});

const { checkUrl, clearThreatCache, lookupThreats } = await import('./threat-intel.js');

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function mockFetch(handlers: { safeBrowsing?: Handler; urlhaus?: Handler }) {
  const fetchMock = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    if (url.includes('safebrowsing.googleapis.com')) return (handlers.safeBrowsing ?? (() => json({})))(url, init);
    if (url.includes('urlhaus-api.abuse.ch')) {
      return (handlers.urlhaus ?? (() => json({ query_status: 'no_results' })))(url, init);
    }
    throw new Error(`unexpected fetch ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const sbCalls = (fetchMock: ReturnType<typeof mockFetch>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).includes('safebrowsing'));

beforeEach(() => clearThreatCache());
afterEach(() => vi.unstubAllGlobals());

describe('lookupThreats', () => {
  it('reports Safe Browsing matches and keeps the key out of the URL', async () => {
    const fetchMock = mockFetch({
      safeBrowsing: () =>
        json({ matches: [{ threatType: 'SOCIAL_ENGINEERING', threat: { url: 'https://phish.example/login' } }] }),
    });

    const result = await lookupThreats(['https://phish.example/login', 'https://good.example/']);

    expect(result.errors).toEqual([]);
    expect(result.matches).toEqual([
      { url: 'https://phish.example/login', source: 'google_safe_browsing', threatType: 'SOCIAL_ENGINEERING' },
    ]);
    const [url, init] = sbCalls(fetchMock)[0]!;
    expect(String(url)).not.toContain('key=');
    expect((init!.headers as Record<string, string>)['X-Goog-Api-Key']).toBe('sb-test-key');
  });

  it('splits Safe Browsing lookups into batches of 500', async () => {
    const fetchMock = mockFetch({});
    const urls = Array.from({ length: 1201 }, (_, i) => `https://site${i}.example/`);

    await lookupThreats(urls, { urlhausLimit: 0 });

    const sizes = sbCalls(fetchMock).map(([, init]) => JSON.parse(String(init!.body)).threatInfo.threatEntries.length);
    expect(sizes).toEqual([500, 500, 201]);
  });

  it('treats only listed, non-offline URLhaus entries as threats', async () => {
    mockFetch({
      urlhaus: (_url, init) => {
        const target = new URLSearchParams(String(init.body)).get('url');
        if (target === 'https://online.example/payload.exe') {
          return json({ query_status: 'ok', url_status: 'online', threat: 'malware_download' });
        }
        if (target === 'https://cleaned.example/') return json({ query_status: 'ok', url_status: 'offline' });
        return json({ query_status: 'no_results' });
      },
    });

    const { matches } = await lookupThreats([
      'https://online.example/payload.exe',
      'https://cleaned.example/',
      'https://unknown.example/',
    ]);

    expect(matches).toEqual([{ url: 'https://online.example/payload.exe', source: 'urlhaus', threatType: 'malware_download' }]);
  });

  it('collects provider failures instead of throwing', async () => {
    mockFetch({ safeBrowsing: () => json({ error: 'quota' }, 429) });

    const result = await lookupThreats(['https://site.example/']);

    expect(result.matches).toEqual([]);
    expect(result.errors).toEqual(['google_safe_browsing: Safe Browsing responded 429']);
  });
});

describe('checkUrl', () => {
  it('caches a clean verdict', async () => {
    const fetchMock = mockFetch({});

    await checkUrl('https://site.example/');
    await checkUrl('https://site.example/');

    expect(sbCalls(fetchMock)).toHaveLength(1);
  });

  it('fails open and does not cache when a provider is down', async () => {
    const fetchMock = mockFetch({ safeBrowsing: () => Promise.reject(new Error('network down')) });

    const first = await checkUrl('https://site.example/');
    await checkUrl('https://site.example/');

    expect(first.match).toBeNull();
    expect(first.errors).toHaveLength(1);
    expect(sbCalls(fetchMock)).toHaveLength(2);
  });
});
