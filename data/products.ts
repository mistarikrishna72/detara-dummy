import { CATEGORIES, type CategoryProduct } from "@/data/categories";
import { earrings, newArrivals, rings, type Product } from "@/data/home";

export type MetalOption = {
  id: string;
  label: string;
  swatch: string;
  multiplier: number;
};

export type SizeOption = {
  primary: string;
  secondary?: string;
};

export type ProductDetail = {
  id: string;
  name: string;
  categorySlug: string;
  categoryLabel: string;
  subcategoryLabel: string;
  description: string;
  shortDescription?: string;
  specs: string[];
  basePrice: number;
  images: string[];
  caratOptions: string[];
  defaultCarat: string;
  defaultMetalId: string;
  defaultOrigin: "Natural" | "Lab - Grown";
  sizeHeading: string;
  sizeOptions: SizeOption[];
  defaultSize: SizeOption;
  related: Product[];
};

export const METAL_OPTIONS: MetalOption[] = [
  {
    id: "14k-white-gold",
    label: "14K White Gold",
    swatch: "linear-gradient(135deg, #c2c1be 0%, #f5f5f4 52%, #a8a7a4 100%)",
    multiplier: 1,
  },
  {
    id: "14k-yellow-gold",
    label: "14K Yellow Gold",
    swatch: "linear-gradient(135deg, #d8b14c 0%, #f7ebbf 52%, #c49b36 100%)",
    multiplier: 1,
  },
  {
    id: "14k-rose-gold",
    label: "14K Rose Gold",
    swatch: "linear-gradient(135deg, #d89678 0%, #f5d2be 52%, #c97f5f 100%)",
    multiplier: 1,
  },
  {
    id: "18k-white-gold",
    label: "18K White Gold",
    swatch: "linear-gradient(135deg, #cecdca 0%, #fafafa 52%, #b5b4b1 100%)",
    multiplier: 1.12,
  },
  {
    id: "18k-yellow-gold",
    label: "18K Yellow Gold",
    swatch: "linear-gradient(135deg, #e1b94f 0%, #faf1d8 52%, #cca137 100%)",
    multiplier: 1.12,
  },
  {
    id: "18k-rose-gold",
    label: "18K Rose Gold",
    swatch: "linear-gradient(135deg, #df9d7e 0%, #f7d9c6 52%, #cc8464 100%)",
    multiplier: 1.12,
  },
  {
    id: "platinum-950",
    label: "Platinum 950",
    swatch: "linear-gradient(135deg, #d7d9dc 0%, #ffffff 52%, #aeb2b6 100%)",
    multiplier: 1.24,
  },
];

export const CARAT_OPTIONS = ["0.25 CT", "0.50 CT", "0.70 CT", "1.00 CT", "1.50 CT", "2.00 CT"];

export const BRACELET_CARAT_OPTIONS = ["1.00 CT", "2.00 CT", "3.00 CT", "4.00 CT", "5.00 CT"];

export const CARAT_MULTIPLIER: Record<string, number> = {
  "0.25 CT": 0.68,
  "0.50 CT": 0.82,
  "0.70 CT": 0.92,
  "1.00 CT": 1,
  "1.50 CT": 1.32,
  "2.00 CT": 1.68,
  "3.00 CT": 1.98,
  "4.00 CT": 2.35,
  "5.00 CT": 2.75,
};

const RING_SIZES: SizeOption[] = [
  { primary: "4", secondary: "UK H" },
  { primary: "4.5", secondary: "UK I" },
  { primary: "5", secondary: "UK J" },
  { primary: "5.5", secondary: "UK K" },
  { primary: "6", secondary: "UK L" },
  { primary: "6.5", secondary: "UK M" },
  { primary: "7", secondary: "UK N" },
  { primary: "7.5", secondary: "UK O" },
  { primary: "8", secondary: "UK P" },
  { primary: "8.5", secondary: "UK Q" },
  { primary: "9", secondary: "UK R" },
  { primary: "9.5", secondary: "UK S" },
  { primary: "10", secondary: "UK T" },
];

const EARRING_SIZES: SizeOption[] = [
  { primary: "12 mm", secondary: "Petite" },
  { primary: "15 mm", secondary: "Classic" },
  { primary: "18 mm", secondary: "Drop" },
  { primary: "22 mm", secondary: "Medium" },
  { primary: "26 mm", secondary: "Statement" },
];

const NECKLACE_SIZES: SizeOption[] = [
  { primary: "16 in", secondary: "40 cm" },
  { primary: "17 in", secondary: "43 cm" },
  { primary: "18 in", secondary: "45 cm" },
  { primary: "20 in", secondary: "50 cm" },
  { primary: "22 in", secondary: "55 cm" },
];

