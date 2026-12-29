import type { Currency } from "./catalog";

export type Category = { id: string; name: string; slug: string; description: string | null; sort_order: number };
export type ProductMedia = {
  id: string; product_id: string; url: string; storage_path: string | null;
  alt_text: string | null; sort_order: number; is_primary: boolean;
  metal_color: string | null; media_type: string;
};
export type ProductVariant = {
  id?: string; product_id?: string; sku: string; diamond_type: string; carat: string;
  metal: string; gold_color: string; ring_size: string; shape: string;
  setting_type: string; price: number; stock: number; is_enabled: boolean;
};
export type ProductPrice = { id?: string; product_id?: string; currency: Currency; price: number; compare_price: number | null; sale_price: number | null };
export type PricingConfig = {
  id?: string; product_id?: string; jewellery_type: string;
  diamond_pricing_mode: "centre_diamond" | "multi_stone" | "none";
  uses_centre_diamond: boolean; centre_diamond_shape: string;
  multi_stone_library: string; multi_stone_shape: string; multi_stone_carat_per_stone: number | null;
  multi_stone_count: number | null; uses_melee: boolean; melee_library: string;
  melee_size_mm: number | null; melee_stone_count: number | null;
  weight_override_grams: number | null;
};
export type Product = {
  id: string; name: string; slug: string; sku: string; category: string;
  description: string; short_description: string; long_description: string;
  stock: number; price: number; compare_price: number | null; sale_price: number | null;
  cost_price_gbp: number | null; selling_price_gbp: number | null;
  metal_options: string[]; diamond_type: string[]; carat_range: string;
  certification: string; production_time: string; weight: number | null;
  is_active: boolean; is_draft: boolean; is_featured: boolean; is_bestseller: boolean;
  product_page_status: "draft" | "published" | "archived";
  tags: string[]; key_specifications: Record<string, string>;
  seo_title: string; seo_description: string; primary_keyword: string;
  h1: string; badge: string; created_at: string; updated_at: string;
  product_media: ProductMedia[]; product_variants: ProductVariant[];
  product_prices: ProductPrice[]; product_pricing_config: PricingConfig[];
};
export type ProductInput = Omit<Product, "id" | "created_at" | "updated_at" | "product_media" | "product_variants" | "product_prices" | "product_pricing_config">;
export const blankProduct = (): ProductInput => ({
  name: "", slug: "", sku: "", category: "Rings", description: "", short_description: "",
  long_description: "", stock: 0, price: 0, compare_price: null, sale_price: null,
  cost_price_gbp: null, selling_price_gbp: null,
  metal_options: ["18K Yellow Gold", "18K White Gold", "Platinum 950"],
  diamond_type: ["Natural Diamond", "Lab-Grown Diamond"], carat_range: "0.30ct–2.00ct",
  certification: "IGI / GIA", production_time: "3–5 weeks", weight: null,
  is_active: false, is_draft: true, is_featured: false, is_bestseller: false,
  product_page_status: "draft", tags: [], key_specifications: {},
  seo_title: "", seo_description: "", primary_keyword: "", h1: "", badge: "",
});
export const blankVariant = (): ProductVariant => ({
  sku: "", diamond_type: "Natural Diamond", carat: "1.00", metal: "18K Yellow Gold",
  gold_color: "yellow", ring_size: "", shape: "Round", setting_type: "Prong",
  price: 0, stock: 0, is_enabled: true,
});
export const blankPricingConfig = (jewelleryType = "Rings"): PricingConfig => ({
  jewellery_type: jewelleryType, diamond_pricing_mode: "centre_diamond",
  uses_centre_diamond: true, centre_diamond_shape: "Round", multi_stone_library: "natural",
  multi_stone_shape: "Round", multi_stone_carat_per_stone: null, multi_stone_count: null,
  uses_melee: false, melee_library: "natural", melee_size_mm: null,
  melee_stone_count: null, weight_override_grams: null,
});
