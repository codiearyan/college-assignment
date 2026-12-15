import type { Product } from "../lib/product.ts";

export function Benefits({ benefits }: { benefits: Product["benefits"] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {benefits.map((benefit) => (
        <li key={benefit.title} className="rounded-lg bg-card p-4">
          <h3 className="font-semibold">{benefit.title}</h3>
          <p className="mt-1 text-sm text-muted">{benefit.text}</p>
        </li>
      ))}
    </ul>
  );
}