const BRACELET_SIZES: SizeOption[] = [
  { primary: "16" },
  { primary: "17" },
  { primary: "18" },
  { primary: "19" },
  { primary: "20" },
  { primary: "21" },
  { primary: "22" },
];

const LIFESTYLE_BY_CATEGORY: Record<string, string> = {
  rings: "/images/collection-rings.webp",
  earrings: "/images/collection-earrings.webp",
  necklaces: "/images/collection-necklace.webp",
  bracelets: "/images/collection-bracelets.webp",
  "mens-collection": "/images/man-collection.webp",
  "kiss-collection": "/images/collection-kiss.webp",
  "custom-jewellery": "/images/step-setting.webp",
  jewellery: "/images/collection-rings.webp",
};

const ALT_GALLERY_BY_CATEGORY: Record<string, [string, string]> = {
  rings: ["/images/ring-2.webp", "/images/ring-3.webp"],
  earrings: ["/images/earring-1.webp", "/images/stud-earrings.webp"],
  necklaces: ["/images/necklace.webp", "/images/gemstone.webp"],
  bracelets: ["/images/bracelet.webp", "/images/collection-bracelets2.webp"],
  "mens-collection": ["/images/mens.webp", "/images/ring-3.webp"],
  "kiss-collection": ["/images/kiss.webp", "/images/ring-1.webp"],
  "custom-jewellery": ["/images/custom.webp", "/images/engagement-ring.webp"],
  jewellery: ["/images/ring-1.webp", "/images/earring-2.webp"],
};

export const MORE_COLLECTIONS = [
  { label: "Rings", image: "/images/ring-1.webp", href: "/collections/rings" },
  { label: "Earrings", image: "/images/stud-earrings.webp", href: "/collections/earrings" },
  { label: "Necklaces", image: "/images/gemstone.webp", href: "/collections/necklaces" },
  { label: "Men's Jewellery", image: "/images/mens.webp", href: "/collections/mens-collection" },
  { label: "Gemstone", image: "/images/earring-gem.webp", href: "/collections/earrings" },
];

const FEATURED_PRODUCT: ProductDetail = {
  id: "olive-branch-drop-earrings",
  name: "Olive Branch Lab Diamond Drop Earrings",
  categorySlug: "earrings",
  categoryLabel: "Earrings",
  subcategoryLabel: "Drop",
  description:
    "Elegant drop earring with a refined olive branch silhouette, set with brilliant lab-grown diamond",
  specs: ["D-G Colour", "VVS-Clarity", "Excellent Cut", "IGI/GIA Certified"],
  basePrice: 1850,
  images: [
    "/images/earring-2.webp",
    "/images/collection-earrings.webp",
    "/images/earring-2.webp",
    "/images/earring-1.webp",
  ],
  caratOptions: CARAT_OPTIONS,
  defaultCarat: "1.00 CT",
  defaultMetalId: "14k-rose-gold",
  defaultOrigin: "Lab - Grown",
  sizeHeading: "Drop Length",
  sizeOptions: EARRING_SIZES,
  defaultSize: EARRING_SIZES[2],
  related: [
    { id: "ring-1", name: "Riviera Eternity Lab Diamond Ring (1 Ct. Tw.)", price: 1290, image: "/images/ring-1.webp" },
    { id: "ear-3", name: "Pear Drop Diamond Earrings", price: 1290, image: "/images/earring-gem.webp" },
    { id: "ear-1", name: "Elizabeth Taylor Baguette Lab Diamond Huggie Earrings", price: 1290, image: "/images/earring-1.webp" },
  ],
};

function sizeConfigForCategory(slug: string): {
  heading: string;
  options: SizeOption[];
  defaultSize: SizeOption;
} {
  if (slug === "earrings") {
    return { heading: "Drop Length", options: EARRING_SIZES, defaultSize: EARRING_SIZES[1] };
  }
  if (slug === "necklaces") {
    return { heading: "Chain Length", options: NECKLACE_SIZES, defaultSize: NECKLACE_SIZES[2] };
  }
  if (slug === "bracelets") {
    return {
      heading: "Bracelet length * · cm",
      options: BRACELET_SIZES,
      defaultSize: BRACELET_SIZES[2],
    };
  }
  return {
    heading: "Ring size * · US / UK",
    options: RING_SIZES,
    defaultSize: RING_SIZES[2],
  };
}

