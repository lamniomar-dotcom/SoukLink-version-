
-- ============================================================
-- SoukLink: triggers and transactional business functions
-- ============================================================
-- Functions raise short codes (e.g. INSUFFICIENT_STOCK)
-- that the interface translates.
-- ============================================================


-- ---------- HELPERS USED BY RLS ----------

create function private.has_role(p_role public.user_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = p_role
      and not is_suspended
  );
$$;


create function private.owns_store(p_store uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stores s
    join public.profiles p on p.id = s.owner_id
    where s.id = p_store
      and s.owner_id = (select auth.uid())
      and p.role = 'merchant'
      and not p.is_suspended
  );
$$;


create function private.can_view_order(p_order uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = p_order
      and (
        o.customer_id = (select auth.uid())
        or private.owns_store(o.store_id)
        or private.has_role('admin')
      )
  );
$$;


-- Images are public, so only merchants with an approved store may upload them,
-- and each merchant can keep at most 500 files.

create function private.can_upload_media()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stores s
    join public.profiles p on p.id = s.owner_id
    where s.owner_id = (select auth.uid())
      and s.status = 'approved'
      and p.role = 'merchant'
      and not p.is_suspended
  )
  and (
    select count(*)
    from storage.objects o
    where o.bucket_id = 'store-media'
      and o.name like (select auth.uid())::text || '/%'
  ) < 500;
$$;


-- ---------- TRIGGERS ----------

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;


create trigger profiles_touch
before update on public.profiles
for each row execute function private.touch_updated_at();

create trigger stores_touch
before update on public.stores
for each row execute function private.touch_updated_at();

create trigger products_touch
before update on public.products
for each row execute function private.touch_updated_at();

create trigger orders_touch
before update on public.orders
for each row execute function private.touch_updated_at();


-- Metadata is controlled by the person signing up:
-- only 'merchant' is honoured, anything else becomes 'customer'.

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (
    id,
    email,
    full_name,
    phone,
    role,
    preferred_language
  )
  values (
    new.id,
    new.email,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    left(new.raw_user_meta_data ->> 'phone', 30),
    case
      when new.raw_user_meta_data ->> 'role' = 'merchant'
      then 'merchant'::public.user_role
      else 'customer'::public.user_role
    end,
    case
      when new.raw_user_meta_data ->> 'language' = 'ar'
      then 'ar'
      else 'fr'
    end
  );

  return new;
end $$;


create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();


create function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id;

  return new;
end $$;


create trigger on_auth_user_email_changed
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function private.sync_user_email();


-- ---------- STORE NOTIFICATIONS ----------
-- Admins are told about every submission and resubmission;
-- the owner is told about every other status change.
-- OLD is read only in the UPDATE branch.

create or replace function private.on_store_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submitted boolean := false;
begin
  if tg_op = 'INSERT' then
    v_submitted := new.status = 'pending';

  elsif tg_op = 'UPDATE' then
    if old.status is not distinct from new.status then
      return new;
    end if;
    v_submitted := new.status = 'pending';

  end if;

  if v_submitted then
    insert into public.notifications (
      user_id,
      type,
      data
    )
    select
      id,
      'store_pending',
      jsonb_build_object(
        'store_id', new.id,
        'store_name', new.name
      )
    from public.profiles
    where role = 'admin';

  elsif tg_op = 'UPDATE' then

    insert into public.notifications (
      user_id,
      type,
      data
    )
    values (
      new.owner_id,
      'store_status',
      jsonb_build_object(
        'store_id', new.id,
        'store_name', new.name,
        'status', new.status
      )
    );

  end if;

  return new;
end $$;


create trigger stores_notify
after insert or update of status on public.stores
for each row execute function private.on_store_change();


-- ---------- ORDER NOTIFICATIONS ----------
-- Corrected INSERT / UPDATE handling.

create or replace function private.on_order_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_data jsonb;
  v_owner uuid;
