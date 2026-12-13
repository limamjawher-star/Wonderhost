-- WonderHost Phase 2A — Migration 0008: Secure Photograph Storage Buckets & Access Policies

-- Create buckets idempotently:
-- 1) property-photos-public: only published listing images (publicly readable)
-- 2) property-photos-private: draft/pending/rejected listing images (signed-URL / owner / admin only)
-- 3) avatars: traveler & host avatar images (user-scoped folder ownership)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('property-photos-public', 'property-photos-public', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('property-photos-private', 'property-photos-private', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Helper: validate that an object path has a valid UUID segment at 1-based position p_index
create or replace function public.storage_path_uuid(p_name text, p_index integer)
returns uuid
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_parts text[];
  v_seg text;
begin
  v_parts := string_to_array(coalesce(p_name, ''), '/');
  if array_length(v_parts, 1) < p_index then
    return null;
  end if;
  v_seg := v_parts[p_index];
  if v_seg ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return v_seg::uuid;
  end if;
  return null;
end;
$$;

-- Avatars bucket policies: path convention avatars/{user_id}/{filename}
create policy "avatars_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and public.storage_path_uuid(name, 1) = auth.uid()
  );

create policy "avatars_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and public.storage_path_uuid(name, 1) = auth.uid()
  )
  with check (
    bucket_id = 'avatars'
    and public.storage_path_uuid(name, 1) = auth.uid()
  );

create policy "avatars_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (public.storage_path_uuid(name, 1) = auth.uid() or public.is_admin())
  );

-- Private property photos bucket: path convention property-photos-private/{host_user_id}/{property_id}/{filename}
-- Draft, pending_review, changes_requested, and rejected images are NEVER public.
create policy "property_photos_private_owner_admin_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'property-photos-private'
    and (
      (
        public.storage_path_uuid(name, 1) = auth.uid()
        and public.owns_property(public.storage_path_uuid(name, 2))
      )
      or public.is_admin()
    )
  );

create policy "property_photos_private_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'property-photos-private'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  );

create policy "property_photos_private_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'property-photos-private'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  )
  with check (
    bucket_id = 'property-photos-private'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  );

create policy "property_photos_private_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'property-photos-private'
    and (
      (
        public.storage_path_uuid(name, 1) = auth.uid()
        and public.owns_property(public.storage_path_uuid(name, 2))
      )
      or public.is_admin()
    )
  );

-- Public property photos bucket: path convention property-photos-public/{host_user_id}/{property_id}/{filename}
-- Publicly readable ONLY when parent property is published.
create policy "property_photos_public_published_read" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'property-photos-public'
    and (
      public.is_published_property(public.storage_path_uuid(name, 2))
      or (auth.uid() is not null and public.owns_property(public.storage_path_uuid(name, 2)))
      or (auth.uid() is not null and public.is_admin())
    )
  );

create policy "property_photos_public_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'property-photos-public'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  );

create policy "property_photos_public_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'property-photos-public'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  )
  with check (
    bucket_id = 'property-photos-public'
    and public.storage_path_uuid(name, 1) = auth.uid()
    and public.owns_property(public.storage_path_uuid(name, 2))
  );

create policy "property_photos_public_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'property-photos-public'
    and (
      (
        public.storage_path_uuid(name, 1) = auth.uid()
        and public.owns_property(public.storage_path_uuid(name, 2))
      )
      or public.is_admin()
    )
  );
