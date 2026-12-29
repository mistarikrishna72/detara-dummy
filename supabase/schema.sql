-- DETARA DEMO ADMIN · Product catalogue schema
-- Schema derived from field names and category rules in the supplied December 2026
-- PostgreSQL cluster backup. This is NOT a restore of the backup and imports NO data.
-- Run once on an EMPTY Supabase project (review before applying).
-- Safe defaults: private draft catalogue, administrator-only writes, RLS on every public table.

create schema if not exists private;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
grant execute on function private.touch_updated_at() to authenticated;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  parent_id uuid references public.categories(id) on delete set null,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text unique,
  category text not null default 'Rings',
  category_id uuid references public.categories(id) on delete set null,
  description text not null default '',
  short_description text not null default '',
  long_description text not null default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  compare_price numeric(12,2),
  sale_price numeric(12,2),
  selling_price_gbp numeric(12,2),
  stock integer not null default 0 check (stock >= 0),
  metal_options text[] not null default array['18K Yellow Gold','18K White Gold','Platinum 950'],
  diamond_type text[] not null default array['Natural Diamond','Lab-Grown Diamond'],
  carat_range text not null default '0.30ct–2.00ct',
  certification text not null default 'IGI / GIA',
  production_time text not null default '3–5 weeks',
  weight numeric(10,3),
  is_active boolean not null default false,
  is_draft boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  product_page_status text not null default 'draft'
    check (product_page_status in ('draft','published','archived')),
  badge text not null default '',
  tags text[] not null default '{}',
  key_specifications jsonb not null default '{}'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  primary_keyword text not null default '',
  h1 text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint publish_consistency check (
    product_page_status <> 'published' or (is_active and not is_draft)
  )
);
-- Proprietary costs are isolated: shoppers with an authenticated role must NEVER
-- be able to SELECT internal cost through the public products table.
create table if not exists public.product_costs (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost_price_gbp numeric(12,2) check (cost_price_gbp >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_status_idx on public.products (product_page_status);
create index if not exists products_updated_idx on public.products (updated_at desc);

create table if not exists public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  storage_path text unique,
  media_type text not null default 'image' check (media_type in ('image','video')),
  sort_order integer not null default 0,
  alt_text text,
  is_primary boolean not null default false,
  metal_color text check (metal_color in ('white','yellow','rose','platinum')),
  created_at timestamptz not null default now()
);
create index if not exists media_product_idx on public.product_media (product_id,sort_order);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  diamond_type text not null default 'Natural Diamond',
  carat text not null default '1.00',
  metal text not null default '18K Yellow Gold',
  gold_color text not null default 'yellow',
  ring_size text not null default '',
  shape text not null default 'Round',
  setting_type text not null default 'Prong',
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists variants_product_idx on public.product_variants(product_id);

create table if not exists public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  currency text not null check (currency in ('GBP','EUR','USD','NOK')),
  price numeric(12,2) not null default 0 check(price >= 0),
  compare_price numeric(12,2) check(compare_price >= 0),
  sale_price numeric(12,2) check(sale_price >= 0),
  updated_at timestamptz not null default now(),
  unique(product_id,currency)
);
create index if not exists prices_product_idx on public.product_prices(product_id);

create table if not exists public.product_pricing_config (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  jewellery_type text not null,
  diamond_pricing_mode text not null default 'centre_diamond'
    check (diamond_pricing_mode in ('centre_diamond','multi_stone','none')),
  uses_centre_diamond boolean not null default true,
  centre_diamond_shape text,
  multi_stone_library text check (multi_stone_library in ('natural','lgd')),
  multi_stone_shape text,
  multi_stone_carat_per_stone numeric(6,3),
  multi_stone_count integer,
  uses_melee boolean not null default false,
  melee_library text check (melee_library in ('natural','lgd')),
  melee_size_mm numeric(5,2),
  melee_stone_count integer,
  weight_override_grams numeric(8,3),
  updated_at timestamptz not null default now()
);

-- Automatic timestamp updates.
create trigger costs_touch before update on public.product_costs
  for each row execute function private.touch_updated_at();
create trigger categories_touch before update on public.categories
  for each row execute function private.touch_updated_at();
create trigger products_touch before update on public.products
  for each row execute function private.touch_updated_at();
create trigger variants_touch before update on public.product_variants
  for each row execute function private.touch_updated_at();
create trigger prices_touch before update on public.product_prices
  for each row execute function private.touch_updated_at();
create trigger pricing_config_touch before update on public.product_pricing_config
  for each row execute function private.touch_updated_at();

-- Reset inherited privileges on these new tables only, including TRUNCATE.
revoke all on public.admin_users, public.categories, public.products,
  public.product_costs, public.product_pricing_config, public.product_media,
  public.product_variants, public.product_prices from public, anon, authenticated;
-- REST Data API permissions, restricted again by the policies below.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_media,
  public.product_variants, public.product_prices, public.product_pricing_config to anon;
grant select, insert, update, delete on public.categories, public.products,
  public.product_media, public.product_variants, public.product_prices,
  public.product_pricing_config, public.product_costs to authenticated;
grant select on public.admin_users to authenticated;

alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_pricing_config enable row level security;
alter table public.product_costs enable row level security;

