import type { Product } from "../lib/product.ts";

export function Faq({ faqs }: { faqs: Product["faqs"] }) {
  return (
    <div className="divide-y divide-line">
      {faqs.map((faq) => (
        <details key={faq.question} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
            {faq.question}
            <span aria-hidden="true" className="text-xl text-muted">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <p className="pb-4 text-muted">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}
