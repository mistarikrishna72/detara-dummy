import test from "node:test";
import assert from "node:assert/strict";
import { catalogLabel } from "./lib/currency.ts";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://catalog.invalid";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "fixture";
const { getCatalog } = await import("./lib/catalog.ts");

test("published storefront reads, price precedence and stock", async t => {
  const photo = "https://catalog.invalid/storage/v1/object/public/detara-product-images/";
  const row = {
    name: "Example", category: "Rings", slug: "example", stock: 10, metal_options: [], diamond_type: [],
    product_media: [false,true].map(is_primary => ({
      url: photo + is_primary, media_type: "image", is_primary,
    })),
    product_prices: [{currency:"GBP", price:120, sale_price:100}, {currency:"EUR", price:135}],
    product_variants: [
      {sku:"disabled", stock:7, is_enabled:false},
      {sku:"sold", stock:0, is_enabled:true},
      {sku:"available", stock:2, price:100, metal:"Gold", is_enabled:true},
    ],
  };
  let published = true;
  t.mock.method(globalThis, "fetch", async (path, options) => {
    assert.equal(options.cache, "no-store");
    const url = new URL(path);
    const query = url.searchParams;
    assert.equal(query.get("is_active"), "eq.true");
    if (url.pathname.endsWith("/categories")) return Response.json([{slug:"rings", name:"Rings"}]);
    assert.equal(query.get("is_draft"), "eq.false");
    assert.equal(query.get("product_page_status"), "eq.published");
    assert.doesNotMatch(query.get("select"), /category_id|cost|pricing_config/);
    return Response.json(published ? [row, {...row,category:"Inactive"}] : []);
  });
  const {products} = await getCatalog();
  assert.equal(products.length, 1);
  const p = products[0];
  assert.equal(p.image, photo + "true");
  assert.equal(p.stock, 2);
  assert.deepEqual(p.variants.map(v => v.sku), ["available","sold"]);
  assert.match(catalogLabel(p,"GBP"), / 100$/);
  assert.match(catalogLabel(p,"EURO"), / 135$/);
  assert.match(catalogLabel({...p,variantGBP:79},"USD"), / 100$/);
  row.product_variants = row.product_variants.slice(0,1);
  assert.equal((await getCatalog()).products[0].stock, 0);
  published = false;
  assert.deepEqual((await getCatalog()).products, []);
});
