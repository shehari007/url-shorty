import Link from 'next/link';
import { APP_VERSION, GITHUB_URL, RELEASE_URL, SITE, shortDomain } from '@/lib/config';
import { Logo } from './Logo';

/** Server component: renders with zero client-side JavaScript. */

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/', label: 'Shorten a link' },
      { href: '/analytics', label: 'Link analytics' },
      { href: '/#features', label: 'Features' },
      { href: '/#how-it-works', label: 'How it works' },
    ],
  },
  {
    title: 'Support',
    links: [
      { href: '/contact', label: 'Contact' },
      { href: '/report', label: 'Report abuse' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/terms', label: 'Terms of service' },
      { href: '/privacy', label: 'Privacy policy' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__about">
            <span className="brand">
              <Logo size={26} />
              <span className="brand__word">
                Shorty<span className="brand__tld">url</span>
              </span>
            </span>
            <p>
              Short links on <span className="mono">{shortDomain}</span>, with QR codes and click analytics. No
              account, no tracking cookies, open source.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="site-footer__heading">{column.title}</h2>
              <nav className="site-footer__links" aria-label={column.title}>
                {column.links.map((link) => (
                  <Link key={link.href + link.label} href={link.href}>
                    {link.label}
                  </Link>
                ))}
                {column.title === 'Product' && (
                  <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                    Source on GitHub
                  </a>
                )}
              </nav>
            </div>
          ))}
        </div>

        <div className="site-footer__bottom">
          <span>
            © {new Date().getFullYear()} {SITE.fullName}. MIT licence.
          </span>
          <span>
            Built by{' '}
            <a href="https://github.com/shehari007" target="_blank" rel="noopener noreferrer">
              {SITE.author}
            </a>{' '}
            ·{' '}
            <a href={RELEASE_URL} target="_blank" rel="noopener noreferrer" title={`Release notes for v${APP_VERSION}`}>
              v{APP_VERSION}
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
