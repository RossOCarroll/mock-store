-- Admins, saved carts, orders and product photo storage.
-- Run once in the Supabase SQL editor, after 20261222000000_create_products.sql.
-- Everything is in one transaction, so if any part fails nothing is changed.
begin;

-- Admins ---------------------------------------------------------------------

-- Logins live in Supabase's own auth.users table. A user is an admin when listed here.
-- Nobody can write to this table through the API: add admins in the SQL editor.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

create policy "Users can see whether they are an admin"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- The private schema isn't exposed by the API.
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_admin() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Products: admins can edit the catalog ----------------------------------------

-- New products get a random id; the original ones keep p001 to p012.
alter table public.products alter column id set default gen_random_uuid()::text;

grant insert, update, delete on public.products to authenticated;

create policy "Admins can add products"
  on public.products for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admins can edit products"
  on public.products for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete products"
  on public.products for delete to authenticated
  using ((select private.is_admin()));

-- Carts ------------------------------------------------------------------------

create table public.carts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  discount_code text,
  note text not null default '' check (char_length(note) <= 500),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  user_id uuid not null references public.carts (user_id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  color text not null,
  quantity integer not null check (quantity between 1 and 10),
  position integer not null,
  primary key (user_id, product_id, color)
);
create index on public.cart_items (product_id);

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
revoke all on public.carts, public.cart_items from anon, authenticated;
grant select, insert, update, delete on public.carts, public.cart_items to authenticated;

create policy "Customers manage their own cart"
  on public.carts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Customers manage their own cart items"
  on public.cart_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Replaces the caller's whole cart in one step. p_items: [{ product_id, color, quantity }].
-- Runs with the caller's own permissions, so the policies above still apply.
create function public.save_cart(p_items jsonb, p_discount_code text, p_note text) returns void
  language plpgsql set search_path = ''
as $$
begin
  -- Writing this row first makes simultaneous saves wait for each other.
  insert into public.carts (user_id, discount_code, note)
  values (auth.uid(), p_discount_code, coalesce(p_note, ''))
  on conflict (user_id) do update
    set discount_code = excluded.discount_code, note = excluded.note, updated_at = now();

  delete from public.cart_items where user_id = auth.uid();

  -- The join drops products that have since been deleted.
  insert into public.cart_items (user_id, product_id, color, quantity, position)
  select auth.uid(), p.id, i.item ->> 'color', (i.item ->> 'quantity')::integer, i.position
  from jsonb_array_elements(p_items) with ordinality as i (item, position)
  join public.products p on p.id = i.item ->> 'product_id';
end
$$;

revoke all on function public.save_cart(jsonb, text, text) from public, anon;
grant execute on function public.save_cart(jsonb, text, text) to authenticated;

-- Orders -----------------------------------------------------------------------

-- The codes place_order() accepts. src/data/discounts.ts has the same codes, for the bag's preview.
create table public.discount_codes (
  code text primary key check (code = upper(code)),
  percent_off integer check (percent_off between 1 and 100),
  amount_off integer check (amount_off > 0),
  min_subtotal integer not null default 0,
  check (num_nonnulls(percent_off, amount_off) = 1)
);
alter table public.discount_codes enable row level security;
revoke all on public.discount_codes from anon, authenticated;

insert into public.discount_codes (code, percent_off, amount_off, min_subtotal) values
  ('WELCOME10', 10, null, 0),
  ('SUMMER25', null, 2500, 15000);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  -- Kept without a user if the account is deleted.
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  status text not null default 'placed' check (status in ('placed', 'shipped', 'delivered', 'cancelled')),
  full_name text not null,
  address_line1 text not null,
  address_line2 text not null default '',
  city text not null,
  region text not null,
  postal_code text not null,
  country text not null,
  note text not null default '',
  discount_code text,
  -- Money is in cents: total = bag_total - discount_amount + shipping_amount.
  bag_total integer not null,
  discount_amount integer not null,
  shipping_method text not null,
  shipping_amount integer not null,
  total integer not null check (total = bag_total - discount_amount + shipping_amount),
  created_at timestamptz not null default now()
);
create index on public.orders (user_id, created_at desc);

