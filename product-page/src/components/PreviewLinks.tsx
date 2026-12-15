import type { Offer } from "../lib/offer.ts";
import type { Product } from "../lib/product.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const LINK = "inline-flex min-h-11 items-center underline aria-[current]:font-semibold aria-[current]:no-underline";

function withParam(search: string, key: string, value: string | null): string {
  const params = new URLSearchParams(search);
  if (value === null) params.delete(key);
  else params.set(key, value);
  return `?${params}`;
}

export function PreviewLinks({ products, offer, search }: { products: Product[]; offer: Offer; search: string }) {
  const params = new URLSearchParams(search);
  const currentSlug = params.get("product") ?? products[0]?.slug;
  const currentNow = params.get("now");
  const dates = [
    { label: "Today", now: null },
    { label: "During the offer", now: offer.startsAt },
    { label: "After the offer", now: new Date(Date.parse(offer.endsAt) + DAY_MS).toISOString() },
  ];

  return (
    <footer className="border-t border-line py-8 text-sm">
      <h2 className="font-semibold">Template preview</h2>
      <nav aria-label="Products" className="mt-2">
        <p className="text-muted">Same template, one JSON file per product:</p>
        <ul>
          {products.map((product) => (
            <li key={product.slug}>
              <a
                href={withParam(search, "product", product.slug)}
                aria-current={product.slug === currentSlug ? "page" : undefined}
                className={LINK}
              >
                {product.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Offer banner dates" className="mt-4">
        <p className="text-muted">Offer banner on a chosen date (sets ?now= in the address):</p>
        <ul className="flex flex-wrap gap-x-5">
          {dates.map((date) => (
            <li key={date.label}>
              <a
                href={withParam(search, "now", date.now)}
                aria-current={date.now === currentNow ? "true" : undefined}
                className={LINK}
              >
                {date.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
