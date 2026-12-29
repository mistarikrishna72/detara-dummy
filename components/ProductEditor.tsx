"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft, Check, ChevronDown, CircleAlert, Diamond, ImagePlus, LoaderCircle,
  Plus, Save, Star, Trash2, UploadCloud, X,
} from "lucide-react";
import { categoryFamily, CURRENCIES, DEFAULT_CATEGORIES, DIAMOND_TYPES, METALS, SHAPES, SIZES, slugify, specificationFields } from "@/lib/catalog";
import { blankPricingConfig, blankProduct, blankVariant } from "@/lib/types";
import type { Product, ProductInput, ProductMedia, ProductPrice, ProductVariant, PricingConfig } from "@/lib/types";

type Tab = "general" | "jewellery" | "pricing" | "media" | "seo";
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
    // Product columns are nullable in the source backup; preserve sensible form defaults.
    const value = p[key];
    if (value !== undefined && value !== null) (result as unknown as Record<string, unknown>)[key] = value;
  }
  return result;
}

export default function ProductEditor({ product, categories, saving, onCancel, onSave, onRemoveMedia, onPatchMedia, onMakePrimary, onError }: Props) {
  const [tab, setTab] = useState<Tab>("general");
  const [fields, setFields] = useState<ProductInput>(() => buildFields(product));
  const [prices, setPrices] = useState<ProductPrice[]>(() => CURRENCIES.map(currency => {
    const saved = product?.product_prices?.find(price => price.currency === currency);
    return saved ?? { currency, price: currency === "GBP" ? Number(product?.selling_price_gbp ?? product?.price ?? 0) : 0, compare_price: null, sale_price: null };
  }));
  const [variants, setVariants] = useState<ProductVariant[]>(product?.product_variants ?? []);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(product?.product_pricing_config?.[0] ?? blankPricingConfig(product?.category || "Rings"));
  const [files, setFiles] = useState<File[]>([]);
  const [localError, setLocalError] = useState("");
  const media = useMemo(() => [...(product?.product_media ?? [])].sort((a,b) => a.sort_order - b.sort_order), [product]);
  const initialVariantIds = useMemo(() => (product?.product_variants ?? []).map(v => v.id).filter((id): id is string => !!id), [product]);
  const specs = specificationFields(fields.category);

  function update<K extends keyof ProductInput>(key: K, value: ProductInput[K]) { setFields(prev => ({ ...prev, [key]: value })); }
  function setPrice(currency: string, key: keyof Pick<ProductPrice, "price" | "compare_price" | "sale_price">, value: number | null) {
    setPrices(prev => prev.map(p => p.currency === currency ? { ...p, [key]: value } : p));
    if (currency === "GBP") {
      if (key === "price") setFields(prev => ({ ...prev, price: value ?? 0, selling_price_gbp: value ?? 0 }));
      if (key === "compare_price") setFields(prev => ({ ...prev, compare_price: value, }));
      if (key === "sale_price") setFields(prev => ({ ...prev, sale_price: value, }));
    }
  }
  function modifyVariant(index: number, key: keyof ProductVariant, value: string | number | boolean) {
    setVariants(prev => prev.map((v, i) => i === index ? { ...v, [key]: value } : v));
  }
  function toggleChoice(key: "metal_options" | "diamond_type", value: string) {
    const current = fields[key]; update(key, current.includes(value) ? current.filter(x => x !== value) : [...current, value]);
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
  async function submit(publish = false) {
    setLocalError("");
    if (!fields.name.trim()) { setTab("general"); setLocalError("Product name is required."); return; }
    if (!fields.slug.trim()) { setTab("general"); setLocalError("Please add a product slug."); return; }
    if (publish && !(media.length + files.length)) { setTab("media"); setLocalError("Upload at least one product image before publishing."); return; }
    if (prices.some(p => Number(p.price) < 0 || (p.sale_price !== null && Number(p.sale_price) < 0))) { setTab("pricing"); setLocalError("Prices cannot be negative."); return; }
    if (variants.some(v => !v.sku.trim())) { setTab("jewellery"); setLocalError("Every variant needs a SKU. Remove unused variants or enter a unique SKU."); return; }
    const ready: ProductInput = { ...fields,
      slug: slugify(fields.slug),
      name: fields.name.trim(), sku: fields.sku.trim(),
      is_draft: !publish, is_active: publish,
      product_page_status: publish ? "published" : "draft",
      selling_price_gbp: Number(prices.find(p => p.currency === "GBP")?.price ?? 0),
      price: Number(prices.find(p => p.currency === "GBP")?.price ?? 0),
      cost_price_gbp: fields.cost_price_gbp === null ? null : Number(fields.cost_price_gbp),
      weight: fields.weight === null ? null : Number(fields.weight),
    };
    await onSave({ id: product?.id, fields: ready, prices, variants, originalVariantIds: initialVariantIds,
      pricingConfig: { ...pricingConfig, jewellery_type: fields.category }, media }, files);
  }
  async function handleMediaAction(action: () => Promise<void>) {
    try { await action(); } catch(e) { onError(e instanceof Error ? e.message : String(e)); }
  }
  return <>
    <div className="editor-heading"><button className="back-link" onClick={onCancel}><ArrowLeft size={18}/> Back to products</button>
      <div className="editor-title-row"><div><span className="eyebrow">{product ? `EDITING · ${product.sku || product.id.slice(0,8)}` : "NEW CATALOGUE ENTRY"}</span><h1>{product ? "Edit product" : "Add a new product"}</h1><p>Every detail of a beautifully made piece, organised in one place.</p></div><span className={`status-pill ${product?.product_page_status ?? "draft"}`}>{product?.product_page_status ?? "Draft"}</span></div></div>
    <div className="editor-layout"><div className="editor-main">
      <div className="tabs" role="tablist" aria-label="Product editor sections">{([
        ["general", "General"], ["jewellery", "Jewellery details"], ["pricing", "Pricing & variants"],
        ["media", "Media"], ["seo", "SEO & visibility"],
      ] as [Tab,string][]).map(([k,v]) => <button key={k} role="tab" aria-selected={tab===k} className={tab===k ? "tab active" : "tab"} onClick={() => setTab(k)}>{v}{k==="media" && <small>{media.length + files.length}</small>}</button>)}</div>
      {localError && <div className="form-error"><CircleAlert size={17}/>{localError}</div>}
      {tab === "general" && <>
        <section className="form-card"><div className="section-heading"><h2>Product information</h2><p>The essentials customers see first.</p></div><div className="form-grid">
          <Field label="Product name *" wide><input value={fields.name} onChange={e => { const next = e.target.value; setFields(prev => ({...prev, name:next, slug: product || prev.slug && prev.slug !== slugify(prev.name) ? prev.slug : slugify(next)})); }} placeholder="e.g. Aurelia Solitaire Diamond Ring"/></Field>
          <Field label="Product URL slug *" wide hint="Short, SEO-friendly, unique across products"><input value={fields.slug} onChange={e => update("slug", e.target.value)} onBlur={() => update("slug", slugify(fields.slug))} placeholder="aurelia-solitaire-diamond-ring"/></Field>
          <Field label="SKU"><input value={fields.sku} onChange={e => update("sku",e.target.value)} placeholder="DTR-RNG-001"/></Field>
          <Field label="Category"><Select value={fields.category} options={categories.length ? categories : DEFAULT_CATEGORIES} onChange={v => {update("category",v);setPricingConfig(prev => ({...prev,jewellery_type:v}));}}/></Field>
          <Field label="Short description" wide><textarea rows={3} value={fields.short_description} onChange={e => update("short_description",e.target.value)} placeholder="A one-line introduction to the piece."/></Field>
          <Field label="Full description" wide><textarea rows={6} value={fields.description} onChange={e => update("description",e.target.value)} placeholder="A refined, detailed description of the jewellery…"/></Field>
        </div></section>
        <section className="form-card"><div className="section-heading"><h2>Inventory & classification</h2><p>Stock availability and collection labels.</p></div><div className="form-grid">
          <Field label="Available stock"><input type="number" min="0" value={fields.stock} onChange={e => update("stock",Math.max(0,Number(e.target.value)))}/></Field>
          <Field label="Production lead time"><input value={fields.production_time} onChange={e => update("production_time",e.target.value)} placeholder="3–5 weeks"/></Field>
          <Field label="Badge"><input value={fields.badge} onChange={e => update("badge",e.target.value)} placeholder="New / Limited Edition"/></Field>
          <Field label="Tags (comma separated)"><input value={fields.tags.join(", ")} onChange={e => update("tags",e.target.value.split(",").map(x => x.trim()).filter(Boolean))} placeholder="solitaire, bridal, diamond"/></Field>
        </div><div className="toggle-list"><Toggle checked={fields.is_featured} label="Featured product" caption="Highlight this piece in editorial selections" onChange={v => update("is_featured",v)}/><Toggle checked={fields.is_bestseller} label="Bestseller" caption="Mark as a popular collection favourite" onChange={v => update("is_bestseller",v)}/></div></section>
      </>}
      {tab === "jewellery" && <>
        <section className="form-card"><div className="section-heading"><h2>Materials & stones</h2><p>Product-specific jewellery configuration based on DETARA's original database fields.</p></div>
          <Field label="Available precious metals" wide><div className="choice-grid">{METALS.map(x => <label className="check-choice" key={x}><input type="checkbox" checked={fields.metal_options.includes(x)} onChange={() => toggleChoice("metal_options",x)}/><span>{x}</span></label>)}</div></Field>
          <Field label="Stone options" wide><div className="choice-grid">{DIAMOND_TYPES.map(x => <label className="check-choice" key={x}><input type="checkbox" checked={fields.diamond_type.includes(x)} onChange={() => toggleChoice("diamond_type",x)}/><span>{x}</span></label>)}</div></Field>
          <div className="form-grid spacer-top"><Field label="Carat range"><input value={fields.carat_range} onChange={e => update("carat_range",e.target.value)} placeholder="0.30ct–2.00ct"/></Field><Field label="Certification"><input value={fields.certification} onChange={e => update("certification",e.target.value)} placeholder="IGI / GIA"/></Field><Field label="Estimated gold / platinum weight (g)"><input type="number" min="0" step="0.001" value={fields.weight ?? ""} onChange={e => update("weight",e.target.value ? Number(e.target.value) : null)}/></Field></div>
        </section>
        <section className="form-card"><div className="section-heading"><span className="eyebrow">{categoryFamily(fields.category).toUpperCase()} SPECIFICATIONS</span><h2>Technical details</h2><p>The fields below adapt automatically to product category.</p></div><div className="form-grid">{specs.map(item => <Field key={item.key} label={item.label} hint={item.hint}>{item.options ? <Select value={fields.key_specifications[item.key] ?? ""} options={item.options} emptyOption="Select an option" onChange={v => update("key_specifications",{...fields.key_specifications,[item.key]:v})}/> : <input value={fields.key_specifications[item.key] ?? ""} onChange={e => update("key_specifications",{...fields.key_specifications,[item.key]:e.target.value})} placeholder={item.hint || "Add value"}/>}</Field>)}</div></section>
        <section className="form-card"><div className="section-heading"><h2>Diamond pricing structure</h2><p>Optional specification from the source product pricing configuration.</p></div><div className="form-grid">
          <Field label="Pricing mode"><Select value={pricingConfig.diamond_pricing_mode} options={["centre_diamond","multi_stone","none"]} onChange={v => setPricingConfig(p => ({...p,diamond_pricing_mode:v as PricingConfig["diamond_pricing_mode"],uses_centre_diamond:v==="centre_diamond"}))}/></Field>
          <Field label="Centre diamond shape"><Select value={pricingConfig.centre_diamond_shape || ""} options={SHAPES} emptyOption="Choose shape" onChange={v => setPricingConfig(p => ({...p,centre_diamond_shape:v}))}/></Field>
          {pricingConfig.diamond_pricing_mode === "multi_stone" && <><Field label="Multi-stone diamond type"><Select value={pricingConfig.multi_stone_library} options={["natural","lgd"]} onChange={v => setPricingConfig(p => ({...p,multi_stone_library:v}))}/></Field><Field label="Number of stones"><input type="number" min="0" value={pricingConfig.multi_stone_count ?? ""} onChange={e => setPricingConfig(p => ({...p,multi_stone_count:e.target.value ? Number(e.target.value) : null}))}/></Field><Field label="Carat per stone (ct)"><input type="number" min="0" step="0.001" value={pricingConfig.multi_stone_carat_per_stone ?? ""} onChange={e => setPricingConfig(p => ({...p,multi_stone_carat_per_stone:e.target.value ? Number(e.target.value) : null}))}/></Field></>}
          <Field label="Override metal weight (g)"><input type="number" min="0" step="0.001" value={pricingConfig.weight_override_grams ?? ""} onChange={e => setPricingConfig(p => ({...p,weight_override_grams:e.target.value ? Number(e.target.value) : null}))}/></Field>
        </div><div className="toggle-list"><Toggle checked={pricingConfig.uses_melee} label="Includes melee stones" caption="Small accent stones used around a larger diamond" onChange={v => setPricingConfig(p => ({...p,uses_melee:v}))}/></div>{pricingConfig.uses_melee && <div className="form-grid spacer-top"><Field label="Melee stone library"><Select value={pricingConfig.melee_library} options={["natural","lgd"]} onChange={v => setPricingConfig(p => ({...p,melee_library:v}))}/></Field><Field label="Melee stone count"><input type="number" min="0" value={pricingConfig.melee_stone_count ?? ""} onChange={e => setPricingConfig(p => ({...p,melee_stone_count:e.target.value ? Number(e.target.value) : null}))}/></Field><Field label="Melee size (mm)"><input type="number" min="0" step="0.01" value={pricingConfig.melee_size_mm ?? ""} onChange={e => setPricingConfig(p => ({...p,melee_size_mm:e.target.value ? Number(e.target.value) : null}))}/></Field></div>}</section>
      </>}
      {tab === "pricing" && <>
        <section className="form-card"><div className="section-heading"><h2>Retail prices by currency</h2><p>Enter controlled, manual selling prices for each market. GBP is your base currency — no live FX conversions or automatic exchange rates.</p></div>
          <div className="price-grid">{prices.map(p => <div className="currency-card" key={p.currency}><div className="currency-heading"><strong>{p.currency}</strong><span>{({GBP:"British pound",EUR:"Euro",USD:"US dollar",NOK:"Norwegian krone"} as Record<string,string>)[p.currency]}</span></div>
            <Field label="Retail price"><input type="number" step="0.01" min="0" value={p.price} onChange={e => setPrice(p.currency,"price",Number(e.target.value))}/></Field>
            <div className="currency-subfields"><Field label="Compare at"><input type="number" step="0.01" min="0" value={p.compare_price ?? ""} onChange={e => setPrice(p.currency,"compare_price",e.target.value ? Number(e.target.value) : null)}/></Field><Field label="Sale price"><input type="number" step="0.01" min="0" value={p.sale_price ?? ""} onChange={e => setPrice(p.currency,"sale_price",e.target.value ? Number(e.target.value) : null)}/></Field></div>
          </div>)}</div><div className="form-grid spacer-top"><Field label="Estimated cost (GBP)"><input type="number" step="0.01" min="0" value={fields.cost_price_gbp ?? ""} onChange={e => update("cost_price_gbp",e.target.value ? Number(e.target.value) : null)}/></Field></div></section>
        <section className="form-card"><div className="section-heading flex-heading"><div><h2>Product variants <span className="heading-count">{variants.length}</span></h2><p>Separate prices and stock for diamond, carat, metal and size combinations.</p></div><button className="btn btn-outline" onClick={() => setVariants(v => [...v,blankVariant()])}><Plus size={16}/> Add variant</button></div>
          {variants.length ? <div className="variant-list">{variants.map((v,i) => <div className="variant-card" key={v.id ?? `new-${i}`}><div className="variant-top"><strong>Variant {i + 1}</strong><button className="icon-btn danger-hover" aria-label={`Remove variant ${i+1}`} onClick={() => setVariants(prev => prev.filter((_,j) => j!==i))}><Trash2 size={17}/></button></div><div className="form-grid triple">
            <Field label="Variant SKU *"><input value={v.sku} onChange={e => modifyVariant(i,"sku",e.target.value)} placeholder="DTR-RNG-001-YG"/></Field>
            <Field label="Metal"><Select value={v.metal} options={METALS} onChange={x => modifyVariant(i,"metal",x)}/></Field>
            <Field label="Diamond type"><Select value={v.diamond_type} options={DIAMOND_TYPES} onChange={x => modifyVariant(i,"diamond_type",x)}/></Field>
            <Field label="Carat (ct)"><input value={v.carat} onChange={e => modifyVariant(i,"carat",e.target.value)}/></Field>
            <Field label="Stone shape"><Select value={v.shape} options={SHAPES} onChange={x => modifyVariant(i,"shape",x)}/></Field>
            <Field label={categoryFamily(fields.category) === "Rings" ? "Ring size" : "Size / length"}>{categoryFamily(fields.category)==="Rings" ? <Select value={v.ring_size} options={SIZES} emptyOption="Size (optional)" onChange={x => modifyVariant(i,"ring_size",x)}/> : <input value={v.ring_size} onChange={e => modifyVariant(i,"ring_size",e.target.value)} placeholder="Optional"/>}</Field>
            <Field label="Price (GBP)"><input type="number" step="0.01" min="0" value={v.price} onChange={e => modifyVariant(i,"price",Number(e.target.value))}/></Field>
            <Field label="Stock"><input type="number" min="0" value={v.stock} onChange={e => modifyVariant(i,"stock",Math.max(0,Number(e.target.value)))}/></Field>
            <Field label="Setting"><input value={v.setting_type} onChange={e => modifyVariant(i,"setting_type",e.target.value)}/></Field>
          </div><Toggle checked={v.is_enabled} label="Variant active" caption="Available for customer selection" onChange={x => modifyVariant(i,"is_enabled",x)}/></div>)}</div> : <div className="subtle-empty"><Diamond size={25}/><p>No variants yet. Add combinations for metal, stone, carat and ring size if needed.</p></div>}
        </section>
      </>}
      {tab === "media" && <>
        <section className="form-card"><div className="section-heading"><h2>Product images</h2><p>Use high-quality product photographs. The first uploaded image becomes the default cover unless you choose another.</p></div>
          <label className="upload-area"><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => {addFiles(e.target.files);e.target.value="";}}/><span className="upload-icon"><UploadCloud size={26}/></span><strong>Click to browse or choose your images</strong><span>JPEG, PNG, WebP or AVIF · Maximum 10 MB per image</span></label>
          {files.length > 0 && <div className="media-section"><h3>Pending upload ({files.length})</h3><div className="pending-grid">{files.map((f,i) => <div className="pending-file" key={`${f.name}-${i}`}><ImagePlus size={20}/><span title={f.name}>{f.name}</span><button aria-label={`Remove ${f.name}`} onClick={() => setFiles(prev => prev.filter((_,j)=>j!==i))}><X size={17}/></button></div>)}</div><p className="help-note">Files upload to Supabase Storage when you save the product.</p></div>}
          {media.length > 0 && <div className="media-section"><h3>Saved images ({media.length})</h3><div className="media-grid">{media.map(m => <div className="media-card" key={m.id}><div className="media-frame"><img src={m.url} alt={m.alt_text || fields.name}/>{m.is_primary && <span className="cover-label"><Star size={12} fill="currentColor"/> Cover</span>}</div><div className="media-meta"><input aria-label="Image alt text" defaultValue={m.alt_text ?? ""} placeholder="Image alt text" onBlur={e => {if (e.target.value !== (m.alt_text ?? "")) void handleMediaAction(() => onPatchMedia(m.id,{alt_text:e.target.value}));}}/><div className="media-actions"><button className="text-link" disabled={m.is_primary} onClick={() => void handleMediaAction(()=>onMakePrimary(m,media))}>{m.is_primary?"Cover image":"Make cover"}</button><button className="text-link delete-text" onClick={() => void handleMediaAction(()=>onRemoveMedia(m))}>Remove</button></div></div></div>)}</div></div>}
          {!media.length && !files.length && <p className="help-note">Images will appear here after you select them.</p>}
        </section>
      </>}
      {tab === "seo" && <>
        <section className="form-card"><div className="section-heading"><h2>Search & product page</h2><p>SEO details are stored with the listing for the storefront to use later.</p></div><div className="form-grid"><Field label="SEO page title" wide hint="Aim for about 50–60 characters"><input value={fields.seo_title} maxLength={130} onChange={e => update("seo_title",e.target.value)} placeholder={`${fields.name || "Product name"} | DETARA`}/></Field><Field label="Meta description" wide hint="Aim for about 150–160 characters"><textarea rows={3} maxLength={320} value={fields.seo_description} onChange={e => update("seo_description",e.target.value)} placeholder="Write a concise search snippet for your jewellery."/></Field><Field label="Page heading (H1)" wide><input value={fields.h1} onChange={e => update("h1",e.target.value)} placeholder={fields.name || "Product heading"}/></Field><Field label="Primary keyword" wide><input value={fields.primary_keyword} onChange={e => update("primary_keyword",e.target.value)} placeholder="18k yellow gold diamond ring"/></Field><Field label="Additional description" wide><textarea rows={5} value={fields.long_description} onChange={e => update("long_description",e.target.value)} placeholder="Long-form editorial product copy"/></Field></div></section>
        <section className="form-card"><div className="section-heading"><h2>Publication</h2><p>Only publish after all product details, prices and images are ready.</p></div><div className="publication-info"><span className="info-icon"><Diamond size={23}/></span><div><h3>Draft first, publish confidently.</h3><p>Drafts are private to approved administrators. Publishing makes a product available through the public Supabase API for later storefront integration.</p></div></div></section>
      </>}
    </div>
    <aside className="editor-aside"><div className="side-card"><span className="eyebrow">PRODUCT PREVIEW</span><div className="preview-photo">{media[0] ? <img src={media.find(m=>m.is_primary)?.url ?? media[0].url} alt="Product cover"/> : <Diamond size={48} strokeWidth={0.8}/>}</div><h3>{fields.name || "Untitled jewellery piece"}</h3><p>{fields.category}</p><div className="preview-price">£{Number(prices.find(p=>p.currency==="GBP")?.price ?? 0).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2})}</div><div className="preview-status"><span className="status-pill draft">{product?.product_page_status ?? "Draft"}</span><small>{files.length} new images queued</small></div></div>
      <div className="side-card editor-tip"><span className="eyebrow">EDITOR'S NOTE</span><p>Provide a clear title, complete metal and diamond specifications, and at least one beautiful image before publication.</p></div>
    </aside></div>
    <div className="editor-footer"><span>{product ? "Changes are only applied when saved." : "Your new product starts as a draft."}</span><div><button className="btn btn-outline" onClick={onCancel} disabled={saving}>Cancel</button><button className="btn btn-secondary" onClick={() => void submit(false)} disabled={saving}>{saving ? <LoaderCircle size={16} className="spin"/> : <Save size={16}/>} Save draft</button><button className="btn btn-primary" onClick={() => void submit(true)} disabled={saving}>{saving ? <LoaderCircle size={16} className="spin"/> : <Check size={16}/>} Publish product</button></div></div>
  </>;
}

function Field({label,hint,wide,children}:{label:string;hint?:string;wide?:boolean;children:React.ReactNode}) {return <label className={`field-label ${wide?"wide":""}`}><span>{label}</span>{children}{hint && <small className="field-hint">{hint}</small>}</label>}
function Select({value,options,onChange,emptyOption}:{value:string;options:readonly string[];onChange:(v:string)=>void;emptyOption?:string}) {return <span className="field-select"><select value={value} onChange={e => onChange(e.target.value)}>{emptyOption && <option value="">{emptyOption}</option>}{options.map(o => <option key={o} value={o}>{o.replaceAll("_"," ")}</option>)}</select><ChevronDown size={16}/></span>}
function Toggle({checked,label,caption,onChange}:{checked:boolean;label:string;caption:string;onChange:(x:boolean)=>void}) {return <label className="toggle-row"><span><strong>{label}</strong><small>{caption}</small></span><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/><span className="toggle-visual"/></label>}
