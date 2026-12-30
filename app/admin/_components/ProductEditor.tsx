"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Check, ChevronDown, CircleAlert, Diamond, LoaderCircle,
  Plus, Save, Star, Trash2, UploadCloud,
} from "lucide-react";
import { categoryFamily, CURRENCIES, DIAMOND_TYPES, METALS, SHAPES, SIZES, slugify } from "../_lib/catalog";
import { blankPricingConfig, blankProduct, blankVariant } from "../_lib/types";
import type { Product, ProductInput, ProductMedia, ProductPrice, ProductVariant, PricingConfig } from "../_lib/types";

type Tab = "details" | "media" | "variants" | "seo";

const DEFAULT_STONE_OPTIONS = ["Natural Diamond", "Lab-Grown Diamond"];

const MAIN_CATEGORIES = [
  "Rings",
  "Earrings",
  "Necklaces & Pendants",
  "Bracelets",
  "Men's Jewellery",
  "Gemstone Jewellery",
];

const SUBCATEGORIES_BY_CATEGORY: Record<string, { key: string; options: string[] }> = {
  Rings: { key: "ring_style", options: ["Solitaire", "Eternity", "Engagement", "Classic Bands", "Men’s"] },
  Earrings: { key: "earring_style", options: ["Stud", "Hoop", "Drop", "Huggie", "Climber"] },
  Necklaces: { key: "necklace_style", options: ["Pendant", "Solitaire", "Tennis", "Chain", "Station"] },
  Bracelets: { key: "bracelet_style", options: ["Tennis", "Chain", "Bangle", "Cuff", "Charm"] },
  Other: { key: "jewellery_style", options: ["Classic", "Statement", "Everyday", "Bridal"] },
};

export type ProductDraft = {
  id?: string; fields: ProductInput; prices: ProductPrice[];
  variants: ProductVariant[]; originalVariantIds: string[];
  pricingConfig: PricingConfig; media: ProductMedia[];
};

type Props = {
  product: Product | null; categories: string[]; saving: boolean;
  onCancel: () => void; onSave: (draft: ProductDraft, files: File[]) => Promise<void>;
  onRemoveMedia: (media: ProductMedia) => Promise<void>;
  onPatchMedia: (id: string, changes: Partial<ProductMedia>) => Promise<void>;
  onMakePrimary: (media: ProductMedia, all: ProductMedia[]) => Promise<void>;
  onError: (message: string) => void;
};

function buildFields(p: Product | null): ProductInput {
  const base = blankProduct();
  if (!p) {
    if (typeof window !== "undefined") {
      const choice = sessionStorage.getItem("detara-new-category");
      if (choice) { base.category = choice; sessionStorage.removeItem("detara-new-category"); }
    }
    return base;
  }
  const result = { ...base };
  for (const key of Object.keys(base) as (keyof ProductInput)[]) {
    const value = p[key];
    if (value !== undefined && value !== null) (result as unknown as Record<string, unknown>)[key] = value;
  }
  return result;
}

