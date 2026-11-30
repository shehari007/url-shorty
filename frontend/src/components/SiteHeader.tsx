'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { GITHUB_URL, SITE } from '@/lib/config';
import { useThemeMode } from '@/theme/ThemeProvider';
import { Logo } from './Logo';
import { ArrowUpRightIcon, CloseIcon, MenuIcon, MoonIcon, SunIcon } from './ui/icons';

const NAV = [
  { href: '/', label: 'Shorten' },
  { href: '/analytics', label: 'Analytics' },
  { href: '/report', label: 'Report abuse' },
  { href: '/contact', label: 'Contact' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { mode, toggle } = useThemeMode();
  const [menuOpen, setMenuOpen] = useState(false);

  // Navigating closes the mobile menu.
  useEffect(() => setMenuOpen(false), [pathname]);

  const isCurrent = (href: string) => (pathname === href ? 'page' : undefined);
  const themeLabel = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label={`${SITE.fullName} home`}>
          <Logo size={26} />
          <span className="brand__word">
            Shorty<span className="brand__tld">url</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="nav__link" aria-current={isCurrent(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <a className="header-link only-desktop" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            Source <ArrowUpRightIcon size={14} />
          </a>
          <button type="button" className="icon-btn" aria-label={themeLabel} title={themeLabel} onClick={toggle}>
            {mode === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            type="button"
            className="icon-btn only-mobile"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile" hidden={!menuOpen}>
        <div className="container">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="mobile-nav__link" aria-current={isCurrent(item.href)}>
              {item.label}
            </Link>
          ))}
          <a className="mobile-nav__link" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            Source on GitHub <ArrowUpRightIcon size={14} />
          </a>
        </div>
      </nav>
    </header>
  );
}
