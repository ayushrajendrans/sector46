-- Checkout + service booking from the public website, without exposing table writes.
-- Prices, stock, shipping and fees are recomputed HERE from the database — the browser's numbers are ignored.

create or replace function public.place_order(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb := coalesce((select data from public.settings where id = 1), '{}'::jsonb);
  free_over int := coalesce((s->>'freeShippingOver')::int, 4999);
  flat int := coalesce((s->>'flatShipping')::int, 149);
  cod_fee int := coalesce((s->>'codFee')::int, 49);
  cod_on boolean := coalesce((s->>'codEnabled')::boolean, true);
  delivery_in text := coalesce(p->>'delivery', 'standard');
  method_in text := coalesce(p->>'payment', 'upi');
  cust jsonb := p->'customer';
  ship jsonb := coalesce(p->'shipping', '{}'::jsonb);
  item jsonb;
  prod record;
  qty int;
  lines jsonb := '[]'::jsonb;
  subtotal int := 0;
  shipping_fee int := 0;
  extra int := 0;
  cust_id uuid;
  new_order record;
  delivery_label text;
  method_label text;
begin
  -- basic validation
  if cust is null or coalesce(trim(cust->>'name'), '') = '' or coalesce(trim(cust->>'phone'), '') = '' or coalesce(trim(cust->>'email'), '') = '' then
    raise exception 'Missing contact details';
  end if;
  if jsonb_typeof(p->'lines') <> 'array' or jsonb_array_length(p->'lines') = 0 or jsonb_array_length(p->'lines') > 30 then
    raise exception 'Cart is empty';
  end if;
  delivery_label := case delivery_in when 'express' then 'Express' when 'pickup' then 'Garage pickup' else 'Standard' end;
  method_label := case method_in when 'card' then 'Card' when 'netbanking' then 'Netbanking' when 'cod' then 'COD' else 'UPI' end;
  if method_label = 'COD' and not cod_on then raise exception 'Cash on delivery is not available'; end if;
  if delivery_label <> 'Garage pickup' and (coalesce(ship->>'line1', '') = '' or coalesce(ship->>'city', '') = '' or coalesce(ship->>'pin', '') !~ '^[1-9][0-9]{5}$') then
    raise exception 'Missing shipping address';
  end if;

  -- price + stock check from the database (row-locked so two buyers can't take the last unit)
  for item in select * from jsonb_array_elements(p->'lines') loop
    qty := greatest(1, least(10, coalesce((item->>'qty')::int, 1)));
    select id, name, brand, price, stock, images, status into prod
      from public.products where id = item->>'productId' for update;
    if prod.id is null or prod.status <> 'active' then raise exception 'A product in your cart is no longer available'; end if;
    if prod.stock < qty then raise exception '% has only % left in stock', prod.name, prod.stock; end if;
    update public.products set stock = stock - qty where id = prod.id;
    subtotal := subtotal + prod.price * qty;
    lines := lines || jsonb_build_object(
      'productId', prod.id, 'name', prod.name, 'brand', prod.brand, 'image', coalesce(prod.images[1], ''),
      'size', nullif(item->>'size', ''), 'color', nullif(item->>'color', ''), 'price', prod.price, 'qty', qty);
  end loop;

  if delivery_label <> 'Garage pickup' then
    shipping_fee := case when subtotal >= free_over then 0 else flat end + case when delivery_label = 'Express' then 249 else 0 end;
  end if;
  if method_label = 'COD' then extra := cod_fee; end if;

  -- customer (one per phone number)
  insert into public.customers (name, email, phone, city)
  values (trim(cust->>'name'), lower(trim(cust->>'email')), regexp_replace(cust->>'phone', '\D', '', 'g'), nullif(ship->>'city', ''))
  on conflict (phone) do update set name = excluded.name, email = excluded.email, city = coalesce(excluded.city, public.customers.city)
  returning id into cust_id;

  insert into public.orders (status, customer_id, customer, shipping, delivery, payment, lines, subtotal, shipping_fee, discount, total, timeline)
  values (
    'pending', cust_id,
    jsonb_build_object('name', trim(cust->>'name'), 'email', lower(trim(cust->>'email')), 'phone', cust->>'phone'),
    jsonb_build_object('line1', coalesce(ship->>'line1', ''), 'line2', coalesce(ship->>'line2', ''), 'city', coalesce(ship->>'city', 'Thiruvananthapuram'),
                       'state', coalesce(ship->>'state', 'Kerala'), 'pin', coalesce(ship->>'pin', '')),
    delivery_label,
    jsonb_build_object('method', method_label, 'status', 'pending'),
    lines, subtotal, shipping_fee + extra, 0, subtotal + shipping_fee + extra,
    jsonb_build_array(jsonb_build_object('status', 'pending', 'at', now(), 'note', 'Order placed on the website'))
  )
  returning id, number, total into new_order;

  return jsonb_build_object('id', new_order.id, 'number', new_order.number, 'total', new_order.total);
end;
$$;

create or replace function public.create_booking(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
begin
  if coalesce(trim(p->>'name'), '') = '' or coalesce(trim(p->>'phone'), '') = '' or coalesce(p->>'bike', '') = '' or coalesce(p->>'date', '') = '' then
    raise exception 'Missing booking details';
  end if;
  if (p->>'date')::date < current_date then raise exception 'Pick a future date'; end if;
  insert into public.bookings (name, phone, email, bike, reg, service, date, slot, notes)
  values (left(trim(p->>'name'), 120), left(p->>'phone', 20), nullif(left(p->>'email', 200), ''), left(p->>'bike', 120), nullif(left(p->>'reg', 20), ''),
          left(coalesce(p->>'service', 'Service'), 120), (p->>'date')::date, left(coalesce(p->>'slot', ''), 60), nullif(left(p->>'notes', 1000), ''))
  returning id, created_at into b;
  return jsonb_build_object('id', b.id, 'ref', 'BK-' || upper(substr(b.id::text, 1, 6)));
end;
$$;

revoke execute on function public.place_order(jsonb) from public;
revoke execute on function public.create_booking(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.create_booking(jsonb) to anon, authenticated;