-- Name and price are copied from the product, so later catalog edits don't rewrite past orders.
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  product_name text not null,
  color text not null,
  unit_price integer not null,
  quantity integer not null check (quantity between 1 and 10)
);
create index on public.order_items (order_id);
create index on public.order_items (product_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
revoke all on public.orders, public.order_items from anon, authenticated;
-- Orders are only created by place_order(). The one thing an admin can change is the status.
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;

create policy "Customers see their own orders, admins see all"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins can update orders"
  on public.orders for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Order items are visible with their order"
  on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- Creates an order for the caller, empties their saved cart and returns the order id.
-- Prices, discount and shipping are worked out here; the browser only says what it wants to buy
-- and the total it showed, so a stale price is reported instead of silently charged.
-- p_items: [{ product_id, color, quantity }]. p_address: { full_name, address_line1, ... }.
create function public.place_order(
  p_items jsonb,
  p_address jsonb,
  p_shipping_method text,
  p_discount_code text,
  p_note text,
  p_expected_total integer
) returns uuid
  language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_order uuid := gen_random_uuid();
  v_count integer;
  v_bag integer;
  v_discount integer := 0;
  v_shipping integer;
  v_total integer;
  v_code public.discount_codes;
  v_field text;
begin
  if v_user is null then
    raise exception 'Log in to place an order.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Your bag is empty.';
  end if;

  foreach v_field in array array['full_name', 'address_line1', 'city', 'region', 'postal_code', 'country'] loop
    if coalesce(btrim(p_address ->> v_field), '') = '' then
      raise exception 'Fill in every required address field.';
    end if;
  end loop;
  if char_length(p_address::text) > 2000 or char_length(p_note) > 500 then
    raise exception 'The address or note is too long.';
  end if;

  -- Only items that are in stock, in a real color and a valid quantity are counted.
  select count(*), sum(p.price * i.quantity)
    into v_count, v_bag
  from jsonb_to_recordset(p_items) as i (product_id text, color text, quantity integer)
  join public.products p on p.id = i.product_id
  where p.in_stock
    and i.quantity between 1 and 10
    and p.colors @> jsonb_build_array(jsonb_build_object('name', i.color));
  if v_count <> jsonb_array_length(p_items) then
    raise exception 'Something in your bag is no longer available. Refresh the page and check your bag.';
  end if;

  if p_discount_code is not null then
    select * into v_code from public.discount_codes where code = upper(btrim(p_discount_code));
    if not found then
      raise exception 'That discount code is no longer valid.';
    end if;
    if v_bag >= v_code.min_subtotal then
      v_discount := coalesce(round(v_bag * v_code.percent_off / 100.0)::integer, least(v_bag, v_code.amount_off));
    end if;
  end if;

  -- Same rates as src/data/store.ts: standard is free from $150.
  v_shipping := case p_shipping_method
    when 'standard' then case when v_bag - v_discount >= 15000 then 0 else 1000 end
    when 'express' then 2500
  end;
  if v_shipping is null then
    raise exception 'Choose a shipping method.';
  end if;

  v_total := v_bag - v_discount + v_shipping;
  if v_total is distinct from p_expected_total then
    raise exception 'Prices have changed since you opened this page. Refresh it to see the new total.';
  end if;

  insert into public.orders (
    id, user_id, email, full_name, address_line1, address_line2, city, region, postal_code, country,
    note, discount_code, bag_total, discount_amount, shipping_method, shipping_amount, total
  )
  select
    v_order, v_user, coalesce(u.email, ''), btrim(p_address ->> 'full_name'), btrim(p_address ->> 'address_line1'),
    btrim(coalesce(p_address ->> 'address_line2', '')), btrim(p_address ->> 'city'), btrim(p_address ->> 'region'),
    btrim(p_address ->> 'postal_code'), btrim(p_address ->> 'country'), coalesce(p_note, ''),
    case when v_discount > 0 then v_code.code end, v_bag, v_discount, p_shipping_method, v_shipping, v_total
  from auth.users u where u.id = v_user;

  insert into public.order_items (order_id, product_id, product_name, color, unit_price, quantity)
  select v_order, p.id, p.name, i.color, p.price, i.quantity
  from jsonb_to_recordset(p_items) as i (product_id text, color text, quantity integer)
  join public.products p on p.id = i.product_id;

  delete from public.carts where user_id = v_user;

  return v_order;
end
$$;

revoke all on function public.place_order(jsonb, jsonb, text, text, text, integer) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text, text, text, integer) to authenticated;

-- Product photos -----------------------------------------------------------------

-- Public: anyone can view a photo by its URL. Only admins can list, upload or delete them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Admins manage product images"
  on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()))
  with check (bucket_id = 'product-images' and (select private.is_admin()));

commit;