function descriptionFor(name: string, categoryLabel: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("eternity")) {
    return "A continuous band of matched diamonds set in solid precious metal for effortless everyday brilliance.";
  }
  if (lower.includes("stud")) {
    return "Classic four-prong diamond studs proportioned to catch the light from every angle.";
  }
  if (lower.includes("huggie") || lower.includes("hoop")) {
    return "Articulated diamond huggie hoops crafted with precision pavé and a seamless click clasp.";
  }
  if (lower.includes("tennis")) {
    return "Individually articulated diamond links calibrated for a fluid drape and uninterrupted sparkle.";
  }
  return `Finely handcrafted ${categoryLabel.toLowerCase()} piece featuring ethically sourced diamonds and hallmarked European metalwork.`;
}

const SUBCATEGORY_TO_CATEGORY: Record<string, { slug: string; label: string }> = {
  rings: { slug: "rings", label: "Rings" },
  earrings: { slug: "earrings", label: "Earrings" },
  necklaces: { slug: "necklaces", label: "Necklaces" },
  bracelets: { slug: "bracelets", label: "Bracelets" },
  mens: { slug: "mens-collection", label: "Men's Collection" },
  gemstone: { slug: "earrings", label: "Earrings" },
};

function resolveCategoryForProduct(
  categorySlug: string,
  categoryTitle: string,
  subcategory: string
): { slug: string; label: string } {
  if (categorySlug === "jewellery") {
    return SUBCATEGORY_TO_CATEGORY[subcategory] ?? { slug: "jewellery", label: "Jewellery" };
  }
  return { slug: categorySlug, label: categoryTitle };
}

function buildDetailFromCategoryProduct(
  product: CategoryProduct,
  categorySlug: string,
  categoryTitle: string,
  siblings: CategoryProduct[]
): ProductDetail {
  const resolved = resolveCategoryForProduct(categorySlug, categoryTitle, product.subcategory);
  const lifestyle = LIFESTYLE_BY_CATEGORY[resolved.slug] ?? "/images/collection-rings.webp";
  const [alt1, alt2] = ALT_GALLERY_BY_CATEGORY[resolved.slug] ?? ["/images/ring-1.webp", "/images/ring-2.webp"];
  const { heading, options, defaultSize } = sizeConfigForCategory(resolved.slug);
  const categoryProducts = CATEGORIES[resolved.slug]?.products ?? siblings;
  const relatedPool = categoryProducts.filter((s) => s.id !== product.id && s.image !== product.image);
  const related = (relatedPool.length >= 3 ? relatedPool : categoryProducts.filter((s) => s.id !== product.id))
    .slice(0, 3)
    .map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image }));

  return {
    id: product.id,
    name: product.name,
    categorySlug: resolved.slug,
    categoryLabel: resolved.label,
    subcategoryLabel: product.subcategory.replace(/-/g, " "),
    description: descriptionFor(product.name, resolved.label),
    specs: ["D-G Colour", "VVS-Clarity", "Excellent Cut", "IGI/GIA Certified"],
    basePrice: product.price,
    images: [
      product.image,
      lifestyle,
      alt1 === product.image ? product.image : alt1,
      alt2 === product.image ? product.image : alt2,
    ],
    caratOptions: resolved.slug === "bracelets" ? BRACELET_CARAT_OPTIONS : CARAT_OPTIONS,
    defaultCarat: "1.00 CT",
    defaultMetalId: product.metals.includes("Rose Gold") ? "14k-rose-gold" : "18k-yellow-gold",
    defaultOrigin: product.gemstone === "Natural Diamond" ? "Natural" : "Lab - Grown",
    sizeHeading: heading,
    sizeOptions: options,
    defaultSize,
    related,
  };
}

function buildDetailFromHomeProduct(product: Product, categorySlug: string): ProductDetail {
  const cat = CATEGORIES[categorySlug] ?? CATEGORIES.rings;
  const { heading, options, defaultSize } = sizeConfigForCategory(categorySlug);
  const lifestyle = LIFESTYLE_BY_CATEGORY[categorySlug] ?? "/images/collection-rings.webp";
  const [alt1, alt2] = ALT_GALLERY_BY_CATEGORY[categorySlug] ?? ["/images/ring-1.webp", "/images/ring-2.webp"];

  return {
    id: product.id,
    name: product.name,
    categorySlug: cat.slug,
    categoryLabel: cat.title,
    subcategoryLabel: cat.title,
    description: descriptionFor(product.name, cat.title),
    specs: ["D-G Colour", "VVS-Clarity", "Excellent Cut", "IGI/GIA Certified"],
    basePrice: product.price,
    images: [product.image, lifestyle, alt1, alt2],
    caratOptions: cat.slug === "bracelets" ? BRACELET_CARAT_OPTIONS : CARAT_OPTIONS,
    defaultCarat: "1.00 CT",
    defaultMetalId: "18k-yellow-gold",
    defaultOrigin: "Lab - Grown",
    sizeHeading: heading,
    sizeOptions: options,
    defaultSize,
    related: cat.products.slice(0, 3).map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      image: p.image,
    })),
  };
}

