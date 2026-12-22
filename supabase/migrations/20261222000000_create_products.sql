-- Product catalog. Run once in the Supabase SQL editor (or with `supabase db push`).
-- Everything is in one transaction, so if any part fails nothing is changed.
begin;

create table public.products (
  id text primary key,
  name text not null,
  -- Money is always an integer number of cents.
  price integer not null check (price >= 0),
  -- Original price; the product is on sale when this is above price.
  compare_at_price integer check (compare_at_price > price),
  category text not null,
  description text not null,
  -- Shown when there is no image.
  emoji text not null,
  image text,
  -- Swatches as [{ "name", "hex" }]; the first one is the default selection.
  colors jsonb not null check (jsonb_typeof(colors) = 'array' and jsonb_array_length(colors) > 0),
  rating numeric(2, 1) not null check (rating between 0 and 5),
  is_new boolean not null default false,
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

-- Shoppers can read the catalog but not change it: they are only granted select,
-- and row-level security has no policy that allows writes.
alter table public.products enable row level security;

revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;

create policy "Anyone can read products"
  on public.products for select
  to anon, authenticated
  using (true);

insert into public.products
  (id, name, price, compare_at_price, category, description, emoji, image, colors, rating, is_new, in_stock)
values
  ('p001', 'Floral Wrap Dress', 7900, null, 'Dresses', 'A flowing midi wrap dress in a lightweight floral print with a tie waist.', '👗', '/images/products/floral-wrap-dress.jpg',
   '[{"name":"Blush","hex":"#e8b4b8"},{"name":"Sage","hex":"#a3b18a"}]', 4.7, true, true),
  ('p002', 'Satin Slip Dress', 8900, null, 'Dresses', 'A bias-cut satin slip dress with adjustable straps, for evenings out.', '👗', '/images/products/satin-slip-dress.jpg',
   '[{"name":"Champagne","hex":"#e6d3b3"},{"name":"Black","hex":"#1c1917"},{"name":"Rust","hex":"#a4472a"}]', 4.5, true, true),
  ('p003', 'Linen Button-Up Shirt', 4900, null, 'Tops', 'A relaxed-fit shirt in breathable linen, worn tucked or loose.', '👚', '/images/products/linen-button-up-shirt.jpg',
   '[{"name":"Ivory","hex":"#f3ede2"},{"name":"Sky","hex":"#b9cfe0"}]', 4.4, true, true),
  ('p004', 'Ribbed Knit Top', 3200, 4500, 'Tops', 'A fitted rib-knit top with a square neckline in soft stretch cotton.', '👚', '/images/products/ribbed-knit-top.jpg',
   '[{"name":"Oat","hex":"#d8c8b0"},{"name":"Black","hex":"#1c1917"}]', 4.2, false, true),
  ('p005', 'High-Rise Wide Leg Jeans', 6900, null, 'Bottoms', 'Wide-leg jeans with a high waist, in rigid vintage-wash denim.', '👖', '/images/products/wide-leg-jeans.jpg',
   '[{"name":"Light Wash","hex":"#9fb6cd"},{"name":"Indigo","hex":"#3b4a6b"}]', 4.6, true, true),
  ('p006', 'Pleated Midi Skirt', 5500, null, 'Bottoms', 'A sunray-pleated midi skirt with an elasticated waist, made to move.', '👗', '/images/products/pleated-midi-skirt.jpg',
   '[{"name":"Olive","hex":"#7d7f4f"}]', 4.3, false, false),
  ('p007', 'Wool Blend Trench Coat', 18900, null, 'Outerwear', 'A classic double-breasted trench in a warm wool blend, with a belted waist.', '🧥', '/images/products/wool-blend-trench-coat.jpg',
   '[{"name":"Camel","hex":"#b08655"},{"name":"Stone","hex":"#a8a29e"}]', 4.8, false, true),
  ('p008', 'Cropped Denim Jacket', 7500, 9900, 'Outerwear', 'A boxy cropped denim jacket that layers over dresses and knits.', '🧥', '/images/products/cropped-denim-jacket.jpg',
   '[{"name":"Mid Wash","hex":"#6f8fb0"}]', 4.1, false, true),
  ('p009', 'Strappy Block Heels', 8500, null, 'Shoes', 'Strappy sandals on a comfortable 7cm block heel.', '👠', '/images/products/strappy-block-heels.jpg',
   '[{"name":"Tan","hex":"#c19a6b"},{"name":"Black","hex":"#1c1917"}]', 4, true, true),
  ('p010', 'Leather Ballet Flats', 6500, null, 'Shoes', 'Soft leather ballet flats with a cushioned insole for all-day wear.', '🥿', '/images/products/leather-ballet-flats.jpg',
   '[{"name":"Cream","hex":"#f1e9da"}]', 4.6, false, false),
  ('p011', 'Leather Tote Bag', 12900, null, 'Accessories', 'A roomy tote in pebbled leather with an inner zip pocket that fits a laptop.', '👜', '/images/products/leather-tote-bag.jpg',
   '[{"name":"Cognac","hex":"#8b4a2b"},{"name":"Black","hex":"#1c1917"}]', 4.9, true, true),
  ('p012', 'Silk Neck Scarf', 2900, 3900, 'Accessories', 'A printed square of 100% silk, to wear at the neck, in your hair or on a bag.', '🧣', '/images/products/silk-neck-scarf.jpg',
   '[{"name":"Terracotta","hex":"#c2522a"},{"name":"Navy","hex":"#2a3a5c"}]', 4.4, false, true);

commit;
