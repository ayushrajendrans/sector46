-- SECTOR 46 — initial schema (Phase 2, step 1)
-- Products, orders, customers, bookings, coupons, settings + admin roles, RLS and photo storage.

-- ── roles ─────────────────────────────────────────────────
create table public.admin_emails (
  email text primary key check (email = lower(email))
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- new auth user → profile; emails on the allowlist become admins
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    case when exists (select 1 from public.admin_emails a where a.email = lower(new.email)) then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- adding an email to the allowlist later promotes an existing account too
create or replace function public.sync_admin_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set role = 'admin' where email = new.email;
    return new;
  else
    update public.profiles set role = 'customer' where email = old.email;
    return old;
  end if;
end;
$$;

create trigger on_admin_email_change
  after insert or delete on public.admin_emails
  for each row execute function public.sync_admin_email();

-- ── catalogue ─────────────────────────────────────────────
create table public.products (
  id text primary key default ('p' || substr(md5(random()::text), 1, 10)),
  slug text not null unique,
  sku text not null unique,
  name text not null,
  brand text not null,
  category text not null check (category in ('helmets', 'riding-gear', 'spare-parts', 'accessories', 'apparel')),
  subcategory text not null,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  images text[] not null default '{}',
  model3d text,
  sizes text[] not null default '{}',
  colors jsonb not null default '[]',
  stock integer not null default 0 check (stock >= 0),
  rating numeric(2, 1) not null default 0,
  review_count integer not null default 0,
  tags text[] not null default '{}',
  specs jsonb not null default '{}',
  compatibility jsonb,
  description text not null default '',
  status text not null default 'draft' check (status in ('active', 'draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category) where status = 'active';

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ── customers & orders ────────────────────────────────────
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  phone text not null,
  city text,
  bike text,
  created_at timestamptz not null default now()
);
create unique index customers_phone_idx on public.customers (phone);

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('S46-' || nextval('public.order_number_seq')),
  created_at timestamptz not null default now(),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded')),
  customer_id uuid references public.customers (id) on delete set null,
  customer jsonb not null,            -- snapshot: {name,email,phone}
  shipping jsonb not null,            -- {line1,line2,city,state,pin}
  delivery text not null default 'Standard' check (delivery in ('Standard', 'Express', 'Garage pickup')),
  payment jsonb not null,             -- {method,status,ref}
  lines jsonb not null,               -- [{productId,name,brand,image,size,color,price,qty}]
  subtotal integer not null,
  shipping_fee integer not null default 0,
  discount integer not null default 0,
  total integer not null,
  coupon_code text,
  tracking jsonb,                     -- {courier,awb}
  notes text,
  timeline jsonb not null default '[]',
  seen boolean not null default false
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_customer_idx on public.orders (customer_id);

-- ── service bookings ──────────────────────────────────────
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  email text,
  bike text not null,
  reg text,
  service text not null,
  date date not null,
  slot text not null,
  notes text,
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'in-progress', 'completed', 'cancelled'))
);
create index bookings_date_idx on public.bookings (date);

-- ── coupons & settings ────────────────────────────────────
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,16}$'),
  type text not null check (type in ('percent', 'flat')),
  value integer not null check (value > 0),
  min_order integer not null default 0,
  max_uses integer,
  uses integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ── row level security ────────────────────────────────────
alter table public.admin_emails enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.bookings enable row level security;
alter table public.coupons enable row level security;
alter table public.settings enable row level security;

-- profiles: a user sees their own row; admins see all
create policy "own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- products: everyone reads live products; admins read & write everything
create policy "public reads active products" on public.products for select to anon, authenticated
  using (status = 'active' or (select public.is_admin()));
create policy "admins insert products" on public.products for insert to authenticated
  with check ((select public.is_admin()));
create policy "admins update products" on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete products" on public.products for delete to authenticated
  using ((select public.is_admin()));

-- admin-only tables (customer-facing writes go through the server with the service key)
create policy "admins manage customers" on public.customers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage orders" on public.orders for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage bookings" on public.bookings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage coupons" on public.coupons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage settings" on public.settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins read allowlist" on public.admin_emails for select to authenticated
  using ((select public.is_admin()));

-- ── product photos ────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/avif']);

create policy "admins upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admins update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admins delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- trigger-only functions are not callable through the API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_admin_email() from public, anon, authenticated;

-- explicit API grants (projects created with "grant API access automatically" off)
grant usage on schema public to anon, authenticated, service_role;
grant select on public.products to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated;