export function getProductById(id: string): ProductDetail | null {
  if (id === FEATURED_PRODUCT.id) {
    return FEATURED_PRODUCT;
  }

  for (const [slug, cat] of Object.entries(CATEGORIES)) {
    const found = cat.products.find((p) => p.id === id);
    if (found) {
      return buildDetailFromCategoryProduct(found, slug, cat.title, cat.products);
    }
  }

  const homeRing = rings.find((p) => p.id === id);
  if (homeRing) return buildDetailFromHomeProduct(homeRing, "rings");

  const homeEarring = earrings.find((p) => p.id === id);
  if (homeEarring) return buildDetailFromHomeProduct(homeEarring, "earrings");

  const homeArrival = newArrivals.find((p) => p.id === id);
  if (homeArrival) return buildDetailFromHomeProduct(homeArrival, "rings");

  return null;
}

export function getAllProductIds(): string[] {
  const ids = new Set<string>([FEATURED_PRODUCT.id]);
  for (const cat of Object.values(CATEGORIES)) {
    for (const p of cat.products) ids.add(p.id);
  }
  for (const p of [...rings, ...earrings, ...newArrivals]) {
    ids.add(p.id);
  }
  return Array.from(ids);
}

type LiveProductLike = {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  categorySlug: string;
  categoryName: string;
  images: string[];
  image: string;
  prices: Record<string, number>;
  variantGBP: number;
  price: number;
  diamonds: string[];
  specs?: Record<string, string>;
};

function familySlug(categorySlug: string, categoryName: string): { slug: string; label: string } {
  const s = `${categorySlug} ${categoryName}`.toLowerCase();
  if (s.includes("earring") || s.includes("stud")) return { slug: "earrings", label: "Earrings" };
  if (s.includes("necklace") || s.includes("pendant")) return { slug: "necklaces", label: "Necklaces" };
  if (s.includes("bracelet")) return { slug: "bracelets", label: "Bracelets" };
  if (s.includes("ring") || s.includes("band")) return { slug: "rings", label: "Rings" };
  return { slug: categorySlug || "jewellery", label: categoryName || "Jewellery" };
}

export function buildLiveProductDetail(
  product: LiveProductLike,
  allProducts: LiveProductLike[],
): ProductDetail {
  const family = familySlug(product.categorySlug, product.categoryName);
  const { heading, options, defaultSize } = sizeConfigForCategory(family.slug);
  const uploadedImages = product.images.filter(Boolean);
  const images = uploadedImages.length ? uploadedImages : [product.image].filter(Boolean);

  const gbp = product.variantGBP || product.prices.GBP || product.price || 0;
  // SingleProductView converts from USD using GBP rate (0.79)
  const basePriceUsd = gbp > 0 ? gbp / 0.79 : 0;

  const otherLive = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4)
    .map((p) => {
      const pGbp = p.variantGBP || p.prices.GBP || p.price || 0;
      return {
        id: p.id,
        name: p.name,
        price: pGbp > 0 ? pGbp / 0.79 : 0,
        image: p.image,
      };
    });

  const fallbackRelated = (CATEGORIES[family.slug]?.products ?? CATEGORIES.rings.products)
    .slice(0, Math.max(0, 4 - otherLive.length))
    .map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image }));

  const hasLab = product.diamonds.some((d) => /lab/i.test(d));
  const styleLabel =
    product.specs?.ring_style ||
    product.specs?.earring_style ||
    product.specs?.necklace_style ||
    product.specs?.bracelet_style ||
    product.categoryName;

  return {
    id: product.id,
    name: product.name,
    categorySlug: family.slug,
    categoryLabel: family.label,
    subcategoryLabel: styleLabel,
    description: product.description || descriptionFor(product.name, family.label),
    shortDescription: product.shortDescription?.trim() || undefined,
    specs: ["D-G Colour", "VVS-Clarity", "Excellent Cut", "IGI/GIA Certified"],
    basePrice: basePriceUsd,
    images,
    caratOptions: family.slug === "bracelets" ? BRACELET_CARAT_OPTIONS : CARAT_OPTIONS,
    defaultCarat: family.slug === "bracelets" ? "2.00 CT" : "1.00 CT",
    defaultMetalId: "14k-rose-gold",
    defaultOrigin: hasLab ? "Lab - Grown" : "Natural",
    sizeHeading: heading,
    sizeOptions: options,
    defaultSize,
    related: [...otherLive, ...fallbackRelated],
  };
}
