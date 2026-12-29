-- SoukLink: types, tables, constraints and indexes.

create schema if not exists private;
create extension if not exists pg_trgm with schema extensions;

create type public.user_role as enum ('customer', 'merchant', 'admin');
create type public.store_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.fulfillment_type as enum ('delivery', 'pickup');
create type public.order_status as enum
  ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled');
create type public.payment_method as enum ('cash_on_delivery', 'cash_on_pickup', 'online');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 30),
  role public.user_role not null default 'customer',
  preferred_language text not null default 'fr' check (preferred_language in ('fr', 'ar')),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  -- unique: a merchant manages exactly one store
  owner_id uuid not null unique references public.profiles (id) on delete restrict,
  name text not null check (char_length(trim(name)) between 2 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  city text not null check (char_length(trim(city)) between 2 and 80),
  address text not null check (char_length(trim(address)) between 3 and 250),
  phone text not null check (char_length(trim(phone)) between 6 and 30),
  image_url text check (image_url ~ '^https://' and char_length(image_url) <= 500),
  status public.store_status not null default 'pending',
  is_open boolean not null default true,
  delivery_enabled boolean not null default true,
  pickup_enabled boolean not null default true,
  -- An upper bound is required: PostgreSQL sorts NaN and infinity above every number,
  -- so ">= 0" alone would accept them.
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee between 0 and 10000),
  min_order numeric(10, 2) not null default 0 check (min_order between 0 and 100000),
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery_enabled or pickup_enabled)
);
create index stores_status_city_idx on public.stores (status, city);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_fr text not null check (char_length(trim(name_fr)) between 2 and 80),
  name_ar text not null check (char_length(trim(name_ar)) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  icon text not null default '🛒' check (char_length(icon) <= 16),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  name_fr text not null check (char_length(trim(name_fr)) between 2 and 120),
  name_ar text check (char_length(name_ar) <= 120),
  description text not null default '' check (char_length(description) <= 2000),
  unit text not null default 'pièce' check (char_length(unit) between 1 and 30),
  price numeric(10, 2) not null check (price between 0.01 and 100000),
  stock integer not null default 0 check (stock >= 0),
  image_url text check (image_url ~ '^https://' and char_length(image_url) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_store_idx on public.products (store_id, is_active);
create index products_category_idx on public.products (category_id);
create index products_name_fr_trgm on public.products using gin (name_fr extensions.gin_trgm_ops);
create index products_name_ar_trgm on public.products using gin (name_ar extensions.gin_trgm_ops);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  label text not null default '' check (char_length(label) <= 50),
  recipient text not null check (char_length(trim(recipient)) between 2 and 120),
  phone text not null check (char_length(trim(phone)) between 6 and 30),
  street text not null check (char_length(trim(street)) between 3 and 250),
  city text not null check (char_length(trim(city)) between 2 and 80),
  created_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  -- unique: one active cart per customer, tied to a single store
  customer_id uuid not null unique references public.profiles (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index carts_store_idx on public.carts (store_id);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 999),
  created_at timestamptz not null default now(),
  unique (cart_id, product_id)
);
create index cart_items_product_idx on public.cart_items (product_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001) unique,
  customer_id uuid references public.profiles (id) on delete set null,
  store_id uuid not null references public.stores (id) on delete restrict,
  store_name text not null,
  fulfillment public.fulfillment_type not null,
  status public.order_status not null default 'pending',
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(12, 2) not null,
  contact_name text not null,
  contact_phone text not null,
  delivery_street text,
  delivery_city text,
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = subtotal + delivery_fee),
  check (fulfillment = 'pickup' or (delivery_street is not null and delivery_city is not null))
);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_store_idx on public.orders (store_id, status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  -- historical snapshots, never recalculated from products
  product_name_fr text not null,
  product_name_ar text,
  unit text not null,
  unit_price numeric(10, 2) not null check (unit_price > 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(12, 2) generated always as (unit_price * quantity) stored
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  created_at timestamptz not null default now()
);
create index order_history_order_idx on public.order_status_history (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount numeric(12, 2) not null check (amount >= 0),
  provider_reference text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status in ('paid', 'refunded')) = (paid_at is not null))
);
create index payments_status_idx on public.payments (status, created_at desc);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete cascade,
  customer_id uuid references public.profiles (id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);
create index reviews_store_idx on public.reviews (store_id, created_at desc);
create index reviews_customer_idx on public.reviews (customer_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('order_new', 'order_status', 'store_pending', 'store_status')),
  -- values only; the interface translates the text to French or Arabic
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.platform_settings (
  id boolean primary key default true check (id),
  online_payments_enabled boolean not null default false,
  online_payment_provider text,
  -- online payment cannot be switched on before a real provider is integrated
  check (not online_payments_enabled or online_payment_provider is not null)
);
insert into public.platform_settings default values;
