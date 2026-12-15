import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { averageRating, discountPercent, parseProduct } from "./product.ts";

const load = (slug: string): unknown =>
  JSON.parse(readFileSync(new URL(`../data/products/${slug}.json`, import.meta.url), "utf-8"));

test("the classic product file parses and carries what the brief asks for", () => {
  const product = parseProduct(load("classic-cold-brew"), "classic-cold-brew.json");
  assert.equal(product.name, "Daily Brew Classic Cold Brew, 200 ml × 6 pack");
  assert.equal(product.price, 540);
  assert.equal(product.mrp, 600);
  assert.equal(product.benefits.length, 3);
  assert.equal(product.faqs.length, 4);
  assert.ok(product.ingredients.length > 0);
  assert.ok(product.howToServe.length > 0);
  assert.ok(product.reviews.length > 0);
});

test("every file in data/products parses, so a new product cannot ship a broken page", () => {
  const files = readdirSync(new URL("../data/products/", import.meta.url)).filter((file) => file.endsWith(".json"));
  assert.ok(files.length >= 2);
  for (const file of files) parseProduct(load(file.replace(/\.json$/, "")), file);
});

test("the hazelnut product file parses with the same template shape", () => {
  const product = parseProduct(load("hazelnut-cold-brew"), "hazelnut-cold-brew.json");
  assert.ok(product.name.startsWith("Daily Brew Hazelnut Cold Brew"));
  assert.equal(typeof product.allergenNote, "string");
});

test("parseProduct names the file and the field when something is missing or wrong", () => {
  const good = load("classic-cold-brew");
  assert.ok(typeof good === "object" && good !== null);
  assert.throws(() => parseProduct({ ...good, name: "" }, "x.json"), /x\.json.*"name"/);
  assert.throws(() => parseProduct({ ...good, faqs: [] }, "x.json"), /x\.json.*"faqs"/);
  assert.throws(() => parseProduct({ ...good, price: 700 }, "x.json"), /x\.json.*price.*MRP/);
  assert.throws(
    () => parseProduct({ ...good, reviews: [{ author: "A", rating: 6, text: "t" }] }, "x.json"),
    /x\.json.*"rating"/,
  );
});

test("discountPercent is the saving against MRP, rounded to a whole percent", () => {
  assert.equal(discountPercent(540, 600), 10);
  assert.equal(discountPercent(570, 630), 10);
  assert.equal(discountPercent(600, 600), 0);
});

test("averageRating is the mean of the review ratings", () => {
  assert.equal(averageRating([{ rating: 5 }, { rating: 4 }, { rating: 5 }]).toFixed(1), "4.7");
});
