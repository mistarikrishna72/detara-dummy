export const METALS = [
  "14K White Gold", "14K Yellow Gold", "14K Rose Gold",
  "18K White Gold", "18K Yellow Gold", "18K Rose Gold", "Platinum 950",
];
export const DIAMOND_TYPES = ["Natural Diamond", "Lab-Grown Diamond", "Moissanite", "Gemstone"];
export const SHAPES = ["Round", "Oval", "Emerald", "Radiant", "Cushion", "Pear", "Marquise", "Princess", "Heart", "Asscher", "Other"];
export const SIZES = ["F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];
export const CURRENCIES = ["GBP", "EUR", "USD", "NOK"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const DEFAULT_CATEGORIES = [
  "Rings", "Engagement Rings", "Diamond Bands", "Wedding Rings", "Earrings", "Diamond Stud Earrings",
  "Necklaces & Pendants", "Necklaces", "Diamond Pendants", "Bracelets", "Tennis Bracelets",
  "Men's Jewellery", "Gemstone Jewellery",
];
export type SpecificationField = { key: string; label: string; hint?: string; options?: string[] };
const common: SpecificationField[] = [
  { key: "metal", label: "Primary metal", options: METALS },
  { key: "diamond_shape", label: "Diamond shape", options: SHAPES },
  { key: "setting_type", label: "Setting type", options: ["Prong", "Bezel", "Pavé", "Channel", "Halo", "Tension", "Other"] },
  { key: "diamond_clarity", label: "Diamond clarity", options: ["IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2"] },
  { key: "diamond_colour", label: "Diamond colour", options: ["D", "E", "F", "G", "H", "I", "J"] },
  { key: "carat_weight_ct", label: "Total carat weight (ct)", hint: "Use numeric text, e.g. 0.75" },
];
export const FIELDS_BY_TYPE: Record<string, SpecificationField[]> = {
  Rings: [
    { key: "ring_style", label: "Ring style", options: ["Solitaire", "Three-stone", "Halo", "Eternity", "Half eternity", "Cocktail", "Stacking", "Other"] },
    { key: "ring_size_range", label: "Ring sizes", hint: "e.g. UK F–Z" },
    { key: "band_width_mm", label: "Band width (mm)" },
    { key: "centre_stone_carat_ct", label: "Centre stone (ct)" },
  ],
  Earrings: [
    { key: "earring_style", label: "Earring style", options: ["Stud", "Hoop", "Drop", "Huggie", "Climber", "Other"] },
    { key: "earring_back", label: "Backing / fastening", options: ["Butterfly", "Screw back", "Lever back", "Latch", "Hook", "Other"] },
    { key: "drop_length_mm", label: "Drop length (mm)" },
    { key: "pair_carat_weight_ct", label: "Pair total carat (ct)" },
  ],
  Necklaces: [
    { key: "necklace_style", label: "Necklace style", options: ["Pendant", "Solitaire", "Tennis", "Chain", "Station", "Other"] },
    { key: "chain_length_cm", label: "Chain length (cm)" },
    { key: "chain_type", label: "Chain type", options: ["Cable", "Box", "Rope", "Curb", "Wheat", "Other"] },
    { key: "clasp_type", label: "Clasp", options: ["Lobster", "Spring ring", "Toggle", "Other"] },
    { key: "pendant_dimensions_mm", label: "Pendant dimensions (mm)" },
  ],
  Bracelets: [
    { key: "bracelet_style", label: "Bracelet style", options: ["Tennis", "Chain", "Bangle", "Cuff", "Charm", "Other"] },
    { key: "bracelet_length_cm", label: "Bracelet length (cm)" },
    { key: "clasp_type", label: "Clasp", options: ["Box", "Lobster", "Fold-over", "Other"] },
  ],
  Other: [
    { key: "jewellery_style", label: "Jewellery style" },
    { key: "dimensions_mm", label: "Dimensions (mm)" },
  ],
};
export function categoryFamily(name: string) {
  const s = name.toLowerCase();
  if (s.includes("earring") || s.includes("stud")) return "Earrings";
  if (s.includes("ring") || s.includes("band")) return "Rings";
  if (s.includes("necklace") || s.includes("pendant")) return "Necklaces";
  if (s.includes("bracelet")) return "Bracelets";
  return "Other";
}
export function specificationFields(category: string) { return [...common, ...FIELDS_BY_TYPE[categoryFamily(category)]]; }
export function slugify(text: string) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}
export function money(value: number | string | null | undefined, currency = "GBP") {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(Number.isFinite(n) ? n : 0);
}