export default function ProductEditor({ product, categories, saving, onCancel, onSave, onRemoveMedia, onPatchMedia, onMakePrimary, onError }: Props) {
  const [tab, setTab] = useState<Tab>("details");
  const [fields, setFields] = useState<ProductInput>(() => buildFields(product));
  const [prices, setPrices] = useState<ProductPrice[]>(() => CURRENCIES.map(currency => {
    const saved = product?.product_prices?.find(price => price.currency === currency);
    return saved ?? { currency, price: currency === "GBP" ? Number(product?.selling_price_gbp ?? product?.price ?? 0) : 0, compare_price: null, sale_price: null };
  }));
  const [variants, setVariants] = useState<ProductVariant[]>(product?.product_variants ?? []);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(product?.product_pricing_config?.[0] ?? blankPricingConfig(product?.category || "Rings"));
  const [files, setFiles] = useState<File[]>([]);
  const [localError, setLocalError] = useState("");

  const filePreviews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );
  useEffect(() => {
    return () => {
      filePreviews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [filePreviews]);

  const media = useMemo(() => [...(product?.product_media ?? [])].sort((a, b) => a.sort_order - b.sort_order), [product]);
  const initialVariantIds = useMemo(() => (product?.product_variants ?? []).map(v => v.id).filter((id): id is string => !!id), [product]);

  const categoryOptions = useMemo(() => {
    if (!categories.length) return MAIN_CATEGORIES;
    const set = new Set(MAIN_CATEGORIES);
    const ordered = MAIN_CATEGORIES.filter(c => categories.includes(c));
    if (fields.category && !set.has(fields.category) && categories.includes(fields.category)) {
      ordered.push(fields.category);
    }
    return ordered.length ? ordered : MAIN_CATEGORIES;
  }, [categories, fields.category]);

  const family = categoryFamily(fields.category);
  const subConfig = SUBCATEGORIES_BY_CATEGORY[family] ?? SUBCATEGORIES_BY_CATEGORY.Other;
  const selectedSubcategory = fields.key_specifications[subConfig.key] ?? "";
  const gbp = prices.find(p => p.currency === "GBP") ?? { currency: "GBP" as const, price: 0, compare_price: null, sale_price: null };

  function update<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setFields(prev => ({ ...prev, [key]: value }));
  }

  function setPrice(currency: string, key: keyof Pick<ProductPrice, "price" | "compare_price" | "sale_price">, value: number | null) {
    setPrices(prev => prev.map(p => p.currency === currency ? { ...p, [key]: value } : p));
    if (currency === "GBP") {
      if (key === "price") setFields(prev => ({ ...prev, price: value ?? 0, selling_price_gbp: value ?? 0 }));
      if (key === "compare_price") setFields(prev => ({ ...prev, compare_price: value }));
      if (key === "sale_price") setFields(prev => ({ ...prev, sale_price: value }));
    }
  }

  function modifyVariant(index: number, key: keyof ProductVariant, value: string | number | boolean) {
    setVariants(prev => prev.map((v, i) => i === index ? { ...v, [key]: value } : v));
  }

  function makePendingCover(index: number) {
    setFiles(prev => {
      if (index <= 0 || index >= prev.length) return prev;
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  }

  function addFiles(chosen: FileList | null) {
    if (!chosen) return;
    const valid: File[] = [];
    for (const f of Array.from(chosen)) {
      if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(f.type)) { onError(`${f.name} must be JPEG, PNG, WebP or AVIF.`); continue; }
      if (f.size > 10 * 1024 * 1024) { onError(`${f.name} exceeds 10 MB.`); continue; }
      valid.push(f);
    }
    setFiles(prev => [...prev, ...valid]);
  }

  async function submit(publish: boolean) {
    if (!publish && product?.product_page_status === "published" && !confirm("Unpublish this product? It will disappear from the website until you publish it again.")) return;
    setLocalError("");
    if (!fields.name.trim()) { setTab("details"); setLocalError("Product name is required."); return; }
    if (!fields.slug.trim()) { setTab("details"); setLocalError("Please add a product URL slug."); return; }
    if (publish && !(media.length + files.length)) { setTab("media"); setLocalError("Upload at least one product image before publishing."); return; }
    if (prices.some(p => Number(p.price) < 0 || (p.sale_price !== null && Number(p.sale_price) < 0))) { setTab("details"); setLocalError("Prices cannot be negative."); return; }
    if (variants.some(v => !v.sku.trim())) { setTab("variants"); setLocalError("Every variant needs a SKU. Remove unused variants or enter a unique SKU."); return; }
    const gbpPrice = Number(prices.find(p => p.currency === "GBP")?.price ?? 0);
    const ready: ProductInput = {
      ...fields,
      slug: slugify(fields.slug),
      name: fields.name.trim(),
      sku: fields.sku.trim(),
      description: fields.short_description || fields.description,
      metal_options: [...METALS],
      diamond_type: [...DEFAULT_STONE_OPTIONS],
      is_draft: !publish,
      is_active: publish,
      product_page_status: publish ? "published" : "draft",
      selling_price_gbp: gbpPrice,
      price: gbpPrice,
      cost_price_gbp: fields.cost_price_gbp === null ? null : Number(fields.cost_price_gbp),
      weight: fields.weight === null ? null : Number(fields.weight),
    };
    await onSave({
      id: product?.id,
      fields: ready,
      prices,
      variants,
      originalVariantIds: initialVariantIds,
      pricingConfig: { ...pricingConfig, jewellery_type: fields.category },
      media,
    }, files);
  }

  async function handleMediaAction(action: () => Promise<void>) {
    try { await action(); } catch (e) { onError(e instanceof Error ? e.message : String(e)); }
  }

  return <>
    <div className="editor-heading">
      <button className="back-link" onClick={onCancel}><ArrowLeft size={18}/> Back to products</button>
      <div className="editor-title-row">
        <div>
          <span className="eyebrow">{product ? `EDITING · ${product.sku || product.id.slice(0, 8)}` : "NEW PRODUCT"}</span>
          <h1>{product ? "Edit product" : "Add a new product"}</h1>
        </div>
        <span className={`status-pill ${product?.product_page_status ?? "draft"}`}>{product?.product_page_status ?? "Draft"}</span>
      </div>
    </div>

    <div className="editor-layout">
      <div className="editor-main">
        <div className="tabs" role="tablist" aria-label="Product editor sections">
          {([
            ["details", "DETAILS"],
            ["media", "MEDIA"],
            ["variants", "VARIANTS"],
            ["seo", "SEO"],
          ] as [Tab, string][]).map(([k, v]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "tab active" : "tab"} onClick={() => setTab(k)}>
              {v}
              {k === "media" && <small>{media.length + files.length}</small>}
              {k === "variants" && variants.length > 0 && <small>{variants.length}</small>}
            </button>
          ))}
        </div>

        {localError && <div className="form-error"><CircleAlert size={17}/>{localError}</div>}

        {tab === "details" && <>
          <section className="form-card">
            <div className="form-grid">
              <Field label="PRODUCT NAME *" wide>
                <input
                  value={fields.name}
                  onChange={e => {
                    const next = e.target.value;
                    setFields(prev => ({
                      ...prev,
                      name: next,
                      slug: product || (prev.slug && prev.slug !== slugify(prev.name)) ? prev.slug : slugify(next),
                    }));
                  }}
                  placeholder="Product name"
                />
              </Field>

              <Field label="CATEGORY">
                <Select
                  value={fields.category}
                  options={categoryOptions}
                  onChange={v => {
                    update("category", v);
                    setPricingConfig(prev => ({ ...prev, jewellery_type: v }));
                  }}
                />
              </Field>

              <Field label="SUBCATEGORY">
                <Select
                  value={selectedSubcategory}
                  options={subConfig.options}
                  emptyOption="— Select Subcategory —"
                  onChange={v => update("key_specifications", { ...fields.key_specifications, [subConfig.key]: v })}
                />
              </Field>

              <Field label="SKU">
                <input value={fields.sku} onChange={e => update("sku", e.target.value)} placeholder="DT-001" />
              </Field>

              <Field label="STOCK">
                <input type="number" min="0" value={fields.stock} onChange={e => update("stock", Math.max(0, Number(e.target.value)))} />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="section-heading">
              <span className="eyebrow">GBP PRICING ENGINE · ADMIN ONLY — NEVER VISIBLE TO CUSTOMERS</span>
            </div>
            <div className="form-grid">
              <Field label="COST PRICE (GBP) — INTERNAL" hint="Production/acquisition cost. Never shown to customers.">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fields.cost_price_gbp ?? ""}
                  onChange={e => update("cost_price_gbp", e.target.value ? Number(e.target.value) : null)}
                  placeholder="£ 0.00"
                />
              </Field>

              <Field label="SELLING PRICE (GBP)" hint="Normal customer selling price in GBP.">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gbp.price || ""}
                  onChange={e => setPrice("GBP", "price", e.target.value ? Number(e.target.value) : 0)}
                  placeholder="£ 0.00"
                />
              </Field>

              <Field label="COMPARE PRICE (GBP) — MSRP" hint="MSRP / reference price shown as compare-at.">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gbp.compare_price ?? ""}
                  onChange={e => setPrice("GBP", "compare_price", e.target.value ? Number(e.target.value) : null)}
                  placeholder="£ 0.00"
                />
              </Field>

              <Field label="SALE PRICE (GBP) — OPTIONAL" hint="Promotional price. Leave blank if no sale.">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gbp.sale_price ?? ""}
                  onChange={e => setPrice("GBP", "sale_price", e.target.value ? Number(e.target.value) : null)}
                  placeholder="Optional promotional price"
                />
              </Field>

              <Field label="URL SLUG *">
                <input
                  value={fields.slug}
                  onChange={e => update("slug", e.target.value)}
                  onBlur={() => update("slug", slugify(fields.slug))}
                  placeholder="product-name"
                />
              </Field>

              <Field label="CARAT RANGE">
                <input value={fields.carat_range} onChange={e => update("carat_range", e.target.value)} placeholder="0.30ct–2.00ct" />
              </Field>

              <Field label="TAGS (COMMA SEPARATED)" wide>
                <input
                  value={fields.tags.join(", ")}
                  onChange={e => update("tags", e.target.value.split(",").map(x => x.trim()).filter(Boolean))}
                  placeholder="diamond, ring, engagement"
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="section-heading">
              <span className="eyebrow">MASTER CATALOG IDENTITY</span>
            </div>
            <div className="form-grid">
              <Field label="BADGE">
                <input value={fields.badge} onChange={e => update("badge", e.target.value)} placeholder="New, Bestseller, etc." />
              </Field>

              <Field label="PAGE STATUS">
                <Select
                  value={fields.product_page_status}
                  options={["draft", "published", "archived"]}
                  onChange={v => {
                    const status = v as ProductInput["product_page_status"];
                    setFields(prev => ({
                      ...prev,
                      product_page_status: status,
                      is_draft: status !== "published",
                      is_active: status === "published",
                    }));
                  }}
                />
              </Field>

              <Field label="SHORT DESCRIPTION" wide>
                <textarea
                  rows={3}
                  value={fields.short_description}
                  onChange={e => update("short_description", e.target.value)}
                  placeholder="Brief product summary (1–2 sentences)"
                />
              </Field>
            </div>

            <p className="help-note spacer-top">
              <strong>Auto-included:</strong> 14K/18K White, Yellow, Rose Gold &amp; Platinum 950 · Natural &amp; Lab-Grown Diamonds
            </p>

            <div className="toggle-list spacer-top">
              <Toggle
                checked={fields.is_active}
                label="Active / Visible on website"
                caption="Show this product on the storefront"
                onChange={v => setFields(prev => ({ ...prev, is_active: v, is_draft: !v, product_page_status: v ? "published" : "draft" }))}
              />
              <Toggle
                checked={fields.is_draft}
                label="Draft Mode (hidden)"
                caption="Keep hidden from customers while editing"
                onChange={v => setFields(prev => ({ ...prev, is_draft: v, is_active: !v, product_page_status: v ? "draft" : "published" }))}
              />
              <Toggle
                checked={fields.is_featured}
                label="Featured Product"
                caption="Highlight in editorial selections"
                onChange={v => update("is_featured", v)}
              />
              <Toggle
                checked={fields.is_bestseller}
                label="Bestseller Badge"
                caption="Mark as a collection favourite"
                onChange={v => update("is_bestseller", v)}
              />
            </div>
          </section>
        </>}

        {tab === "media" && <>
          <section className="form-card">
            <div className="section-heading">
              <h2>Product images</h2>
              <p>Upload high-quality product photos. Only uploaded images appear on the storefront.</p>
            </div>
            <label className="upload-area">
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => { addFiles(e.target.files); e.target.value = ""; }} />
              <span className="upload-icon"><UploadCloud size={26}/></span>
              <strong>Click to browse or choose your images</strong>
              <span>JPEG, PNG, WebP or AVIF · Maximum 10 MB per image</span>
            </label>

            {filePreviews.length > 0 && (
              <div className="media-section">
                <h3>Pending upload ({filePreviews.length})</h3>
                <div className="media-grid">
                  {filePreviews.map(({ file: f, url }, i) => {
                    const isCover = !media.length && i === 0;
                    return (
                      <div className="media-card" key={`${f.name}-${i}`}>
                        <div className="media-frame">
                          <img src={url} alt={f.name} />
                          {isCover && <span className="cover-label"><Star size={12} fill="currentColor"/> Cover</span>}
                        </div>
                        <div className="media-meta">
                          <span className="field-hint" title={f.name} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>
                            {f.name}
                          </span>
                          <div className="media-actions">
                            {!media.length ? (
                              <button className="text-link" disabled={isCover} onClick={() => makePendingCover(i)}>
                                {isCover ? "Cover image" : "Make cover"}
                              </button>
                            ) : (
                              <span className="field-hint">{(f.size / (1024 * 1024)).toFixed(2)} MB</span>
                            )}
                            <button className="text-link delete-text" aria-label={`Remove ${f.name}`} onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}>
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="help-note">Files upload to Supabase Storage when you save the product. Selected cover image is saved first.</p>
              </div>
            )}

            {media.length > 0 && (
              <div className="media-section">
                <h3>Saved images ({media.length})</h3>
                <div className="media-grid">
                  {media.map(m => (
                    <div className="media-card" key={m.id}>
                      <div className="media-frame">
                        <img src={m.url} alt={m.alt_text || fields.name} />
                        {m.is_primary && <span className="cover-label"><Star size={12} fill="currentColor"/> Cover</span>}
                      </div>
                      <div className="media-meta">
                        <input
                          aria-label="Image alt text"
                          defaultValue={m.alt_text ?? ""}
                          placeholder="Image alt text"
                          onBlur={e => { if (e.target.value !== (m.alt_text ?? "")) void handleMediaAction(() => onPatchMedia(m.id, { alt_text: e.target.value })); }}
                        />
                        <div className="media-actions">
                          <button className="text-link" disabled={m.is_primary} onClick={() => void handleMediaAction(() => onMakePrimary(m, media))}>
                            {m.is_primary ? "Cover image" : "Make cover"}
                          </button>
                          <button className="text-link delete-text" onClick={() => void handleMediaAction(() => onRemoveMedia(m))}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!media.length && !files.length && <p className="help-note">Images will appear here after you select them.</p>}
          </section>
        </>}

        {tab === "variants" && <>
          <section className="form-card">
            <div className="section-heading flex-heading">
              <div>
                <h2>Product variants <span className="heading-count">{variants.length}</span></h2>
                <p>Separate prices and stock for diamond, carat, metal and size combinations.</p>
              </div>
              <button className="btn btn-outline" onClick={() => setVariants(v => [...v, blankVariant()])}><Plus size={16}/> Add variant</button>
            </div>
            {variants.length ? (
              <div className="variant-list">
                {variants.map((v, i) => (
                  <div className="variant-card" key={v.id ?? `new-${i}`}>
                    <div className="variant-top">
                      <strong>Variant {i + 1}</strong>
                      <button className="icon-btn danger-hover" aria-label={`Remove variant ${i + 1}`} onClick={() => setVariants(prev => prev.filter((_, j) => j !== i))}><Trash2 size={17}/></button>
                    </div>
                    <div className="form-grid triple">
                      <Field label="Variant SKU *"><input value={v.sku} onChange={e => modifyVariant(i, "sku", e.target.value)} placeholder="DT-001-YG"/></Field>
                      <Field label="Metal"><Select value={v.metal} options={METALS} onChange={x => modifyVariant(i, "metal", x)}/></Field>
                      <Field label="Diamond type"><Select value={v.diamond_type} options={DIAMOND_TYPES} onChange={x => modifyVariant(i, "diamond_type", x)}/></Field>
                      <Field label="Carat (ct)"><input value={v.carat} onChange={e => modifyVariant(i, "carat", e.target.value)}/></Field>
                      <Field label="Stone shape"><Select value={v.shape} options={SHAPES} onChange={x => modifyVariant(i, "shape", x)}/></Field>
                      <Field label={family === "Rings" ? "Ring size" : "Size / length"}>
                        {family === "Rings" ? <Select value={v.ring_size} options={SIZES} emptyOption="Size (optional)" onChange={x => modifyVariant(i, "ring_size", x)}/> : <input value={v.ring_size} onChange={e => modifyVariant(i, "ring_size", e.target.value)} placeholder="Optional"/>}
                      </Field>
                      <Field label="Price (GBP)"><input type="number" step="0.01" min="0" value={v.price} onChange={e => modifyVariant(i, "price", Number(e.target.value))}/></Field>
                      <Field label="Stock"><input type="number" min="0" value={v.stock} onChange={e => modifyVariant(i, "stock", Math.max(0, Number(e.target.value)))}/></Field>
                      <Field label="Setting"><input value={v.setting_type} onChange={e => modifyVariant(i, "setting_type", e.target.value)}/></Field>
                    </div>
                    <Toggle checked={v.is_enabled} label="Variant active" caption="Available for customer selection" onChange={x => modifyVariant(i, "is_enabled", x)}/>
                  </div>
                ))}
              </div>
            ) : (
              <div className="subtle-empty"><Diamond size={25}/><p>No variants yet. Add combinations if you need separate SKU pricing or stock.</p></div>
            )}
          </section>

          <section className="form-card">
            <div className="section-heading">
              <h2>Other currencies (optional)</h2>
              <p>Manual selling prices for EUR, USD and NOK. GBP is configured in Details.</p>
            </div>
            <div className="price-grid">
              {prices.filter(p => p.currency !== "GBP").map(p => (
                <div className="currency-card" key={p.currency}>
                  <div className="currency-heading">
                    <strong>{p.currency}</strong>
                    <span>{({ EUR: "Euro", USD: "US dollar", NOK: "Norwegian krone" } as Record<string, string>)[p.currency]}</span>
                  </div>
                  <Field label="Retail price"><input type="number" step="0.01" min="0" value={p.price || ""} onChange={e => setPrice(p.currency, "price", e.target.value ? Number(e.target.value) : 0)} placeholder="0.00"/></Field>
                  <div className="currency-subfields">
                    <Field label="Compare at"><input type="number" step="0.01" min="0" value={p.compare_price ?? ""} onChange={e => setPrice(p.currency, "compare_price", e.target.value ? Number(e.target.value) : null)}/></Field>
                    <Field label="Sale price"><input type="number" step="0.01" min="0" value={p.sale_price ?? ""} onChange={e => setPrice(p.currency, "sale_price", e.target.value ? Number(e.target.value) : null)}/></Field>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>}

        {tab === "seo" && <>
          <section className="form-card">
            <div className="section-heading">
              <h2>Search &amp; product page</h2>
              <p>SEO details stored with this product listing.</p>
            </div>
            <div className="form-grid">
              <Field label="H1 HEADING" wide>
                <input value={fields.h1} onChange={e => update("h1", e.target.value)} placeholder="Main page heading" />
              </Field>
              <Field label="PRIMARY KEYWORD" wide>
                <input value={fields.primary_keyword} onChange={e => update("primary_keyword", e.target.value)} placeholder="e.g. oval halo diamond engagement ring" />
              </Field>
              <Field label="SEO PAGE TITLE" wide hint="Aim for about 50–60 characters">
                <input value={fields.seo_title} maxLength={130} onChange={e => update("seo_title", e.target.value)} placeholder={`${fields.name || "Product name"} | DETARA`} />
              </Field>
              <Field label="META DESCRIPTION" wide hint="Aim for about 150–160 characters">
                <textarea rows={3} maxLength={320} value={fields.seo_description} onChange={e => update("seo_description", e.target.value)} placeholder="Write a concise search snippet for your jewellery." />
              </Field>
            </div>
          </section>
        </>}
      </div>

      <aside className="editor-aside">
        <div className="side-card">
          <span className="eyebrow">PRODUCT PREVIEW</span>
          <div className="preview-photo">
            {media[0] ? (
              <img src={media.find(m => m.is_primary)?.url ?? media[0].url} alt="Product cover" />
            ) : filePreviews[0] ? (
              <img src={filePreviews[0].url} alt="Pending cover preview" />
            ) : (
              <Diamond size={48} strokeWidth={0.8}/>
            )}
          </div>
          <h3>{fields.name || "Untitled jewellery piece"}</h3>
          <p>{fields.category}{selectedSubcategory ? ` · ${selectedSubcategory}` : ""}</p>
          <div className="preview-price">
            £{Number(gbp.price ?? 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="preview-status">
            <span className={`status-pill ${fields.product_page_status}`}>{fields.product_page_status}</span>
            <small>{files.length} new images queued</small>
          </div>
        </div>
      </aside>
    </div>

    <div className="editor-footer">
      <span>{product ? "Changes are only applied when saved." : "Your new product starts as a draft."}</span>
      <div>
        <button className="btn btn-outline" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="btn btn-secondary" onClick={() => void submit(false)} disabled={saving}>
          {saving ? <LoaderCircle size={16} className="spin"/> : <Save size={16}/>}
          {product?.product_page_status === "published" ? "Unpublish to draft" : "Save draft"}
        </button>
        <button className="btn btn-primary" onClick={() => void submit(true)} disabled={saving}>
          {saving ? <LoaderCircle size={16} className="spin"/> : <Check size={16}/>}
          {product?.product_page_status === "published" ? "Save & keep published" : "+ CREATE PRODUCT"}
        </button>
      </div>
    </div>
  </>;
}

function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={`field-label ${wide ? "wide" : ""}`}><span>{label}</span>{children}{hint && <small className="field-hint">{hint}</small>}</label>;
}
function Select({ value, options, onChange, emptyOption }: { value: string; options: readonly string[]; onChange: (v: string) => void; emptyOption?: string }) {
  return <span className="field-select"><select value={value} onChange={e => onChange(e.target.value)}>{emptyOption && <option value="">{emptyOption}</option>}{options.map(o => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}</select><ChevronDown size={16}/></span>;
}
function Toggle({ checked, label, caption, onChange }: { checked: boolean; label: string; caption: string; onChange: (x: boolean) => void }) {
  return <label className="toggle-row"><span><strong>{label}</strong><small>{caption}</small></span><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}/><span className="toggle-visual"/></label>;
}
