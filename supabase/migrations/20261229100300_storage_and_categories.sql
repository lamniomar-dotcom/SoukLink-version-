
-- SoukLink: image storage and grocery categories.

-- 1. Create public storage bucket for store images.
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'store-media',
  'store-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Merchants can access their own storage folder.
-- Uploads need an approved store and the exact name format used by the app:
-- <user id>/<random id>.<jpg|png|webp>
create policy store_media_select_own
on storage.objects
for select
to authenticated
using (
  bucket_id = 'store-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy store_media_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'store-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
  and (select private.can_upload_media())
);

create policy store_media_delete_own
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'store-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select private.has_role('merchant'))
);

-- 3. Insert the 8 grocery categories.
insert into public.categories (
  name_fr,
  name_ar,
  slug,
  icon,
  sort_order
)
values
  ('Fruits et légumes', 'خضر وفواكه', 'fruits-legumes', '🥕', 10),
  ('Viandes et volailles', 'لحوم ودواجن', 'viandes-volailles', '🥩', 20),
  ('Poissons et fruits de mer', 'أسماك ومأكولات بحرية', 'poissons-fruits-mer', '🐟', 30),
  ('Produits laitiers et œufs', 'ألبان وبيض', 'produits-laitiers-oeufs', '🥛', 40),
  ('Épicerie et produits secs', 'مواد غذائية جافة', 'epicerie-produits-secs', '🫘', 50),
  ('Boissons', 'مشروبات', 'boissons', '🥤', 60),
  ('Pain et pâtisserie', 'خبز وحلويات', 'pain-patisserie', '🥖', 70),
  ('Produits surgelés', 'منتجات مجمدة', 'produits-surgeles', '🧊', 80)
on conflict (slug) do nothing;
