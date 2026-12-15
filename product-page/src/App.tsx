import { useEffect, useState } from "react";
import { Benefits } from "./components/Benefits.tsx";
import { Faq } from "./components/Faq.tsx";
import { HowToServe } from "./components/HowToServe.tsx";
import { Ingredients } from "./components/Ingredients.tsx";
import { OfferBanner } from "./components/OfferBanner.tsx";
import { PreviewLinks } from "./components/PreviewLinks.tsx";
import { ProductHero } from "./components/ProductHero.tsx";
import { Reviews } from "./components/Reviews.tsx";
import { Section } from "./components/Section.tsx";
import offerJson from "./data/offer.json";
import { isOfferActive, parseOffer, resolveNow } from "./lib/offer.ts";
import { parseProduct } from "./lib/product.ts";

// Every JSON file in data/products becomes a page: adding a product needs no code change.
const productFiles: Record<string, unknown> = import.meta.glob("./data/products/*.json", {
  eager: true,
  import: "default",
});
const products = Object.entries(productFiles).map(([file, json]) => parseProduct(json, file));
const offer = parseOffer(offerJson);

const MINUTE_MS = 60 * 1000;

function useNow(search: string) {
  const [realNow, setRealNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setRealNow(new Date()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  return resolveNow(search, realNow);
}

export function App() {
  const search = window.location.search;
  const { now, simulated } = useNow(search);
  const slug = new URLSearchParams(search).get("product");
  const product = slug ? products.find((candidate) => candidate.slug === slug) : products[0];

  useEffect(() => {
    if (product) document.title = product.name;
  }, [product]);

  return (
    <>
      {simulated && (
        <p className="border-b border-dashed border-line px-4 py-2 text-center text-xs text-muted">
          Preview: showing the page as of {now.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      )}
      {isOfferActive(offer, now) && <OfferBanner offer={offer} />}
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <main>
          {product ? (
            <>
              <ProductHero product={product} />
              <Section title="Why you'll like it">
                <Benefits benefits={product.benefits} />
              </Section>
              <Section title="How to serve">
                <HowToServe steps={product.howToServe} />
              </Section>
              <Section title="Ingredients">
                <Ingredients ingredients={product.ingredients} allergenNote={product.allergenNote} />
              </Section>
              <Section title="FAQs">
                <Faq faqs={product.faqs} />
              </Section>
              <Section title="Reviews">
                <Reviews reviews={product.reviews} />
              </Section>
            </>
          ) : (
            <h1 className="py-10 font-serif text-2xl font-semibold">Product not found</h1>
          )}
        </main>
        <PreviewLinks products={products} offer={offer} search={search} />
      </div>
    </>
  );
}
