import type { ReactNode } from 'react';

export interface HeroPoint {
  title: string;
  body: string;
}

/**
 * Two-column page header for interior pages: the argument on the left, the
 * thing you came to do on the right. Pure markup, so it renders on the server.
 */
export function PageHero({
  eyebrow,
  title,
  lede,
  points,
  aside,
}: {
  eyebrow: string;
  title: string;
  lede: ReactNode;
  points?: readonly HeroPoint[];
  /** The panel on the right, usually a form or a lookup box. */
  aside: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="container page-hero__inner">
        <div className="page-hero__lead">
          <p className="kicker">{eyebrow}</p>
          <h1 className="page-hero__title">{title}</h1>
          <p className="page-hero__lede">{lede}</p>

          {points && points.length > 0 && (
            <ol className="points">
              {points.map((point, index) => (
                <li key={point.title}>
                  <span className="points__num" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h2 className="points__title">{point.title}</h2>
                    <p className="points__body">{point.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="page-hero__aside">{aside}</div>
      </div>
    </section>
  );
}
