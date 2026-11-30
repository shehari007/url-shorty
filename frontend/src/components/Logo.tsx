/**
 * Brand mark: a path slash and a full stop on an ink tile. "/." reads as the
 * end of a URL, which is the entire product: everything after the slash, kept
 * short.
 *
 * Colours come from CSS classes (see `.logo` in globals.css) so the tile flips
 * with the theme. `inverse` is for marks placed on an always-dark surface.
 * Pure SVG with no hooks, so it renders in Server Components.
 */
export function Logo({ size = 28, inverse = false }: { size?: number; inverse?: boolean }) {
  return (
    <svg
      className={inverse ? 'logo logo--inverse' : 'logo'}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Shorty"
    >
      <rect className="logo__tile" width="32" height="32" rx="7" />
      <path className="logo__slash" d="M18.8 7.2 12.2 24.8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <circle className="logo__dot" cx="22.2" cy="22.6" r="2.6" />
    </svg>
  );
}

/** Wordmark plus mark, used in the header, footer and admin screens. */
export function LogoLockup({ size = 28, textSize = 17, inverse = false }: { size?: number; textSize?: number; inverse?: boolean }) {
  return (
    <>
      <Logo size={size} inverse={inverse} />
      <span className="brand__word" style={{ fontSize: textSize }}>
        Shorty
      </span>
    </>
  );
}
