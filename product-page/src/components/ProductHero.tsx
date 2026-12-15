import { discountPercent, type Product } from "../lib/product.ts";

export function ProductHero({ product }: { product: Product }) {
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: product.currency,
    trailingZeroDisplay: "stripIfInteger",
  });
  const discount = discountPercent(product.price, product.mrp);

  return (
    <section className="py-6 md:grid md:grid-cols-2 md:items-center md:gap-10 md:py-10">
      <img
        src={product.image.src}
        alt={product.image.alt}
        width={400}
        height={400}
        className="aspect-square w-full rounded-lg bg-card object-cover"
      />
      <div className="mt-5 md:mt-0">
        <h1 className="font-serif text-2xl leading-tight font-semibold sm:text-3xl md:text-4xl">{product.name}</h1>
        <p className="mt-2 text-muted">{product.tagline}</p>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-semibold">
            <span className="sr-only">Price </span>
            {money.format(product.price)}
          </span>
          {discount > 0 && (
            <>
              <span className="text-muted">
                MRP <s>{money.format(product.mrp)}</s>
              </span>
              <span className="font-semibold text-saving">{discount}% off</span>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
