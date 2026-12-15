import { Fragment } from "react";
import type { Offer } from "../lib/offer.ts";

export function OfferBanner({ offer }: { offer: Offer }) {
  const parts = offer.code ? offer.text.split(offer.code) : [offer.text];
  return (
    <aside aria-label="Current offer" className="bg-ink px-4 py-3 text-center text-sm text-surface">
      <p>
        {parts.map((part, index) => (
          <Fragment key={index}>
            {index > 0 && (
              <strong className="rounded border border-dashed border-surface/60 px-1.5 py-0.5 font-mono tracking-wide">
                {offer.code}
              </strong>
            )}
            {part}
          </Fragment>
        ))}
      </p>
    </aside>
  );
}
