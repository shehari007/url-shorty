import type { Metadata } from 'next';
import Link from 'next/link';
import { Faq } from '@/components/Faq';
import { Shortener } from '@/components/Shortener';
import { StatsBand } from '@/components/StatsBand';
import { fetchFromServer } from '@/lib/api';
import { SITE, SITE_URL, shortDomain } from '@/lib/config';
import { ORG_ID, SITE_ID, jsonLd, updatedAt } from '@/lib/seo';
import type { PublicStatsResponse } from '@/lib/types';

const TITLE = `${SITE.fullName}, Free URL Shortener with QR Codes and Click Analytics`;

export const metadata: Metadata = {
  // `absolute` opts out of the root "%s · Shorty" template. The brand name is
  // already in this title and would otherwise appear twice.
  title: { absolute: TITLE },
  description: SITE.description,
  alternates: { canonical: '/' },
};

// Statistics are re-fetched at most once a minute. The shell stays static.
export const revalidate = 60;

const FEATURES = [
  {
    title: 'Instant, no signup',
    body: 'Paste a link, press Shorten, done. No account, no email confirmation, no paywall on the basics.',
  },
  {
    title: 'Analytics that mean something',
    body: 'Total and unique clicks, daily trends, referrers, countries and device split, with bot traffic separated out.',
  },
  {
    title: 'QR codes built in',
    body: 'Every link gets a downloadable, print-ready QR code for posters, packaging and slides.',
  },
  {
    title: 'Actively moderated',
    body: 'Destinations are screened when a link is made and re-checked while it is in use. Abuse reports reach a human.',
  },
  {
    title: 'Fast everywhere',
    body: 'Redirects resolve in milliseconds, wherever the person clicking happens to be.',
  },
  {
    title: 'Open source',
    body: 'The whole stack is MIT licensed and on GitHub. Read it, audit it, or run your own copy.',
  },
] as const;

/** What happens to a link between being created and being clicked. */
const SAFETY = [
  {
    stage: 'At creation',
    body: 'The destination is checked against our blocklist and live phishing and malware feeds. Private and internal addresses are refused outright.',
  },
  {
    stage: 'While it is live',
    body: 'Links in use are re-scanned on a schedule, so a page that turns malicious after it was shortened is taken down without anyone having to notice.',
  },
  {
    stage: 'When reported',
    body: 'A report triggers an immediate re-check. Confirmed threats stop redirecting at once; everything else is reviewed by a moderator.',
  },
] as const;

/** Shown in the hero as a worked example. The domain is a reserved example domain. */
const EXAMPLE_LONG =
  'https://shop.example.com/collections/summer-2026/linen-overshirt-natural?variant=40211&utm_source=newsletter&utm_medium=email&utm_campaign=june-drop';
const EXAMPLE_CODE = 'k3P9xa';

const STEPS = [
  {
    title: 'Paste your link',
    body: 'Drop in any long https:// URL. We validate and normalise it before anything is saved.',
  },
  {
    title: 'Get your short link',
    body: `You get a clean ${shortDomain} link plus a QR code, ready to share immediately.`,
  },
  {
    title: 'Watch the clicks',
    body: 'Paste the short link into Analytics any time to see who clicked, from where, and when.',
  },
];

const FAQ = [
  {
    q: 'Do my short links expire?',
    a: 'No. Links stay live indefinitely unless they are reported and removed for abuse, or an administrator sets an expiry date on them.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. Shortening, QR codes and analytics are all available without signing up. Your recent links are kept in your browser so you can find them again.',
  },
  {
    q: 'Is there a limit on how many links I can create?',
    a: 'There is a fair-use rate limit to stop automated abuse, which normal use will never hit. If you need bulk access, get in touch.',
  },
  {
    q: 'What information do you collect about clicks?',
    a: 'For each click we record a timestamp, the referring site, an approximate country, and the browser and device type. We do not use tracking cookies and we do not sell data.',
  },
  {
    q: 'What happens to malicious links?',
    a: 'Destinations are checked against our blocklist and live phishing and malware feeds when a link is created, and re-checked while the link is in use. Anyone can report a link: confirmed threats are taken offline at once, and links crossing our report threshold are disabled pending review.',
  },
  {
    q: 'Can I get analytics for a link someone else made?',
    a: 'Yes. Aggregate click statistics for any Shorty link are public. Individual visitor details are never exposed.',
  },
];

