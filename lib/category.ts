import { CATEGORIES, type CategoryData, type GemstoneType } from "@/data/categories";
import { getCatalog } from "./catalog";

function matchesCollection(slug: string, categorySlug: string, categoryName: string) {
  if (slug === "jewellery") return true;
  if (categorySlug === slug) return true;
  const name = categoryName.toLowerCase();
  if (slug === "rings") return name.includes("ring") || name.includes("band");
  if (slug === "earrings") return name.includes("earring") || name.includes("stud");
  if (slug === "necklaces") return name.includes("necklace") || name.includes("pendant");
  if (slug === "bracelets") return name.includes("bracelet");
  if (slug === "mens-collection") return /\b(men|mens|men's|men’s|gent)\b/.test(name);
  return false;
}

function findStyle(text: string, subs: { id: string; label: string }[]) {
  const s = text.toLowerCase();
  const byLabel = subs.find(sub => s.includes(sub.id.replace(/-/g, " ")) || s.includes(sub.label.toLowerCase()));
  if (byLabel) return byLabel.id;
  if (/\b(eternity|half[- ]eternity)\b/.test(s)) {
    const eternity = subs.find(sub => sub.id === "eternity");
    if (eternity) return eternity.id;
  }
  if (/\b(band|bands|wedding)\b/.test(s)) {
    const band = subs.find(sub => sub.id === "classic-bands" || sub.id === "bands");
    if (band) return band.id;
  }
  if (/\b(men|mens|men's|men’s|gent)\b/.test(s)) {
    const mens = subs.find(sub => sub.id === "mens");
    if (mens) return mens.id;
  }
  return undefined;
}

function matchSubcategory(
  p: { categorySlug: string; categoryName: string; name: string; description: string; specs?: Record<string, string>; tags?: string[] },
  subs: { id: string; label: string }[],
) {
  if (!subs.length) return p.categorySlug;
  const styleValues = p.specs
    ? [p.specs.ring_style, p.specs.earring_style, p.specs.necklace_style, p.specs.bracelet_style, p.specs.jewellery_style]
        .filter(Boolean)
        .join(" ")
    : "";
  const candidates = [
    p.categoryName,
    styleValues,
    (p.tags ?? []).join(" "),
    p.name,
    p.description,
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const matched = findStyle(candidate, subs);
    if (matched) return matched;
  }
  return p.categorySlug;
}

export async function getCategory(slug: string): Promise<CategoryData | undefined> {
  const catalog = await getCatalog();
  if (!catalog) return Object.hasOwn(CATEGORIES, slug) ? CATEGORIES[slug] : undefined;
  const all = slug === "jewellery";
  const cat = catalog.categories.find(c => c.slug === slug);
  const hasBase = Object.hasOwn(CATEGORIES, slug);
  if (!all && !cat && !hasBase) return;
  const base = hasBase ? CATEGORIES[slug] : CATEGORIES.jewellery;
  const subcategories = all ? CATEGORIES.jewellery.subcategories : (hasBase ? base.subcategories : []);
  const filterStyles = all ? CATEGORIES.jewellery.subcategories : (hasBase ? (base.filterStyles ?? base.subcategories) : []);
  const products = catalog.products.filter(p => matchesCollection(slug, p.categorySlug, p.categoryName));
  return {
    ...base, slug, title: cat?.name ?? (hasBase ? base.title : "All jewellery"),
    description: cat?.description || (hasBase ? base.description : ""),
    links: catalog.links.map(link => ({...link, slug: link.id})),
    subcategories,
    filterStyles,
    products: products.map((p, i) => {
      const diamonds = p.variants.length ? p.variants.map(v => v.diamond_type) : p.diamonds;
      const gemstones: GemstoneType[] = [];
      if (diamonds.some(d => /lab/i.test(d))) gemstones.push("Lab Diamond");
      if (diamonds.some(d => /natural/i.test(d))) gemstones.push("Natural Diamond");
      return {
        id: p.id, name: p.name, price: p.price, prices: p.prices, variantGBP: p.variantGBP,
        stock: p.stock, image: p.image, categoryLabel: p.categoryName,
        subcategory: all ? p.categorySlug : matchSubcategory(p, subcategories),
        metals: [],
        gemstone: gemstones[0], gemstones, isNew: catalog.products.indexOf(p) < 4,
        bestSellerRank: p.best ? i : products.length + i,
      };
    }),
  };
}
