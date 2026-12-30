import { cache } from "react";

type Category = { id: string; name: string; slug: string; description: string | null };
type Variant = {
  sku: string; metal: string; diamond_type: string; carat: string; ring_size: string;
  shape: string; setting_type: string; price: number; stock: number; is_enabled: boolean;
};
type Row = {
  slug: string; name: string; description: string; short_description: string;
  category: string; is_featured: boolean; is_bestseller: boolean;
  price: number; sale_price: number | null; selling_price_gbp: number | null; stock: number;
  metal_options: string[]; diamond_type: string[]; carat_range: string;
  key_specifications?: Record<string, string>; tags?: string[];
  product_media: { url: string; media_type: string; is_primary: boolean; sort_order: number }[];
  product_prices: { currency: string; price: number; sale_price: number | null }[];
  product_variants: Variant[];
};

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function read<T>(query: string): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const res = await fetch(url + "/rest/v1/" + query + "&limit=500&offset=" + rows.length, {
      headers: { apikey: key! }, cache: "no-store",
    });
    if (!res.ok) throw new Error("Catalog request failed (" + res.status + ")");
    const page: T[] = await res.json();
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

function mapProduct(row: Row, category: Category) {
  const images = row.product_media.filter(m => m.media_type === "image" &&
    m.url.startsWith(url + "/storage/v1/object/public/detara-product-images/"))
    .sort((a,b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map(m => m.url);
  if (!images.length) images.push("/catalog-placeholder.svg");

  const prices: Record<string, number> = {};
  for (const p of row.product_prices) {
    const amount = p.sale_price ?? p.price;
    if (amount > 0) prices[p.currency] = amount;
  }
  prices.GBP ??= row.sale_price ?? row.selling_price_gbp ?? row.price;
  const variants = row.product_variants.filter(v => v.is_enabled)
    .sort((a,b) => Number(b.stock > 0) - Number(a.stock > 0) || a.sku.localeCompare(b.sku));
  const first = variants[0];
  const stock = first?.stock ?? (row.product_variants.length ? 0 : row.stock);
  const shape = first?.shape || row.key_specifications?.diamond_shape;
  const spec = shape ? `${shape}-cut diamond · Lab-grown` : "Fine diamond · Lab-grown & Natural";
  return {
    id: row.slug, name: row.name, description: row.description || row.short_description,
    shortDescription: row.short_description || "",
    categorySlug: category.slug, categoryName: category.name, images, image: images[0],
    featured: row.is_featured, best: row.is_bestseller, variants, prices, stock,
    variantGBP: first?.price || 0, price: first?.price || prices.GBP,
    spec, carat: row.carat_range,
    diamonds: row.diamond_type, defaultMetal: 1,
    specs: row.key_specifications ?? {}, tags: row.tags ?? [],
  };
}
export type LiveProduct = ReturnType<typeof mapProduct>;

export const getCatalog = cache(async () => {
  if (!key && !url) return null;
  if (!url || !key) throw new Error("Set both Supabase public variables in .env.local");
  const [categories, rows] = await Promise.all([
    read<Category>("categories?select=id,name,slug,description&is_active=eq.true&order=sort_order,id"),
    read<Row>("products?select=slug,name,description,short_description,category,is_featured,is_bestseller,price,sale_price,selling_price_gbp,stock,metal_options,diamond_type,carat_range,key_specifications,tags,product_media(url,media_type,is_primary,sort_order),product_prices(currency,price,sale_price),product_variants(sku,metal,diamond_type,carat,ring_size,shape,setting_type,price,stock,is_enabled)&is_active=eq.true&is_draft=eq.false&product_page_status=eq.published&order=created_at.desc,id"),
  ]);
  const products = rows.flatMap(row => {
    const cat = categories.find(c => c.name === row.category);
    return cat ? [mapProduct(row, cat)] : [];
  });
  const links = categories.map(c => ({
    label: c.name, id: c.slug, href: "/collections/" + c.slug,
    image: products.find(p => p.categorySlug === c.slug)?.image ?? "/images/hero.png",
  }));
  return { categories, products, links };
});