create policy "Read own admin membership" on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Read active categories" on public.categories for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy "Admins manage categories" on public.categories for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Read only published products" on public.products for select to anon, authenticated
  using ((product_page_status = 'published' and is_active and not is_draft) or (select private.is_admin()));
create policy "Admins manage products" on public.products for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Read published product media" on public.product_media for select to anon, authenticated
  using (exists (
    select 1 from public.products p where p.id = product_id
      and p.product_page_status = 'published' and p.is_active and not p.is_draft
  ) or (select private.is_admin()));
create policy "Admins manage product media" on public.product_media for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Read published variants" on public.product_variants for select to anon, authenticated
  using (exists (
    select 1 from public.products p where p.id = product_id
      and p.product_page_status = 'published' and p.is_active and not p.is_draft
  ) or (select private.is_admin()));
create policy "Admins manage variants" on public.product_variants for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Read published prices" on public.product_prices for select to anon, authenticated
  using (exists (
    select 1 from public.products p where p.id = product_id
      and p.product_page_status = 'published' and p.is_active and not p.is_draft
  ) or (select private.is_admin()));
create policy "Admins manage prices" on public.product_prices for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Admins manage internal product costs" on public.product_costs
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Jewellery pricing inputs may include proprietary costs. Keep private to admins.
revoke select on public.product_pricing_config from anon;
create policy "Admins read pricing structure" on public.product_pricing_config for select to authenticated
  using ((select private.is_admin()));
create policy "Admins manage pricing structure" on public.product_pricing_config for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Cost price in public.products is sensitive. Revoke direct anonymous table access
-- and expose a safe, security-invoker storefront view instead.
revoke select on public.products from anon;
create view public.storefront_products with (security_invoker = true) as
select id, name, slug, sku, category, description, short_description,
  price, compare_price, sale_price, selling_price_gbp,
  stock, metal_options, diamond_type, carat_range, certification,
  production_time, weight, is_featured, is_bestseller, badge, tags,
  key_specifications, seo_title, seo_description, primary_keyword, h1,
  created_at, updated_at
from public.products
where product_page_status = 'published' and is_active and not is_draft;
-- Views with security_invoker require underlying table SELECT; anonymous users
-- cannot select the base table. Instead expose ONLY safe columns through column grants.
grant select (id,name,slug,sku,category,description,short_description,price,
  compare_price,sale_price,selling_price_gbp,stock,metal_options,diamond_type,
  carat_range,certification,production_time,weight,is_featured,is_bestseller,
  badge,tags,key_specifications,seo_title,seo_description,primary_keyword,h1,
  created_at,updated_at,product_page_status,is_active,is_draft)
  on public.products to anon;
revoke all on public.storefront_products from public, anon, authenticated;
grant select on public.storefront_products to anon, authenticated;

-- Product images: a public bucket for product shots; uploads/changes are admin only.
-- A public bucket means anyone with a URL can view an image, including draft images
-- if the URL is shared. Do not upload confidential photography.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('detara-product-images','detara-product-images',true,10485760,
  array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

create policy "Admins can view product files" on storage.objects for select to authenticated
  using (bucket_id = 'detara-product-images' and (select private.is_admin()));
create policy "Admins upload product files" on storage.objects for insert to authenticated
  with check (bucket_id = 'detara-product-images' and (select private.is_admin()));
create policy "Admins update product files" on storage.objects for update to authenticated
  using (bucket_id = 'detara-product-images' and (select private.is_admin()))
  with check (bucket_id = 'detara-product-images' and (select private.is_admin()));
create policy "Admins delete product files" on storage.objects for delete to authenticated
  using (bucket_id = 'detara-product-images' and (select private.is_admin()));

-- Source-inspired category vocabulary only; never restore old customer/order data.
insert into public.categories (name,slug,description,sort_order) values
 ('Rings','rings','Diamond rings, engagement rings, and bands',1),
 ('Engagement Rings','engagement-rings','Diamond engagement rings',2),
 ('Diamond Bands','diamond-bands','Diamond bands and wedding rings',3),
 ('Wedding Rings','wedding-rings','Wedding rings and bands',4),
 ('Earrings','earrings','Diamond earrings, studs, drops and hoops',5),
 ('Diamond Stud Earrings','diamond-stud-earrings','Diamond stud earrings',6),
 ('Necklaces & Pendants','necklaces-pendants','Diamond necklaces and pendants',7),
 ('Necklaces','necklaces','All necklace styles',8),
 ('Diamond Pendants','diamond-pendants','Diamond pendants and necklaces',9),
 ('Bracelets','bracelets','Tennis bracelets and diamond bracelets',10),
 ('Tennis Bracelets','tennis-bracelets','Diamond tennis bracelets',11),
 ('Men''s Jewellery','mens-jewellery','Rings, bracelets, cufflinks and chains for men',12),
 ('Gemstone Jewellery','gemstone-jewellery','Sapphire, emerald and ruby jewellery',13)
on conflict (slug) do nothing;

-- After creating a user in Supabase Auth, explicitly grant them access:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'YOUR_ADMIN_EMAIL_HERE';
-- Never use raw_user_meta_data or public sign-up to establish admin roles.
