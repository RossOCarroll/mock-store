-- Sizes and stock counts.
-- Run once in the Supabase SQL editor, after 20261222010000_accounts_carts_orders.sql.
-- Everything is in one transaction, so if any part fails nothing is changed.
begin;

-- Variants -----------------------------------------------------------------------

-- One row per color and size of a product, with how many are left.
-- Products that don't come in sizes have the single size 'One size'.
create table public.product_variants (
  product_id text not null references public.products (id) on delete cascade,
  color text not null,
  size text not null check (btrim(size) <> ''),
  -- Order of the sizes: S before M before L.
  position integer not null,
  -- The check is a safety net: stock can never go below zero, whatever the code does.
  stock integer not null default 0 check (stock >= 0),
  primary key (product_id, color, size)
);

alter table public.product_variants enable row level security;
revoke all on public.product_variants from anon, authenticated;
grant select on public.product_variants to anon, authenticated;
grant insert, update, delete on public.product_variants to authenticated;

create policy "Anyone can read stock"
  on public.product_variants for select to anon, authenticated
  using (true);
create policy "Admins can add variants"
  on public.product_variants for insert to authenticated
  with check ((select private.is_admin()));
create policy "Admins can edit variants"
  on public.product_variants for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete variants"
  on public.product_variants for delete to authenticated
  using ((select private.is_admin()));

-- Starting stock: made-up amounts from 0 to 12, and none for products that were marked sold out.
insert into public.product_variants (product_id, color, size, position, stock)
select
  p.id, c.color ->> 'name', s.size, s.position,
  case when p.in_stock then abs(hashtext(p.id || (c.color ->> 'name') || s.size)) % 13 else 0 end
from public.products p
cross join jsonb_array_elements(p.colors) as c (color)
cross join unnest(
  case
    when p.category in ('Dresses', 'Tops', 'Bottoms', 'Outerwear') then array['XS', 'S', 'M', 'L', 'XL']
    when p.category = 'Shoes' then array['6', '7', '8', '9', '10']
    else array['One size']
  end
) with ordinality as s (size, position)
on conflict do nothing;

-- Products without sizes only have one count per color, so don't start those at zero.
update public.product_variants v set stock = 8
from public.products p
where p.id = v.product_id and p.in_stock and v.size = 'One size' and v.stock = 0;

-- in_stock now means "offered for sale". Whether any are left comes from the counts above.
update public.products set in_stock = true;

-- Saves a product and its variants together, so one can't be saved without the other.
-- p_id is null for a new product. p_variants: [{ color, size, change }] in display order, where
-- change is how much to add to the stock. Sending the difference instead of the new count means
-- that items sold while the admin was editing aren't put back.
-- Runs with the caller's own permissions, so only admins get past row-level security.
create function public.save_product(p_id text, p_product jsonb, p_variants jsonb) returns text
  language plpgsql set search_path = ''
as $$
declare
  v_id text;
begin
  if jsonb_typeof(p_variants) is distinct from 'array' or jsonb_array_length(p_variants) not between 1 and 200 then
    raise exception 'A product needs at least one color and size.';
  end if;

  if p_id is null then
    insert into public.products
      (name, price, compare_at_price, category, description, emoji, image, colors, rating, is_new, in_stock)
    select r.name, r.price, r.compare_at_price, r.category, r.description, r.emoji, r.image, r.colors, r.rating, r.is_new, r.in_stock
    from jsonb_populate_record(null::public.products, p_product) r
    returning id into v_id;
  else
    update public.products p
    set (name, price, compare_at_price, category, description, emoji, image, colors, rating, is_new, in_stock) =
      (r.name, r.price, r.compare_at_price, r.category, r.description, r.emoji, r.image, r.colors, r.rating, r.is_new, r.in_stock)
    from jsonb_populate_record(null::public.products, p_product) r
    where p.id = p_id
    returning p.id into v_id;
    if v_id is null then
      raise exception 'This product no longer exists, or you are not an admin.';
    end if;
  end if;

  delete from public.product_variants v
  where v.product_id = v_id
    and not exists (
      select 1 from jsonb_to_recordset(p_variants) as i (color text, size text)
      where i.color = v.color and i.size = v.size
    );

  insert into public.product_variants as v (product_id, color, size, position, stock)
  select v_id, i.item ->> 'color', i.item ->> 'size', i.position, greatest(0, (i.item ->> 'change')::integer)
  from jsonb_array_elements(p_variants) with ordinality as i (item, position)
  on conflict (product_id, color, size) do update
    set position = excluded.position,
        -- excluded.stock has negative changes cut off at zero, so read the change itself.
        stock = greatest(0, v.stock + (p_variants -> (excluded.position - 1) ->> 'change')::integer);

  return v_id;
