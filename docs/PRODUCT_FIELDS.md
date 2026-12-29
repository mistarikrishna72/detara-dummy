# Field map — DETARA PostgreSQL backup → demo admin

Source: `db_cluster-01-12-2026@10-56-44.backup.7z`, which contains a gzipped PostgreSQL **cluster** SQL dump. Only **table definitions and category rules** were used to shape this demo. No original data, credentials, roles, passwords, customer records or private URLs were bundled.

| Source table | Fields represented in the demo | Demo location |
|---|---|---|
| `products` | `name`, `slug`, `sku`, `category`, `category_id`, `description`, `short_description`, `long_description`, `stock`, `price`, `compare_price`, `sale_price`, `selling_price_gbp`, `metal_options`, `diamond_type`, `carat_range`, `certification`, `production_time`, `weight`, `is_active`, `is_draft`, `is_featured`, `is_bestseller`, `badge`, `tags`, `seo_title`, `seo_description`, `primary_keyword`, `h1`, `key_specifications`, `product_page_status` | `products` |
| `products` | `cost_price_gbp` | **`product_costs`**, not public `products`, to prevent customer access to internal margin data |
| `product_media` | `product_id`, `url`, `media_type`, `sort_order`, `alt_text`, `is_primary`, `metal_color` | `product_media`; extra `storage_path` for Storage cleanup |
| `product_variants` | `product_id`, `sku`, `diamond_type`, `carat`, `metal`, `gold_color`, `ring_size`, `shape`, `setting_type`, `price`, `stock`, `is_enabled` | `product_variants` |
| `product_pricing_config` | `jewellery_type`, `diamond_pricing_mode`, `uses_centre_diamond`, `centre_diamond_shape`, `multi_stone_library`, `multi_stone_shape`, `multi_stone_carat_per_stone`, `multi_stone_count`, `uses_melee`, `melee_library`, `melee_size_mm`, `melee_stone_count`, `weight_override_grams` | `product_pricing_config` |
| `categories` | `name`, `slug`, `description`, `parent_id`, `is_active`, `sort_order` | `categories` (13 named categories seeded from backup category vocabulary) |
| `category_variant_rules` | Category-specific metal/diamond choices, carat inputs, category differences | UI rules in `lib/catalog.ts` (not a verbatim restored table) |
| `currency_settings` / prices in `products` | GBP, EUR, USD, NOK | `product_prices` (independent manual prices). No live FX, API keys or customer-specific pricing. |
| `admin_users` | Dedicated admin-access list | `admin_users` with UUID Auth user membership. |

## Category-specific fields in `key_specifications` JSONB

**Common:** primary metal, diamond shape, setting type, diamond clarity, colour and total carat weight.

**Rings / engagement / wedding bands:** ring style, ring sizes, band width, centre stone carat weight. Variant-specific ring size and metal are represented in `product_variants`.

**Earrings / diamond studs:** earring style, backing/fastening, drop length and carat weight for the pair.

**Necklaces / pendants:** necklace style, chain length, chain type, clasp and pendant dimensions.

**Bracelets / tennis bracelets:** bracelet style, length and clasp type.

**Other:** basic jewellery style and dimensions; the common metal/diamond fields remain available.

## Intentionally excluded from this focused admin demo

Orders, customers, user profiles, manufacturing pipelines, pricing-rate master tables, invoices, user addresses, roles from old cluster, Auth session records, diamonds/suppliers, loyalty accounts, contact submissions and marketing data. These are not needed to list jewellery products and should not be imported casually into a new database.

## Compatibility note

This is a **simplified schema influenced by** the backup, not an exact database restore. Any future connection to the existing `detara-frontend` repository should be deliberately mapped rather than assuming a one-to-one compatible legacy schema.
