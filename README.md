# DETARA Studio — Demo Product Administration

A separate Next.js admin panel for DETARA's fine-jewellery catalogue. GitHub repository: **`skadgroupcompanies-stack/detara-demo-admin`**. The existing [`detara-frontend`](https://github.com/skadgroupcompanies-stack/detara-frontend) repository and [live storefront](https://detara-frontend.vercel.app/) are **not modified** by this project.

## Included features

- **Private email/password login** using Supabase Auth; admin membership is checked in `public.admin_users`.
- **Catalogue overview** with product counts, publishing status, stock and recent updates.
- **Add/edit/delete products**, SKU, category, descriptions, badges, stock, tags and lead time.
- **Category-specific jewellery fields** for rings, earrings, necklaces, pendants, bracelets and other jewellery.
- **Materials & diamonds:** 14K/18K gold, platinum, natural/lab-grown diamonds, gemstone options, carat, clarity, colour, cut shape, certification, ring sizing, earring backs, chain details, etc.
- **Retail prices in GBP, EUR, USD and NOK**, independently editable. GBP is the base; no automatic FX conversion.
- **Variants** with metal, diamond, carat, size, shape, setting, SKU, stock and price.
- **Product media upload** to Supabase Storage (JPEG/PNG/WebP/AVIF, max 10MB), cover image selection, alt-text editing and deletion.
- **Draft and publish controls**; SEO metadata and page descriptions.
- **Responsive luxury UI** with navy, warm neutrals and subtle champagne-gold accents.
- **Row-level security**: only authorised admins can modify data. Draft and archived product records are private. Proprietary costs are stored separately.

> **Important:** This is a functional demo application scaffold, not an already-deployed/admin-bootstrapped service. You must apply the SQL schema, invite or create an Auth user, grant their admin membership, and add your public Supabase environment variables before login, product writes or uploads will work. No migrated product or customer data is imported.

## Prerequisites

- Node.js 22+ and npm
- A Supabase project, e.g. `detara-production` (`wozutxlqcevtyrjpxxpf`)
- A separate GitHub repository, e.g. `detara-demo-admin`

## 1. Install and configure

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` **locally** and paste only your **publishable** key from [Supabase API keys](https://supabase.com/dashboard/project/wozutxlqcevtyrjpxxpf/settings/api-keys). The project's URL is already in `.env.example`. Do **not** use a secret, service-role or database password in a `NEXT_PUBLIC_` variable. `.env.local` is Git-ignored.

## 2. Create the database and Storage bucket

The SQL in `supabase/schema.sql` is based on the **field structure** of the uploaded DETARA PostgreSQL backup. It is a deliberately smaller, safer schema, **not** a complete restore. It contains only category seed records, not customer records or old product data.

For an empty Supabase project:

1. Review `supabase/schema.sql`.
2. Go to [Supabase SQL Editor](https://supabase.com/dashboard/project/wozutxlqcevtyrjpxxpf/sql/new), paste its contents, and run **once** after approval. It creates the catalogue tables, RLS policies, helper functions, public product-image bucket and categories.
3. Verify that tables appear under the `public` schema and that the `detara-product-images` Storage bucket exists.

If you are following the **local-first Supabase CLI** workflow, initialise Supabase locally and create a properly timestamped migration using your installed CLI's `supabase migration new ...` command. Copy the reviewed contents of `supabase/schema.sql` into the generated migration file, test with local Supabase, and push **only after you approve the hosted change**. Do not run the original 7z SQL dump against your project.

**Schema tables:** `admin_users`, `categories`, `products`, `product_costs`, `product_media`, `product_variants`, `product_prices`, `product_pricing_config`. `public.storefront_products` is an RLS-aware view exposing only safe, published product fields.

## 3. Set up an admin account

This application intentionally has **no public registration**.

1. In [Supabase Auth Users](https://supabase.com/dashboard/project/wozutxlqcevtyrjpxxpf/auth/users), create/invite your admin email and set its authentication password through Supabase's secure interface.
2. Run the following SQL in the SQL Editor, replacing the placeholder with your real admin email **in Supabase, not in chat**:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'YOUR_ADMIN_EMAIL_HERE'
on conflict (user_id) do nothing;
```

3. Start the application and sign in with that account. User metadata, email suffixes and public signups cannot grant admin access.

## 4. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>. `npm run build` and `npm run typecheck` are also provided.

## 5. Deploy separately to Vercel (optional)

Import your **new** GitHub repository as a **new** Vercel project. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment variables, and deploy. Avoid connecting this repo to the existing `detara-frontend` project. The app uses only public environment variables on the client and relies on Supabase Auth + RLS for authorization.

## Storefront integration — intentionally separate

**Publishing an item in this admin app does not automatically modify the current storefront**, which still uses local static product data (`data/products.ts`). To make newly published products appear there, update the storefront in a separate reviewed pull request to query Supabase's `storefront_products` view and its matching `product_media`, `product_prices` and `product_variants` records.

## Data and security notes

- `admin_users` can be populated only by the project owner using privileged Supabase tools.
- `products` contains public-facing product data. Sensitive procurement/cost prices are stored separately in `product_costs`, with admin-only read access.
- All public-schema tables have RLS enabled. Draft products are admin-only; the storefront view returns published records only.
- The product-image bucket is public **for image downloads**, but only admins may upload, replace or remove images. An unpublished image is still accessible if its direct URL is shared; don't upload confidential images.
- No service-role key, password, credentials, raw DB dump or customer records are included.
- This is a demo, not a complete order/fulfilment/RP pricing-engine solution. Currency inputs are manual.
- Product writes across related tables and Storage are sequential, not a single database transaction. On a partial upload/network error, review the item before retrying.

For a comparison of source-table fields and this demo's representation see [`docs/PRODUCT_FIELDS.md`](docs/PRODUCT_FIELDS.md).
