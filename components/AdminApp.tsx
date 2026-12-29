"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Box, CheckCircle2, ChevronDown,
  CircleAlert, Diamond, ExternalLink, FolderOpen, ImagePlus, LayoutDashboard,
  LoaderCircle, LogOut, Package, Plus, Search, Settings2, ShieldCheck,
  ShoppingBag, Trash2, X,
} from "lucide-react";
import { supabase, PRODUCT_BUCKET } from "@/lib/supabase";
import { DEFAULT_CATEGORIES, money } from "@/lib/catalog";
import type { Category, Product, ProductInput, ProductMedia, ProductPrice, ProductVariant, PricingConfig } from "@/lib/types";
import { blankProduct } from "@/lib/types";
import ProductEditor, { type ProductDraft } from "./ProductEditor";

type Section = "overview" | "products" | "categories" | "settings";
function getErrorMessage(error: unknown) { return error instanceof Error ? error.message : String(error); }

function Login({ onReady }: { onReady: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function login(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError(authError.message);
    else onReady();
    setBusy(false);
  }
  return <div className="login-page">
    <div className="login-art">
      <div className="brand brand-light"><Diamond size={24} strokeWidth={1.4} /><span>DETARA</span></div>
      <div className="login-art-bottom"><span className="eyebrow light">PRIVATE WORKSPACE</span>
        <h1>Every detail,<br /><em>beautifully managed.</em></h1>
        <p>A considered home for your fine jewellery collection.</p>
        <div className="art-rule" /><span className="small-muted">DETARA · Fine jewellery administration</span>
      </div>
    </div>
    <div className="login-form-side">
      <div className="login-box">
        <span className="eyebrow">DETARA STUDIO</span>
        <h2>Welcome back</h2>
        <p className="muted">Sign in to manage your catalogue, pricing and product imagery.</p>
        <form onSubmit={login} className="form-stack">
          <label className="field-label">Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@detara.com" /></label>
          <label className="field-label">Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" /></label>
          {error && <p className="inline-error"><CircleAlert size={16} /> {error}</p>}
          <button className="btn btn-primary btn-wide" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <ArrowRight size={16} />} Sign in to studio</button>
        </form>
        <div className="security-note"><ShieldCheck size={16} /><span>Protected by Supabase authentication and row-level access policies. There is no public registration.</span></div>
      </div>
    </div>
  </div>;
}

function Setup() {
  return <div className="setup-screen"><div className="setup-panel">
    <div className="brand"><Diamond size={26}/><span>DETARA</span></div>
    <span className="eyebrow">INITIAL CONFIGURATION</span><h1>Connect your studio</h1>
    <p>To enable product publishing and image uploads, configure the Supabase URL and publishable API key in <code>.env.local</code>, run <code>supabase/schema.sql</code> against your intended project, and add an admin user.</p>
    <div className="setup-code">NEXT_PUBLIC_SUPABASE_URL=...<br/>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...</div>
    <p className="muted">The included README contains step-by-step setup. Never put a service-role or secret API key in a <code>NEXT_PUBLIC_</code> variable.</p>
    <a href="https://supabase.com/dashboard/project/wozutxlqcevtyrjpxxpf" className="btn btn-primary" target="_blank" rel="noreferrer">Open Supabase <ExternalLink size={16}/></a>
  </div></div>;
}