begin

  if tg_op = 'UPDATE' then
    if old.status is not distinct from new.status then
      return new;
    end if;
  end if;

  v_data := jsonb_build_object(
    'order_id', new.id,
    'order_number', new.order_number,
    'status', new.status
  );

  insert into public.order_status_history (
    order_id,
    status
  )
  values (
    new.id,
    new.status
  );

  select owner_id
  into v_owner
  from public.stores
  where id = new.store_id;

  if tg_op = 'INSERT' then

    insert into public.notifications (
      user_id,
      type,
      data
    )
    values (
      v_owner,
      'order_new',
      v_data
    );

  else

    if new.customer_id is not null then
      insert into public.notifications (
        user_id,
        type,
        data
      )
      values (
        new.customer_id,
        'order_status',
        v_data
      );
    end if;

    if new.status = 'cancelled' then
      insert into public.notifications (
        user_id,
        type,
        data
      )
      values (
        v_owner,
        'order_status',
        v_data
      );
    end if;

  end if;

  return new;
end $$;


create trigger orders_track
after insert or update of status on public.orders
for each row execute function private.on_order_change();


-- ---------- STORE RATING ----------

create function private.refresh_store_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store uuid := case
    when tg_op = 'DELETE' then old.store_id
    else new.store_id
  end;
begin

  update public.stores s
  set
    rating_avg = r.average,
    rating_count = r.total
  from (
    select
      coalesce(round(avg(rating), 2), 0) as average,
      count(*)::integer as total
    from public.reviews
    where store_id = v_store
  ) r
  where s.id = v_store;

  return null;
end $$;


create trigger reviews_rating
after insert or update or delete on public.reviews
for each row execute function private.refresh_store_rating();


-- ---------- CART ----------

