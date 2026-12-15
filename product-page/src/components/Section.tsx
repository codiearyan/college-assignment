import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="font-serif text-xl font-semibold sm:text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