export default function AdminApp() {
  const [session, setSession] = useState<"checking" | "signedout" | "unauthorized" | "authorized">("checking");
  const [identity, setIdentity] = useState("");
  const [section, setSection] = useState<Section>("overview");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const authenticate = useCallback(async () => {
    if (!supabase) return;
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setSession("signedout"); return; }
    const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (error || !data) { setSession("unauthorized"); return; }
    setIdentity(user.email ?? "DETARA Admin"); setSession("authorized");
  }, []);

  const reload = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const [prodResult, catsResult] = await Promise.all([
      supabase.from("products").select("*, product_media(*), product_prices(*), product_variants(*), product_pricing_config(*), product_costs(*)").order("updated_at", { ascending: false }),
      supabase.from("categories").select("id,name,slug,description,sort_order").order("sort_order"),
    ]);
    if (prodResult.error) setNotice({ kind: "error", message: `Couldn't load products: ${prodResult.error.message}` });
    else setProducts((prodResult.data ?? []).map((item: Record<string, unknown>) => ({
      ...item,
      product_pricing_config: [item.product_pricing_config].flat().filter(Boolean),
      cost_price_gbp: ([item.product_costs].flat()[0] as {cost_price_gbp?: number} | null)?.cost_price_gbp ?? null,
    })) as Product[]);
    if (catsResult.error) setNotice({ kind: "error", message: `Couldn't load categories: ${catsResult.error.message}` });
    else setCategories((catsResult.data ?? []) as Category[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    void authenticate();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // Don't run database queries synchronously inside the auth callback.
      setTimeout(() => void authenticate(), 0);
    });
    return () => subscription.unsubscribe();
  }, [authenticate]);
  useEffect(() => { if (session === "authorized") void reload(); }, [session, reload]);
  useEffect(() => { if (!notice) return; const id = setTimeout(() => setNotice(null), 7000); return () => clearTimeout(id); }, [notice]);

  const categoryNames = useMemo(() => [...new Set([...categories.map(x => x.name), ...DEFAULT_CATEGORIES])], [categories]);
  const filtered = useMemo(() => products.filter(p => {
    const matchesText = `${p.name} ${p.sku || ""} ${p.slug || ""}`.toLowerCase().includes(query.toLowerCase());
    const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
    const matchesStatus = statusFilter === "all" || p.product_page_status === statusFilter;
    return matchesText && matchesCat && matchesStatus;
  }), [products, query, categoryFilter, statusFilter]);
  const published = products.filter(x => x.product_page_status === "published").length;
  const drafts = products.filter(x => x.product_page_status === "draft").length;
  const lowStock = products.filter(x => Number(x.stock) <= 2).length;

  async function saveProduct(draft: ProductDraft, pendingFiles: File[]) {
    if (!supabase) return;
    setSaving(true); setNotice(null);
    let productId = draft.id;
    try {
      const { cost_price_gbp: internalCost, ...publicFields } = draft.fields;
      const payload: Record<string, unknown> = { ...publicFields,
        category_id: categories.find(cat => cat.name === draft.fields.category)?.id ?? null,
        sku: draft.fields.sku.trim() || null,
      };
      if (productId) {
        const { error } = await supabase.from("products").update(payload).eq("id", productId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        productId = data.id as string;
      }
      const { error: costError } = await supabase.from("product_costs").upsert({
        product_id: productId, cost_price_gbp: internalCost,
      }, { onConflict: "product_id" });
      if (costError) throw costError;
      // Prices: one row per currency. GBP is also mirrored in the legacy-compatible product columns.
      for (const price of draft.prices) {
        const { error } = await supabase.from("product_prices")
          .upsert({ product_id: productId, currency: price.currency, price: price.price,
            compare_price: price.compare_price, sale_price: price.sale_price }, { onConflict: "product_id,currency" });
        if (error) throw error;
      }
      const obsolete = (draft.originalVariantIds ?? []).filter(id => !draft.variants.some(v => v.id === id));
      if (obsolete.length) {
        const { error } = await supabase.from("product_variants").delete().in("id", obsolete).eq("product_id", productId);
        if (error) throw error;
      }
      for (const variant of draft.variants) {
        const { id, product_id: _ignored, ...details } = variant;
        if (id) {
          const { error } = await supabase.from("product_variants").update(details).eq("id", id).eq("product_id", productId);
          if (error) throw error;
        } else {
          const { error } = await supabase.from("product_variants").insert({ ...details, product_id: productId });
          if (error) throw error;
        }
      }
      const config = draft.pricingConfig;
      const { id: configId, product_id: _ignoredConfig, ...configuration } = config;
      const { error: configError } = await supabase.from("product_pricing_config").upsert({
        ...configuration, product_id: productId, ...(configId ? { id: configId } : {}),
      }, { onConflict: "product_id" });
      if (configError) throw configError;
      for (let i = 0; i < pendingFiles.length; i++) {
        const file = pendingFiles[i];
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error(`${file.name} must be an image under 10 MB.`);
        const extension = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const safeExtension = ["jpg", "jpeg", "png", "webp", "avif"].includes(extension) ? extension : "jpg";
        const path = `${productId}/${crypto.randomUUID()}.${safeExtension}`;
        const { error: uploadError } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, file, { upsert: false, contentType: file.type });
        if (uploadError) throw uploadError;
        const { data: publicData } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path);
        const { error: mediaError } = await supabase.from("product_media").insert({
          product_id: productId, url: publicData.publicUrl, storage_path: path, media_type: "image",
          sort_order: draft.media.length + i, alt_text: draft.fields.name,
          is_primary: draft.media.length + i === 0,
        });
        if (mediaError) throw mediaError;
      }
      await reload(); setEditing(null); setSection("products");
      setNotice({ kind: "success", message: "Product and catalogue details saved successfully." });
    } catch (e) {
      setNotice({ kind: "error", message: `Save was interrupted: ${getErrorMessage(e)}. Some earlier changes may have been saved; review the product before retrying.` });
      await reload();
    } finally { setSaving(false); }
  }

  async function removeProduct(product: Product) {
    if (!supabase || !confirm(`Delete “${product.name}” and its variants? This cannot be undone.`)) return;
    setLoading(true);
    const paths = (product.product_media ?? []).map(m => m.storage_path).filter((p): p is string => !!p);
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) setNotice({ kind: "error", message: error.message });
    else {
      if (paths.length) await supabase.storage.from(PRODUCT_BUCKET).remove(paths);
      setNotice({ kind: "success", message: "Product removed." }); await reload();
    }
    setLoading(false);
  }
  async function removeMedia(media: ProductMedia) {
    if (!supabase || !confirm("Remove this image from the product?")) return;
    const { error } = await supabase.from("product_media").delete().eq("id", media.id);
    if (error) throw error;
    if (media.storage_path) await supabase.storage.from(PRODUCT_BUCKET).remove([media.storage_path]);
    await reload();
    setEditing(prev => prev && prev !== "new" ? {
      ...prev, product_media: prev.product_media.filter(m => m.id !== media.id),
    } : prev);
  }
  async function patchMedia(id: string, changes: Partial<ProductMedia>) {
    if (!supabase) return;
    const { error } = await supabase.from("product_media").update(changes).eq("id", id);
    if (error) throw error;
    await reload();
    setEditing(prev => prev && prev !== "new" ? {
      ...prev, product_media: prev.product_media.map(m => m.id === id ? { ...m, ...changes } : m),
    } : prev);
  }
  async function makePrimary(media: ProductMedia, all: ProductMedia[]) {
    if (!supabase) return;
    for (const item of all) {
      const { error } = await supabase.from("product_media").update({ is_primary: item.id === media.id }).eq("id", item.id);
      if (error) { setNotice({ kind: "error", message: error.message }); return; }
    }
    await reload();
    setEditing(prev => prev && prev !== "new" ? {
      ...prev, product_media: prev.product_media.map(item => ({ ...item, is_primary: item.id === media.id })),
    } : prev);
  }
  async function logout() { await supabase?.auth.signOut(); setSession("signedout"); }

  if (!supabase) return <Setup />;
  if (session === "checking") return <div className="loading-screen"><LoaderCircle className="spin" size={26}/><span>Opening DETARA Studio</span></div>;
  if (session === "signedout") return <Login onReady={() => void authenticate()} />;
  if (session === "unauthorized") return <div className="setup-screen"><div className="setup-panel"><ShieldCheck size={32} /><h1>Access restricted</h1><p>Your account authenticated, but it is not present in <code>public.admin_users</code>. Ask the project owner to grant admin access.</p><button className="btn btn-primary" onClick={logout}>Sign out</button></div></div>;

  return <div className="admin-shell">
    <aside className="sidebar">
      <div className="brand brand-light"><Diamond size={23} strokeWidth={1.4}/><span>DETARA</span></div>
      <div className="sidebar-caption">COMMERCE STUDIO <span>DEMO</span></div>
      <nav className="side-nav" aria-label="Admin navigation">
        <button className={section === "overview" && !editing ? "nav-link active" : "nav-link"} onClick={() => {setEditing(null);setSection("overview");}}><LayoutDashboard size={18}/> Overview</button>
        <button className={section === "products" || editing ? "nav-link active" : "nav-link"} onClick={() => {setEditing(null);setSection("products");}}><ShoppingBag size={18}/> Products <span className="nav-count">{products.length}</span></button>
        <button className={section === "categories" && !editing ? "nav-link active" : "nav-link"} onClick={() => {setEditing(null);setSection("categories");}}><FolderOpen size={18}/> Categories</button>
        <button className={section === "settings" && !editing ? "nav-link active" : "nav-link"} onClick={() => {setEditing(null);setSection("settings");}}><Settings2 size={18}/> Settings</button>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-help"><ShieldCheck size={19}/><div><strong>Secure catalogue</strong><span>Supabase · Auth & Storage</span></div></div><button className="logout-link" onClick={logout}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="main-area">
      <header className="topbar"><div className="crumb"><span>Workspace</span><span className="slash">/</span><strong>{editing ? editing === "new" ? "New Product" : "Edit Product" : { overview: "Overview", products: "Products", categories: "Categories", settings: "Settings" }[section]}</strong></div><div className="topbar-right"><span className="connection-dot"/> <span className="live-label">Supabase connected</span><div className="avatar" title={identity}>{identity.slice(0, 1).toUpperCase()}</div></div></header>
      <main className="content">
        {notice && <div className={`notice ${notice.kind}`} role="alert">{notice.kind === "success" ? <CheckCircle2 size={18}/> : <CircleAlert size={18}/>}<span>{notice.message}</span><button aria-label="Dismiss" onClick={() => setNotice(null)}><X size={16}/></button></div>}
        {editing ? <ProductEditor key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          categories={categoryNames} saving={saving} onCancel={() => {setEditing(null);setSection("products");}}
          onSave={saveProduct} onRemoveMedia={removeMedia} onPatchMedia={patchMedia} onMakePrimary={makePrimary}
          onError={message => setNotice({ kind: "error", message })}/>
        : section === "overview" ? <>
          <div className="page-heading"><div><span className="eyebrow">THE COLLECTION, AT A GLANCE</span><h1>Welcome to the studio</h1><p>Manage the details behind every DETARA piece.</p></div><button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={17}/> Add new product</button></div>
          <div className="stats-grid">
            <Stat icon={<ShoppingBag size={21}/>} label="Total products" value={products.length} sub="Across your catalogue"/>
            <Stat icon={<CheckCircle2 size={21}/>} label="Published" value={published} sub="Visible to customers"/>
            <Stat icon={<Package size={21}/>} label="Draft products" value={drafts} sub="Not yet published"/>
            <Stat icon={<Box size={21}/>} label="Low stock" value={lowStock} sub="2 units or fewer"/>
          </div>
          <div className="two-column"><section className="panel"><div className="panel-heading"><div><h2>Recently updated</h2><p>Your latest product changes</p></div><button className="text-link" onClick={() => setSection("products")}>View all <ArrowRight size={16}/></button></div>
            {products.length ? <div className="mini-products">{products.slice(0, 5).map(p => <button className="mini-product" key={p.id} onClick={() => setEditing(p)}><ProductThumb p={p}/><span className="mini-detail"><strong>{p.name}</strong><small>{p.category} · {p.sku || "No SKU"}</small></span><span className="mini-price">{money(p.selling_price_gbp ?? p.price)}</span><ArrowUpRight size={17}/></button>)}</div> : <EmptyState onClick={() => setEditing("new")}/>}</section>
            <section className="panel intro-panel"><span className="eyebrow">GETTING STARTED</span><Diamond size={40} strokeWidth={1}/><h2>Built for fine jewellery.</h2><p>Record metal choices, diamond information, dimensions, carat weight, regional prices and multiple product images — all in one place.</p><div className="intro-steps"><span>01 <strong>Create a product</strong></span><span>02 <strong>Add variants & imagery</strong></span><span>03 <strong>Publish when ready</strong></span></div><button className="btn btn-outline" onClick={() => setEditing("new")}>Create your first listing <ArrowRight size={16}/></button></section>
          </div>
        </> : section === "products" ? <>
          <div className="page-heading"><div><span className="eyebrow">CATALOGUE MANAGEMENT</span><h1>Products <span className="heading-count">{products.length}</span></h1><p>All your pieces, organised and ready to edit.</p></div><button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={17}/> Add product</button></div>
          <div className="panel product-list-panel"><div className="filters"><label className="search-box"><Search size={17}/><input aria-label="Search products" placeholder="Search by name, SKU, slug…" value={query} onChange={e => setQuery(e.target.value)}/></label>
            <label className="select-wrap"><select aria-label="Filter by category" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="all">All categories</option>{categoryNames.map(cat => <option key={cat}>{cat}</option>)}</select><ChevronDown size={15}/></label>
            <label className="select-wrap"><select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select><ChevronDown size={15}/></label>
          </div>
          {loading && <div className="loading-line"><LoaderCircle className="spin" size={17}/> Refreshing catalogue…</div>}
          {filtered.length ? <div className="table-scroll"><table className="product-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE (GBP)</th><th>STOCK</th><th>STATUS</th><th></th></tr></thead><tbody>
            {filtered.map(p => <tr key={p.id}><td><button className="product-name-button" onClick={() => setEditing(p)}><ProductThumb p={p}/><span><strong>{p.name}</strong><small>{p.slug}</small></span></button></td><td className="mono small-muted">{p.sku || "—"}</td><td>{p.category}</td><td className="table-price">{money(p.selling_price_gbp ?? p.price)}</td><td>{p.stock}</td><td><span className={`status-pill ${p.product_page_status}`}>{p.product_page_status}</span></td><td><div className="row-actions"><button className="icon-btn" title="Edit product" onClick={() => setEditing(p)}><ArrowUpRight size={18}/></button><button className="icon-btn danger-hover" title="Delete product" onClick={() => void removeProduct(p)}><Trash2 size={17}/></button></div></td></tr>)}
          </tbody></table></div> : <EmptyState onClick={() => setEditing("new")} filtered={products.length > 0}/>}
          <div className="table-footer">Showing {filtered.length} of {products.length} products</div></div>
        </> : section === "categories" ? <>
          <div className="page-heading"><div><span className="eyebrow">JEWELLERY CLASSIFICATION</span><h1>Categories</h1><p>Product types and their tailored specification fields.</p></div></div>
          <div className="category-grid">{categoryNames.map((cat, i) => <button key={cat} className="category-card" onClick={() => { setEditing("new"); setSection("products"); sessionStorage.setItem("detara-new-category", cat); }}><div className="category-icon"><Diamond size={24} strokeWidth={1.3}/></div><div><h3>{cat}</h3><p>{products.filter(p => p.category === cat).length} products</p></div><ArrowUpRight size={17}/></button>)}</div>
          <p className="help-note">Category names are sourced from DETARA's jewellery backup structure. To add or rename categories, use the Supabase Categories table or extend this demo.</p>
        </> : <>
          <div className="page-heading"><div><span className="eyebrow">WORKSPACE DETAILS</span><h1>Settings</h1><p>Connection and publishing information.</p></div></div>
          <div className="settings-grid"><section className="panel"><h2>Database connection</h2><div className="setting-line"><span>Provider</span><strong>Supabase PostgreSQL</strong></div><div className="setting-line"><span>Project</span><strong>detara-production</strong></div><div className="setting-line"><span>Image storage</span><strong>{PRODUCT_BUCKET}</strong></div><div className="setting-line"><span>Signed in as</span><strong>{identity}</strong></div></section>
          <section className="panel"><h2>Publishing rules</h2><p className="settings-description">Draft and archived products are visible only to authorised administrators. Published items are readable through the public Supabase API, ready for later storefront integration.</p><a className="btn btn-outline" href="https://supabase.com/dashboard/project/wozutxlqcevtyrjpxxpf" target="_blank" rel="noreferrer">Supabase dashboard <ExternalLink size={16}/></a></section></div>
        </>}
      </main>
    </div>
  </div>;
}

function ProductThumb({ p }: { p: Product }) {
  const media = [...(p.product_media ?? [])].sort((a,b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0];
  return <span className="product-thumb">{media ? <img src={media.url} alt="" loading="lazy"/> : <Diamond size={25} strokeWidth={1.1}/>}</span>;
}
function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: number; sub: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{String(value).padStart(2, "0")}</strong><small>{sub}</small></div>;
}
function EmptyState({ onClick, filtered = false }: { onClick: () => void; filtered?: boolean }) {
  return <div className="empty-state"><span className="empty-icon"><ImagePlus size={26}/></span><h3>{filtered ? "No matching products" : "Your catalogue begins here"}</h3><p>{filtered ? "Try changing the search or filters." : "Start with a product, then add its images, details and prices."}</p>{!filtered && <button className="btn btn-primary" onClick={onClick}><Plus size={16}/> Add product</button>}</div>;
}