export default async function HomePage() {
  const stats = await fetchFromServer<PublicStatsResponse>('/api/v1/stats', 60);
  const totals = stats?.totals;

  /**
   * Structured data, so Google can render a richer result for the home page.
   *
   * The `Organization` and `WebSite` nodes come from the root layout; this graph
   * only references them by `@id` so the entity is not declared twice.
   */
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: TITLE,
      description: SITE.description,
      inLanguage: 'en',
      isPartOf: { '@id': SITE_ID },
      dateModified: updatedAt('/'),
      about: { '@id': `${SITE_URL}/#app` },
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE_URL}/opengraph-image` },
    },
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE.fullName,
      url: SITE_URL,
      description: SITE.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      // A price of 0 is what makes the "Free" annotation eligible; omitting the
      // offer entirely just reads as "price unknown".
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
      featureList: FEATURES.map((feature) => feature.title),
      screenshot: `${SITE_URL}/opengraph-image`,
      isAccessibleForFree: true,
      publisher: { '@id': ORG_ID },
      author: { '@type': 'Person', name: SITE.author, url: 'https://github.com/shehari007' },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      isPartOf: { '@id': `${SITE_URL}/#webpage` },
      mainEntity: FAQ.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
    {
      '@type': 'HowTo',
      '@id': `${SITE_URL}/#howto`,
      name: 'How to shorten a URL with Shorty',
      totalTime: 'PT1M',
      step: STEPS.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.title,
        text: step.body,
      })),
    },
  ];

  const exampleShort = `${shortDomain}/${EXAMPLE_CODE}`;
  const saved = EXAMPLE_LONG.length - `https://${exampleShort}`.length;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graph) }} />

      {/* ------------------------------ hero ------------------------------ */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__lead">
            <p className="kicker">URL shortener · free · open source</p>
            <h1 className="hero__title">
              Long links,
              <br />
              made short<span className="hero__stop">.</span>
            </h1>
            <p className="hero__lede">
              Turn unwieldy URLs into clean <span className="mono">{shortDomain}</span> links, then see who clicked,
              from where, and when. QR code included. No account needed.
            </p>

            <Shortener />

            <p className="hero__note">
              By shortening a link you agree to the <Link href="/terms">Terms</Link> and{' '}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </div>

          <figure className="specimen" aria-label="Example of a shortened link">
            <div className="specimen__row">
              <span className="specimen__label">Before</span>
              <span className="specimen__count tabular">{EXAMPLE_LONG.length} chars</span>
            </div>
            <p className="specimen__long">{EXAMPLE_LONG}</p>

            <div className="specimen__cut" aria-hidden="true">
              <span>−{saved}</span>
            </div>

            <div className="specimen__row">
              <span className="specimen__label">After</span>
              <span className="specimen__count tabular">{`https://${exampleShort}`.length} chars</span>
            </div>
            <p className="specimen__short">
              {shortDomain}/<b>{EXAMPLE_CODE}</b>
            </p>

            <dl className="specimen__facts">
              <div>
                <dt>QR code</dt>
                <dd>Included</dd>
              </div>
              <div>
                <dt>Analytics</dt>
                <dd>Public, aggregate</dd>
              </div>
              <div>
                <dt>Expires</dt>
                <dd>Never</dd>
              </div>
            </dl>
            <figcaption className="specimen__caption">Example. Your link gets its own random code.</figcaption>
          </figure>
        </div>
      </section>

      {/* ----------------------------- stats ------------------------------ */}
      {totals && (
        <section className="stats" aria-labelledby="stats-heading">
          <div className="container">
            <h2 id="stats-heading" className="sr-only">
              Platform statistics
            </h2>
            <StatsBand totals={totals} />
          </div>
        </section>
      )}

      {/* ---------------------------- features ---------------------------- */}
      <section className="section" id="features" aria-labelledby="features-heading">
        <div className="container section__grid">
          <header className="section__head">
            <p className="kicker">Features</p>
            <h2 id="features-heading" className="section__title">
              Everything a link shortener should do.
            </h2>
            <p className="section__lede">And the safety work that keeps the domain worth trusting.</p>
          </header>

          <ol className="index-list">
            {FEATURES.map((feature, index) => (
              <li key={feature.title}>
                <span className="index-list__num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="index-list__title">{feature.title}</h3>
                <p className="index-list__body">{feature.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ----------------------------- safety ----------------------------- */}
      <section className="band" aria-labelledby="safety-heading">
        <div className="container section__grid">
          <header className="section__head">
            <p className="kicker">Trust and safety</p>
            <h2 id="safety-heading" className="section__title">
              A short link hides where it goes. So we check.
            </h2>
            <p className="section__lede">
              Shorteners are a favourite tool for phishing. Every Shorty link is screened three times over.
            </p>
          </header>

          <ol className="checks">
            {SAFETY.map((item, index) => (
              <li key={item.stage}>
                <span className="checks__num" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="checks__stage">{item.stage}</h3>
                <p className="checks__body">{item.body}</p>
              </li>
            ))}
          </ol>
          <p className="band__cta">
            Seen a Shorty link being abused? <Link href="/report">Report it</Link>.
          </p>
        </div>
      </section>

      {/* -------------------------- how it works -------------------------- */}
      <section className="section" id="how-it-works" aria-labelledby="how-heading">
        <div className="container">
          <header className="section__head section__head--inline">
            <p className="kicker">How it works</p>
            <h2 id="how-heading" className="section__title">
              Three steps, about ten seconds.
            </h2>
          </header>

          <ol className="steps">
            {STEPS.map((step, index) => (
              <li className="step" key={step.title}>
                <span className="step__num" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className="step__title">{step.title}</h3>
                <p className="step__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------- faq ------------------------------ */}
      <section className="section section--ruled" id="faq" aria-labelledby="faq-heading">
        <div className="container section__grid">
          <header className="section__head">
            <p className="kicker">FAQ</p>
            <h2 id="faq-heading" className="section__title">
              Questions, answered.
            </h2>
            <p className="section__lede">
              Something else? <Link href="/contact">Send us a message</Link>. We read everything.
            </p>
          </header>

          <Faq items={FAQ} />
        </div>
      </section>
    </>
  );
}
