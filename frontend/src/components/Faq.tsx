/**
 * Native `<details>` accordion: works without JavaScript, and every answer is in
 * the served HTML for crawlers as well as in the page's FAQPage JSON-LD.
 * Sharing a `name` makes the browser keep only one item open at a time.
 */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((item) => (
        <details className="faq__item" name="faq" key={item.q}>
          <summary className="faq__q">{item.q}</summary>
          <p className="faq__a">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