create function public.add_to_cart(
  p_product uuid,
  p_quantity integer default 1,
  p_replace boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_product public.products;
  v_cart public.carts;
  v_quantity integer;
begin

  if not private.has_role('customer') then
    raise exception 'CUSTOMER_ONLY';
  end if;

  if p_quantity is null or p_quantity not between 1 and 999 then
    raise exception 'INVALID_QUANTITY';
  end if;

  select p.*
  into v_product
  from public.products p
  join public.stores s on s.id = p.store_id
  where p.id = p_product
    and p.is_active
    and s.status = 'approved';

  if not found then
    raise exception 'PRODUCT_UNAVAILABLE';
  end if;

  insert into public.carts (customer_id, store_id)
  values (v_user, v_product.store_id)
  on conflict (customer_id) do nothing;

  select *
  into v_cart
  from public.carts
  where customer_id = v_user
  for update;

  if v_cart.store_id <> v_product.store_id then

    if not p_replace and exists (
      select 1
      from public.cart_items
      where cart_id = v_cart.id
    ) then
      raise exception 'CART_OTHER_STORE';
    end if;

    delete from public.cart_items
    where cart_id = v_cart.id;

    update public.carts
    set store_id = v_product.store_id
    where id = v_cart.id;

  end if;

  select coalesce(max(quantity), 0) + p_quantity
  into v_quantity
  from public.cart_items
  where cart_id = v_cart.id
    and product_id = p_product;

  if v_quantity > 999 then
    raise exception 'INVALID_QUANTITY';
  end if;

  if v_quantity > v_product.stock then
    raise exception 'INSUFFICIENT_STOCK';
  end if;

  insert into public.cart_items (
    cart_id,
    product_id,
    quantity
  )
  values (
    v_cart.id,
    p_product,
    v_quantity
  )
  on conflict (cart_id, product_id)
  do update set quantity = excluded.quantity;

end $$;


create function public.set_cart_quantity(
  p_product uuid,
  p_quantity integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cart uuid;
begin

  if not private.has_role('customer') then
    raise exception 'CUSTOMER_ONLY';
  end if;

  select id
  into v_cart
  from public.carts
  where customer_id = auth.uid()
  for update;

  if not found then
    raise exception 'CART_EMPTY';
  end if;

  if p_quantity = 0 then
    delete from public.cart_items
    where cart_id = v_cart
      and product_id = p_product;
    return;
  end if;

  if p_quantity is null or p_quantity not between 1 and 999 then
    raise exception 'INVALID_QUANTITY';
  end if;

  if p_quantity > (
    select stock
    from public.products
    where id = p_product
  ) then
    raise exception 'INSUFFICIENT_STOCK';
  end if;

  update public.cart_items
  set quantity = p_quantity
  where cart_id = v_cart
    and product_id = p_product;

end $$;


-- ---------- ORDERS ----------

-- Single transaction: any raised error rolls back
-- stock, order, items and payment together.

create function public.place_order(
  p_fulfillment public.fulfillment_type,
  p_payment_method public.payment_method,
  p_expected_total numeric,
  p_address uuid default null,
  p_contact_name text default null,
  p_contact_phone text default null,
  p_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_cart public.carts;
  v_store public.stores;
  v_address public.addresses;
  v_subtotal numeric(12, 2);
  v_fee numeric(10, 2) := 0;
  v_order uuid;
begin

  -- Orders of one customer run one at a time, so simultaneous requests
  -- cannot pass the pending-order limit below together.
  perform 1
  from public.profiles
  where id = v_user
  for no key update;

  if not private.has_role('customer') then
    raise exception 'CUSTOMER_ONLY';
  end if;

  select *
  into v_cart
  from public.carts
  where customer_id = v_user
  for update;

  if not found or not exists (
    select 1
    from public.cart_items
    where cart_id = v_cart.id
  ) then
    raise exception 'CART_EMPTY';
  end if;

  -- Unpaid orders reserve stock: limit how many one customer can hold.
  if (
    select count(*)
    from public.orders
    where customer_id = v_user
      and status = 'pending'
  ) >= 5 then
    raise exception 'TOO_MANY_PENDING';
  end if;

  select *
  into v_store
  from public.stores
  where id = v_cart.store_id
  for share;

  if v_store.status <> 'approved' or not v_store.is_open then
    raise exception 'STORE_CLOSED';
  end if;

  if p_fulfillment = 'delivery' then

    if not v_store.delivery_enabled then
      raise exception 'FULFILLMENT_UNAVAILABLE';
    end if;

    select *
    into v_address
    from public.addresses
    where id = p_address
      and user_id = v_user;

    if not found then
      raise exception 'ADDRESS_REQUIRED';
    end if;

    v_fee := v_store.delivery_fee;
    p_contact_name := v_address.recipient;
    p_contact_phone := v_address.phone;

  elsif p_fulfillment = 'pickup' then

    if not v_store.pickup_enabled then
      raise exception 'FULFILLMENT_UNAVAILABLE';
    end if;

    if char_length(trim(coalesce(p_contact_name, ''))) < 2
      or char_length(trim(coalesce(p_contact_phone, ''))) < 6 then
      raise exception 'CONTACT_REQUIRED';
    end if;

  else
    raise exception 'FULFILLMENT_UNAVAILABLE';
  end if;


  if p_payment_method is null
    or (
      p_payment_method = 'cash_on_delivery'
      and p_fulfillment <> 'delivery'
    )
    or (
      p_payment_method = 'cash_on_pickup'
      and p_fulfillment <> 'pickup'
    )
    or (
      p_payment_method = 'online'
      and not (
        select online_payments_enabled
        from public.platform_settings
      )
    ) then
    raise exception 'PAYMENT_UNAVAILABLE';
  end if;


  -- Lock products in a fixed order.
  perform 1
  from public.products
  where id in (
    select product_id
    from public.cart_items
    where cart_id = v_cart.id
  )
  order by id
  for update;


  if exists (
    select 1
    from public.cart_items i
    join public.products p on p.id = i.product_id
    where i.cart_id = v_cart.id
      and (
        not p.is_active
        or p.store_id <> v_cart.store_id
      )
  ) then
    raise exception 'PRODUCT_UNAVAILABLE';
  end if;


  if exists (
    select 1
    from public.cart_items i
    join public.products p on p.id = i.product_id
    where i.cart_id = v_cart.id
      and p.stock < i.quantity
  ) then
    raise exception 'INSUFFICIENT_STOCK';
  end if;


  select sum(p.price * i.quantity)
  into v_subtotal
  from public.cart_items i
  join public.products p on p.id = i.product_id
  where i.cart_id = v_cart.id;


  if v_subtotal < v_store.min_order then
    raise exception 'MIN_ORDER';
  end if;

  if p_expected_total is distinct from v_subtotal + v_fee then
    raise exception 'PRICE_CHANGED';
  end if;


  insert into public.orders (
    customer_id,
    store_id,
    store_name,
    fulfillment,
    subtotal,
    delivery_fee,
    total,
    contact_name,
    contact_phone,
    delivery_street,
    delivery_city,
    notes
  )
  values (
    v_user,
    v_store.id,
    v_store.name,
    p_fulfillment,
    v_subtotal,
    v_fee,
    v_subtotal + v_fee,
    left(trim(p_contact_name), 120),
    left(trim(p_contact_phone), 30),
    v_address.street,
    v_address.city,
    left(coalesce(p_notes, ''), 500)
  )
  returning id into v_order;


  insert into public.order_items (
    order_id,
    product_id,
    product_name_fr,
    product_name_ar,
    unit,
    unit_price,
    quantity
  )
  select
    v_order,
    p.id,
    p.name_fr,
    p.name_ar,
    p.unit,
    p.price,
    i.quantity
  from public.cart_items i
  join public.products p on p.id = i.product_id
  where i.cart_id = v_cart.id;


  update public.products p
  set stock = p.stock - i.quantity
  from public.cart_items i
  where i.cart_id = v_cart.id
    and p.id = i.product_id;


  -- Payment starts as pending.
  insert into public.payments (
    order_id,
    method,
    amount
  )
  values (
    v_order,
    p_payment_method,
    v_subtotal + v_fee
  );


  delete from public.carts
  where id = v_cart.id;

  return v_order;

end $$;


create function public.update_order_status(
  p_order uuid,
  p_status public.order_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_payment public.payments;
  v_manager boolean;
  v_allowed boolean;
begin

  select *
  into v_order
  from public.orders
  where id = p_order
  for update;

  if not found or not private.can_view_order(p_order) then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  v_manager :=
    private.owns_store(v_order.store_id)
    or private.has_role('admin');


  if not v_manager
    and not (
      p_status = 'cancelled'
      and v_order.status = 'pending'
    ) then
    raise exception 'NOT_ALLOWED';
  end if;


  v_allowed := case v_order.status

    when 'pending' then
      p_status in ('confirmed', 'cancelled')

    when 'confirmed' then
      p_status in ('preparing', 'cancelled')

    when 'preparing' then
      p_status in ('ready', 'cancelled')

    when 'ready' then
      p_status = 'cancelled'
      or (
        p_status = 'out_for_delivery'
        and v_order.fulfillment = 'delivery'
      )
      or (
        p_status = 'completed'
        and v_order.fulfillment = 'pickup'
      )

    when 'out_for_delivery' then
      p_status in ('completed', 'cancelled')

    else false

  end;


  if v_allowed is not true then
    raise exception 'INVALID_TRANSITION';
  end if;


  select *
  into v_payment
  from public.payments
  where order_id = p_order
  for update;


  if p_status = 'completed'
    and v_payment.status <> 'paid' then
    raise exception 'PAYMENT_REQUIRED';
  end if;

  if p_status = 'confirmed'
    and v_payment.method = 'online'
    and v_payment.status <> 'paid' then
    raise exception 'PAYMENT_REQUIRED';
  end if;


  if p_status = 'cancelled' then

    if v_payment.status = 'paid' then
      raise exception 'ALREADY_PAID';
    end if;

    perform 1
    from public.products
    where id in (
      select product_id
      from public.order_items
      where order_id = p_order
    )
    order by id
    for update;


    update public.products p
    set stock = p.stock + i.quantity
    from public.order_items i
    where i.order_id = p_order
      and p.id = i.product_id;


    update public.payments
    set status = 'cancelled'
    where order_id = p_order;

  end if;


  update public.orders
  set status = p_status
  where id = p_order;

end $$;


create function public.confirm_cash_payment(p_order uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin

  select *
  into v_order
  from public.orders
  where id = p_order
  for update;

  -- Admins can also confirm, so orders are not stuck when a merchant is suspended.
  if not found or not (
    private.owns_store(v_order.store_id)
    or private.has_role('admin')
  ) then
    raise exception 'ORDER_NOT_FOUND';
  end if;


  if not (
    (
      v_order.fulfillment = 'pickup'
      and v_order.status = 'ready'
    )
    or (
      v_order.fulfillment = 'delivery'
      and v_order.status = 'out_for_delivery'
    )
  ) then
    raise exception 'INVALID_TRANSITION';
  end if;


  update public.payments
  set
    status = 'paid',
    paid_at = now()
  where order_id = p_order
    and status = 'pending'
    and method in ('cash_on_delivery', 'cash_on_pickup');


  if not found then
    raise exception 'INVALID_TRANSITION';
  end if;

end $$;


create function public.submit_review(
  p_order uuid,
  p_rating integer,
  p_comment text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_name text;
begin

  if not private.has_role('customer') then
    raise exception 'CUSTOMER_ONLY';
  end if;


  select *
  into v_order
  from public.orders
  where id = p_order
    and customer_id = auth.uid()
    and status = 'completed';

  if not found then
    raise exception 'REVIEW_NOT_ALLOWED';
  end if;


  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'REVIEW_NOT_ALLOWED';
  end if;


  -- Reviews are public: show first name only.
  select nullif(split_part(trim(full_name), ' ', 1), '')
  into v_name
  from public.profiles
  where id = auth.uid();


  insert into public.reviews (
    order_id,
    store_id,
    customer_id,
    author_name,
    rating,
    comment
  )
  values (
    p_order,
    v_order.store_id,
    auth.uid(),
    coalesce(v_name, 'Client'),
    p_rating,
    left(trim(coalesce(p_comment, '')), 1000)
  )
  on conflict (order_id)
  do update set
    rating = excluded.rating,
    comment = excluded.comment;

end $$;


-- ---------- MERCHANT ----------

-- A relative change avoids overwriting stock sold
-- while the page was open.

create function public.adjust_stock(
  p_product uuid,
  p_delta integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
begin

  select *
  into v_product
  from public.products
  where id = p_product
  for update;

  if not found
    or not private.owns_store(v_product.store_id) then
    raise exception 'NOT_ALLOWED';
  end if;


  if p_delta is null
    or v_product.stock + p_delta < 0 then
    raise exception 'INSUFFICIENT_STOCK';
  end if;


  update public.products
  set stock = stock + p_delta
  where id = p_product;

  return v_product.stock + p_delta;

end $$;


create function public.resubmit_store()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin

  if not private.has_role('merchant') then
    raise exception 'NOT_ALLOWED';
  end if;

  update public.stores
  set status = 'pending'
  where owner_id = auth.uid()
    and status = 'rejected';

  if not found then
    raise exception 'INVALID_TRANSITION';
  end if;

end $$;


-- ---------- STATISTICS ----------

create function private.sales_stats(p_store uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with scoped as (
    select
      id,
      status,
      total,
      (created_at at time zone 'Africa/Casablanca')::date as day
    from public.orders
    where p_store is null
      or store_id = p_store
  ),
  days as (
    select generate_series(
      (now() at time zone 'Africa/Casablanca')::date - 29,
      (now() at time zone 'Africa/Casablanca')::date,
      interval '1 day'
    )::date as day
  )
  select jsonb_build_object(

    'revenue',
    (
      select coalesce(sum(total), 0)
      from scoped
      where status = 'completed'
    ),

    'orders',
    (
      select count(*)
      from scoped
    ),

    'pending_orders',
    (
      select count(*)
      from scoped
      where status = 'pending'
    ),

    'completed_orders',
    (
      select count(*)
      from scoped
      where status = 'completed'
    ),

    'daily',
    (
      select jsonb_agg(
        jsonb_build_object(
          'day', d.day,
          'revenue', d.revenue,
          'orders', d.orders
        )
        order by d.day
      )
      from (
        select
          days.day,
          coalesce(
            sum(s.total) filter (
              where s.status = 'completed'
            ),
            0
          ) as revenue,
          count(s.id) as orders
        from days
        left join scoped s on s.day = days.day
        group by days.day
      ) d
    ),

    'top_products',
    (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'name', t.name,
            'quantity', t.quantity,
            'revenue', t.revenue
          )
          order by t.quantity desc
        ),
        '[]'::jsonb
      )
      from (
        select
          i.product_name_fr as name,
          sum(i.quantity) as quantity,
          sum(i.line_total) as revenue
        from public.order_items i
        join scoped s on s.id = i.order_id
        where s.status = 'completed'
        group by i.product_name_fr
        order by sum(i.quantity) desc
        limit 5
      ) t
    )

  );
$$;


create function public.merchant_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_store uuid;
begin

  select id
  into v_store
  from public.stores
  where owner_id = auth.uid();

  if v_store is null
    or not private.owns_store(v_store) then
    raise exception 'NOT_ALLOWED';
  end if;

  return private.sales_stats(v_store)
    || jsonb_build_object(
      'products',
      (
        select count(*)
        from public.products
        where store_id = v_store
      ),
      'low_stock',
      (
        select count(*)
        from public.products
        where store_id = v_store
          and is_active
          and stock <= 5
      )
    );

end $$;


-- ---------- ADMIN ----------

create function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin

  if not private.has_role('admin') then
    raise exception 'NOT_ALLOWED';
  end if;

  return private.sales_stats(null)
    || jsonb_build_object(
      'customers',
      (
        select count(*)
        from public.profiles
        where role = 'customer'
      ),
      'merchants',
      (
        select count(*)
        from public.profiles
        where role = 'merchant'
      ),
      'stores',
      (
        select count(*)
        from public.stores
        where status = 'approved'
      ),
      'pending_stores',
      (
        select count(*)
        from public.stores
        where status = 'pending'
      )
    );

end $$;


create function public.admin_set_store_status(
  p_store uuid,
  p_status public.store_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin

  if not private.has_role('admin') then
    raise exception 'NOT_ALLOWED';
  end if;


  if p_status = 'approved'
    and exists (
      select 1
      from public.stores s
      join public.profiles p on p.id = s.owner_id
      where s.id = p_store
        and p.is_suspended
    ) then
    raise exception 'INVALID_TRANSITION';
  end if;


  update public.stores
  set status = p_status
  where id = p_store;

  if not found then
    raise exception 'NOT_ALLOWED';
  end if;

end $$;


create function public.admin_set_suspended(
  p_user uuid,
  p_suspended boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin

  if not private.has_role('admin') then
    raise exception 'NOT_ALLOWED';
  end if;


  update public.profiles
  set is_suspended = p_suspended
  where id = p_user
    and role <> 'admin';

  if not found then
    raise exception 'NOT_ALLOWED';
  end if;


  -- A suspended merchant's store must stop selling.
  -- Lifting suspension requires a separate approval.

  if p_suspended then
    update public.stores
    set status = 'suspended'
    where owner_id = p_user
      and status = 'approved';
  end if;

end $$;
