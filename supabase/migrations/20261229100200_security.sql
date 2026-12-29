-- SoukLink: privileges and Row Level Security.
-- Start from nothing, then grant only what the interface needs. Column grants keep
-- role, suspension, store status, stock and ratings out of reach of direct updates.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

-- Same rule for objects created later: closed until a migration grants access.
-- The PUBLIC default for functions is global, so it must be revoked without "in schema".
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

grant usage on schema public, private to anon, authenticated;
grant execute on function private.has_role(public.user_role) to anon, authenticated;
grant execute on function private.owns_store(uuid) to anon, authenticated;
grant execute on function private.can_view_order(uuid) to anon, authenticated;
grant execute on function private.can_upload_media() to authenticated;

grant execute on function
  public.add_to_cart(uuid, integer, boolean),
  public.set_cart_quantity(uuid, integer),
  public.place_order(public.fulfillment_type, public.payment_method, numeric, uuid, text, text, text),
  public.update_order_status(uuid, public.order_status),
  public.confirm_cash_payment(uuid),
  public.submit_review(uuid, integer, text),
  public.adjust_stock(uuid, integer),
  public.resubmit_store(),
  public.merchant_stats(),
  public.admin_stats(),
  public.admin_set_store_status(uuid, public.store_status),
  public.admin_set_suspended(uuid, boolean)
to authenticated;

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.platform_settings enable row level security;

-- profiles
grant select on public.profiles to authenticated;
grant update (full_name, phone, preferred_language) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.has_role('admin')));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- stores
grant select on public.stores to anon, authenticated;
grant insert (owner_id, name, description, city, address, phone, image_url,
  delivery_enabled, pickup_enabled, delivery_fee, min_order) on public.stores to authenticated;
grant update (name, description, city, address, phone, image_url, is_open,
  delivery_enabled, pickup_enabled, delivery_fee, min_order) on public.stores to authenticated;
create policy stores_read on public.stores for select to anon, authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select private.has_role('admin')));
create policy stores_insert_own on public.stores for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.has_role('merchant')));
create policy stores_update_own on public.stores for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.has_role('merchant')))
  with check (owner_id = (select auth.uid()));

-- categories
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_insert on public.categories for insert to authenticated
  with check ((select private.has_role('admin')));
create policy categories_update on public.categories for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy categories_delete on public.categories for delete to authenticated
  using ((select private.has_role('admin')));

-- products
grant select on public.products to anon, authenticated;
grant insert (store_id, category_id, name_fr, name_ar, description, unit, price, stock, image_url, is_active)
  on public.products to authenticated;
grant update (category_id, name_fr, name_ar, description, unit, price, image_url, is_active)
  on public.products to authenticated;
grant delete on public.products to authenticated;
create policy products_read on public.products for select to anon, authenticated
  using (
    (is_active and exists (
      select 1 from public.stores s where s.id = store_id and s.status = 'approved'))
    or private.owns_store(store_id)
    or (select private.has_role('admin'))
  );
create policy products_insert on public.products for insert to authenticated
  with check (private.owns_store(store_id));
create policy products_update on public.products for update to authenticated
  using (private.owns_store(store_id)) with check (private.owns_store(store_id));
create policy products_delete on public.products for delete to authenticated
  using (private.owns_store(store_id));

-- addresses
grant select, delete on public.addresses to authenticated;
grant insert (label, recipient, phone, street, city) on public.addresses to authenticated;
grant update (label, recipient, phone, street, city) on public.addresses to authenticated;
create policy addresses_own on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- carts: written only by the cart functions
grant select on public.carts, public.cart_items to authenticated;
create policy carts_read_own on public.carts for select to authenticated
  using (customer_id = (select auth.uid()));
create policy cart_items_read_own on public.cart_items for select to authenticated
  using (exists (
    select 1 from public.carts c where c.id = cart_id and c.customer_id = (select auth.uid())));

-- orders and payments: written only by the order functions
grant select on public.orders, public.order_items, public.order_status_history, public.payments
  to authenticated;
create policy orders_read on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or private.owns_store(store_id)
    or (select private.has_role('admin')));
create policy order_items_read on public.order_items for select to authenticated
  using (private.can_view_order(order_id));
create policy order_history_read on public.order_status_history for select to authenticated
  using (private.can_view_order(order_id));
create policy payments_read on public.payments for select to authenticated
  using (private.can_view_order(order_id));

-- reviews: written only by submit_review; admins can remove abusive ones
-- customer_id stays private; order_id is needed only to show customers their own review
grant select (id, store_id, author_name, rating, comment, created_at) on public.reviews to anon;
grant select (id, order_id, store_id, author_name, rating, comment, created_at)
on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
create policy reviews_read on public.reviews for select to anon, authenticated using (true);
create policy reviews_admin_delete on public.reviews for delete to authenticated
  using ((select private.has_role('admin')));

-- notifications
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_read_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- settings: read-only; changed from the SQL Editor once a provider is integrated
grant select on public.platform_settings to anon, authenticated;
create policy settings_read on public.platform_settings for select to anon, authenticated using (true);

-- live updates (Realtime still applies the policies above)
alter publication supabase_realtime add table public.notifications;