end
$$;

-- Carts ---------------------------------------------------------------------------

alter table public.cart_items add column size text not null default 'One size';
alter table public.cart_items drop constraint cart_items_pkey;
alter table public.cart_items add primary key (user_id, product_id, color, size);

-- As before, with the size.
create or replace function public.save_cart(p_items jsonb, p_discount_code text, p_note text) returns void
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
  insert into public.cart_items (user_id, product_id, color, size, quantity, position)
  select auth.uid(), p.id, i.item ->> 'color', coalesce(i.item ->> 'size', 'One size'),
    (i.item ->> 'quantity')::integer, i.position
  from jsonb_array_elements(p_items) with ordinality as i (item, position)
  join public.products p on p.id = i.item ->> 'product_id';
end
$$;

-- Orders --------------------------------------------------------------------------

alter table public.order_items add column size text not null default 'One size';

-- As before, but it also checks the stock and takes the ordered items out of it.
create or replace function public.place_order(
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
  v_short text;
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

  -- Lock the stock being bought. If two customers want the last one, the second waits here until the
  -- first is done and then sees the updated count. Always locking in the same order avoids deadlocks.
  perform 1
  from public.product_variants v
  where (v.product_id, v.color, v.size) in (
    select i.product_id, i.color, coalesce(i.size, 'One size')
    from jsonb_to_recordset(p_items) as i (product_id text, color text, size text)
  )
  order by v.product_id, v.color, v.size
  for update;

  -- Only items that exist, are for sale and have a valid quantity are counted. The same item listed
  -- twice is counted once, so it doesn't add up either.
  select count(distinct (v.product_id, v.color, v.size)), sum(p.price * i.quantity)
    into v_count, v_bag
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  join public.products p on p.id = i.product_id
  join public.product_variants v
    on v.product_id = i.product_id and v.color = i.color and v.size = coalesce(i.size, 'One size')
  where p.in_stock and i.quantity between 1 and 10;
  if v_count <> jsonb_array_length(p_items) then
    raise exception 'Something in your bag is no longer available. Refresh the page and check your bag.';
  end if;

  select string_agg(
      format('%s (%s): %s', p.name, concat_ws(', ', v.color, nullif(v.size, 'One size')),
        case v.stock when 0 then 'sold out' else 'only ' || v.stock || ' left' end),
      '; ' order by p.name)
    into v_short
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  join public.products p on p.id = i.product_id
  join public.product_variants v
    on v.product_id = i.product_id and v.color = i.color and v.size = coalesce(i.size, 'One size')
  where v.stock < i.quantity;
  if v_short is not null then
    raise exception 'We don''t have enough of everything in your bag. %', v_short;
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

  insert into public.order_items (order_id, product_id, product_name, color, size, unit_price, quantity)
  select v_order, p.id, p.name, i.color, coalesce(i.size, 'One size'), p.price, i.quantity
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  join public.products p on p.id = i.product_id;

  update public.product_variants v
  set stock = v.stock - i.quantity
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  where v.product_id = i.product_id and v.color = i.color and v.size = coalesce(i.size, 'One size');

  delete from public.carts where user_id = v_user;

  return v_order;
end
$$;

-- Cancelling an order puts its items back in stock. A cancelled order stays cancelled, because by
-- then the items may have been sold to someone else.
-- Orders from before sizes existed never took stock, so they don't give any back.
alter table public.orders add column took_stock boolean not null default false;
alter table public.orders alter column took_stock set default true;

create function private.on_order_status_change() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  if old.status = 'cancelled' then
    raise exception 'A cancelled order can''t be reopened.';
  end if;
  if new.status = 'cancelled' and old.took_stock then
    update public.product_variants v
    set stock = v.stock + i.quantity
    from public.order_items i
    where i.order_id = new.id and v.product_id = i.product_id and v.color = i.color and v.size = i.size;
  end if;
  return new;
end
$$;

create trigger on_order_status_change
  before update of status on public.orders
  for each row when (old.status is distinct from new.status)
  execute function private.on_order_status_change();

revoke all on function private.on_order_status_change() from public;
revoke all on function public.save_product(text, jsonb, jsonb) from public, anon;
grant execute on function public.save_product(text, jsonb, jsonb) to authenticated;

commit;
