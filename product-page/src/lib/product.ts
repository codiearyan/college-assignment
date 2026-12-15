import { list, record, text, type Json } from "./validate.ts";

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  image: { src: string; alt: string };
  price: number;
  mrp: number;
  currency: string;
  benefits: { title: string; text: string }[];
  ingredients: string[];
  allergenNote: string | null;
  howToServe: string[];
  faqs: { question: string; answer: string }[];
  reviews: { author: string; rating: number; text: string }[];
};

function amount(source: Json, key: string, where: string): number {
  const value = source[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${where}: "${key}" must be a number above 0`);
  }
  return value;
}

function line(item: unknown, where: string): string {
  if (typeof item !== "string" || item.trim() === "") throw new Error(`${where}: must be a non-empty string`);
  return item;
}

function rating(source: Json, where: string): number {
  const value = source.rating;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error(`${where}: "rating" must be a whole number from 1 to 5`);
  }
  return value;
}

export function parseProduct(json: unknown, file: string): Product {
  const source = record(json, file);
  const image = record(source.image, `${file} image`);
  const currency = text(source, "currency", file);
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error(`${file}: "currency" must be a 3-letter code like INR`);
  if (source.allergenNote !== null) text(source, "allergenNote", file);

  const product: Product = {
    slug: text(source, "slug", file),
    name: text(source, "name", file),
    tagline: text(source, "tagline", file),
    image: { src: text(image, "src", `${file} image`), alt: text(image, "alt", `${file} image`) },
    price: amount(source, "price", file),
    mrp: amount(source, "mrp", file),
    currency,
    benefits: list(source, "benefits", file, (item, where) => {
      const benefit = record(item, where);
      return { title: text(benefit, "title", where), text: text(benefit, "text", where) };
    }),
    ingredients: list(source, "ingredients", file, line),
    allergenNote: source.allergenNote === null ? null : text(source, "allergenNote", file),
    howToServe: list(source, "howToServe", file, line),
    faqs: list(source, "faqs", file, (item, where) => {
      const faq = record(item, where);
      return { question: text(faq, "question", where), answer: text(faq, "answer", where) };
    }),
    reviews: list(source, "reviews", file, (item, where) => {
      const review = record(item, where);
      return { author: text(review, "author", where), rating: rating(review, where), text: text(review, "text", where) };
    }),
  };
  if (product.price > product.mrp) {
    throw new Error(`${file}: price (${product.price}) is higher than MRP (${product.mrp})`);
  }
  return product;
}

export function discountPercent(price: number, mrp: number): number {
  return Math.round(((mrp - price) / mrp) * 100);
}

export function averageRating(reviews: { rating: number }[]): number {
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}
