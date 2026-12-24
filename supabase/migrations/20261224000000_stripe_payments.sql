-- Payments with Stripe.
-- Run once in the Supabase SQL editor, after 20261223000000_sizes_and_stock.sql.
-- Everything is in one transaction, so if any part fails nothing is changed.
begin;

-- An order starts as 'pending' (waiting for payment, with its stock held) and becomes 'placed' once
-- Stripe confirms the payment. If the customer doesn't pay in time it's cancelled, which returns the stock.
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'placed', 'shipped', 'delivered', 'cancelled'));
alter table public.orders alter column status set default 'pending';

alter table public.orders
  add column paid_at timestamptz,
  add column stripe_session_id text unique,
  add column stripe_payment_intent_id text;

-- Demo orders from before there were payments count as paid.
update public.orders set paid_at = created_at;

create index on public.orders (user_id) where status = 'pending';

-- Only the Edge Functions in supabase/functions/ create and pay orders, using the service role.
-- Customers can't call this themselves, or they could hold stock without paying.
drop function public.place_order(jsonb, jsonb, text, text, text, integer);

-- As place_order() was, but for a given user, and the saved cart is kept until the order is paid.
create function public.create_order(
  p_user_id uuid,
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
    v_order, u.id, coalesce(u.email, ''), btrim(p_address ->> 'full_name'), btrim(p_address ->> 'address_line1'),
    btrim(coalesce(p_address ->> 'address_line2', '')), btrim(p_address ->> 'city'), btrim(p_address ->> 'region'),
    btrim(p_address ->> 'postal_code'), btrim(p_address ->> 'country'), coalesce(p_note, ''),
    case when v_discount > 0 then v_code.code end, v_bag, v_discount, p_shipping_method, v_shipping, v_total
  from auth.users u where u.id = p_user_id;
  if not found then
    raise exception 'Log in to place an order.';
  end if;

  insert into public.order_items (order_id, product_id, product_name, color, size, unit_price, quantity)
  select v_order, p.id, p.name, i.color, coalesce(i.size, 'One size'), p.price, i.quantity
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  join public.products p on p.id = i.product_id;

  update public.product_variants v
  set stock = v.stock - i.quantity
  from jsonb_to_recordset(p_items) as i (product_id text, color text, size text, quantity integer)
  where v.product_id = i.product_id and v.color = i.color and v.size = coalesce(i.size, 'One size');

  return v_order;
end
$$;

-- Called when Stripe confirms a payment. Stripe can send the same confirmation more than once.
-- Returns 'cancelled' if the order was cancelled in the meantime, so the payment must be refunded.
create function public.mark_order_paid(p_order_id uuid, p_payment_intent_id text) returns text
  language plpgsql security definer set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;
  if v_order.paid_at is not null then
    return 'already_paid';
  end if;
  if v_order.status = 'cancelled' then
    return 'cancelled';
  end if;

  update public.orders
  set status = 'placed', paid_at = now(), stripe_payment_intent_id = p_payment_intent_id
  where id = p_order_id;
  delete from public.carts where user_id = v_order.user_id;
  return 'paid';
end
$$;

create or replace function private.on_order_status_change() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  if old.status = 'cancelled' then
    raise exception 'A cancelled order can''t be reopened.';
  end if;
  if new.status = 'pending' then
    raise exception 'A paid order can''t go back to awaiting payment.';
  end if;
  -- Admins can change the status but not paid_at, so they can't skip the payment.
  if new.status <> 'cancelled' and new.paid_at is null then
    raise exception 'This order hasn''t been paid yet.';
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

revoke all on function public.create_order(uuid, jsonb, jsonb, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.mark_order_paid(uuid, text) from public, anon, authenticated;
grant execute on function public.create_order(uuid, jsonb, jsonb, text, text, text, integer) to service_role;
grant execute on function public.mark_order_paid(uuid, text) to service_role;
grant select, update on public.orders to service_role;
grant select on public.order_items to service_role;

commit;
