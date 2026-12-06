-- Idempotent launch catalog for the default Zerocraft store.
-- Safe to rerun: products are reconciled by SKU and no orders/customers are touched.
begin;

insert into public.products (
  store_id, name, slug, description, price_paise, compare_at_price_paise,
  sku, category, images, tags, status, track_inventory, stock_quantity,
  low_stock_threshold, weight_grams, seo_title, seo_description
)
select s.id, v.name, v.slug, v.description, v.price_paise, v.compare_at_price_paise,
       v.sku, v.category, v.images::text[], v.tags::text[], 'active', true, v.stock_quantity,
       5, v.weight_grams, v.seo_title, v.seo_description
from public.stores s
join (values
  ('Zero Grid Poster', 'zero-grid-poster', 'A minimal grid poster for spaces that start at zero.', 79900, 99900, 'ZC-POSTER-GRID', 'Posters', '{https://cdn.zerocraft.in/catalog/zero-grid-poster.svg}', '{poster,minimal,wall-art}', 25, 180, 'Zero Grid Poster | Zerocraft', 'Minimal Zerocraft grid poster.'),
  ('Everything Starts at Zero Poster', 'everything-starts-at-zero-poster', 'The Zerocraft statement poster for desks, studios and walls.', 99900, null, 'ZC-POSTER-START', 'Posters', '{https://cdn.zerocraft.in/catalog/everything-starts-at-zero.svg}', '{poster,statement,wall-art}', 20, 220, 'Everything Starts at Zero Poster | Zerocraft', 'The Zerocraft statement poster.'),
  ('Orbit Keychain', 'orbit-keychain', 'A compact Zerocraft keychain with the orbit mark.', 29900, null, 'ZC-KEYCHAIN-ORBIT', 'Keychains', '{https://cdn.zerocraft.in/catalog/orbit-keychain.svg}', '{keychain,accessories}', 40, 35, 'Orbit Keychain | Zerocraft', 'Zerocraft orbit keychain.'),
  ('Mono Keychain', 'mono-keychain', 'A monochrome everyday keychain made for the zero state.', 29900, null, 'ZC-KEYCHAIN-MONO', 'Keychains', '{https://cdn.zerocraft.in/catalog/mono-keychain.svg}', '{keychain,accessories}', 40, 35, 'Mono Keychain | Zerocraft', 'Zerocraft monochrome keychain.'),
  ('Zero Sticker Pack', 'zero-sticker-pack', 'A five-piece sticker pack for laptops, notebooks and toolboxes.', 19900, null, 'ZC-STICKER-ZERO', 'Stickers', '{https://cdn.zerocraft.in/catalog/zero-sticker-pack.svg}', '{stickers,stationery}', 60, 20, 'Zero Sticker Pack | Zerocraft', 'Five-piece Zerocraft sticker pack.'),
  ('Custom Zero Tee', 'custom-zero-tee', 'A heavyweight custom tee with the Zerocraft zero mark.', 129900, null, 'ZC-TEE-CUSTOM', 'Custom', '{https://cdn.zerocraft.in/catalog/custom-zero-tee.svg}', '{apparel,custom,tee}', 15, 240, 'Custom Zero Tee | Zerocraft', 'Custom Zerocraft zero mark tee.')
) as v(name, slug, description, price_paise, compare_at_price_paise, sku, category, images, tags, stock_quantity, weight_grams, seo_title, seo_description)
  on true
where s.slug = 'store'
on conflict (sku) do update set
  store_id = excluded.store_id,
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description,
  price_paise = excluded.price_paise,
  compare_at_price_paise = excluded.compare_at_price_paise,
  category = excluded.category,
  images = excluded.images,
  tags = excluded.tags,
  status = excluded.status,
  track_inventory = excluded.track_inventory,
  stock_quantity = excluded.stock_quantity,
  low_stock_threshold = excluded.low_stock_threshold,
  weight_grams = excluded.weight_grams,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  updated_at = now();

commit;
