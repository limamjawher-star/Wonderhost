create or replace function public.enforce_property_lifecycle_and_ownership()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_is_service boolean := (auth.uid() is null);
  v_material_changed boolean := false;
begin
  if v_uid is not null then
    v_is_admin := public.is_admin();
  end if;

  if tg_op = 'INSERT' then
    if not v_is_service and not v_is_admin then
      if new.status not in ('draft', 'pending_review') then
        raise exception 'New listings must begin in draft or pending_review status';
      end if;
      if new.selected is true then
        raise exception 'Only administrators may mark a listing as WonderHost Select';
      end if;
    end if;
    return new;
  end if;

  -- UPDATE rules
  if not v_is_service and not v_is_admin then
    -- Prevent ownership reassignment or tampering with editorial/rating columns
    if new.host_id is distinct from old.host_id then
      raise exception 'Ownership reassignment is forbidden';
    end if;
    if new.selected is distinct from old.selected then
      raise exception 'Only administrators may modify WonderHost Select curation';
    end if;
    if new.rating_avg is distinct from old.rating_avg or new.review_count is distinct from old.review_count then
      raise exception 'Review aggregates are system-managed';
    end if;

    -- Validate host-initiated status transitions
    if new.status is distinct from old.status then
      if not (
        (old.status = 'draft' and new.status in ('pending_review', 'archived')) or
        (old.status = 'changes_requested' and new.status in ('pending_review', 'draft', 'archived')) or
        (old.status = 'approved' and new.status in ('pending_review', 'changes_requested', 'archived', 'draft')) or
        (old.status = 'published' and new.status in ('draft', 'archived', 'pending_review', 'changes_requested')) or
        (old.status = 'rejected' and new.status in ('pending_review', 'draft', 'archived'))
      ) then
        raise exception 'Transition from % to % is not permitted for hosts', old.status, new.status;
      end if;
    end if;

    -- Material changes on approved or published listings require re-review
    v_material_changed := (
      new.title is distinct from old.title or
      new.category_slug is distinct from old.category_slug or
      new.city_name is distinct from old.city_name or
      new.country_name is distinct from old.country_name or
      new.max_guests is distinct from old.max_guests
    );
    if v_material_changed and old.status in ('approved', 'published') and new.status in ('approved', 'published') then
      new.status := 'pending_review';
    end if;
  else
    -- Admin / service transitions validation
    if new.status is distinct from old.status then
      if not (
        (old.status = 'draft' and new.status in ('pending_review', 'archived')) or
        (old.status = 'pending_review' and new.status in ('approved', 'published', 'changes_requested', 'rejected', 'suspended')) or
        (old.status = 'changes_requested' and new.status in ('pending_review', 'approved', 'published', 'rejected', 'archived')) or
        (old.status = 'approved' and new.status in ('published', 'changes_requested', 'suspended', 'archived')) or
        (old.status = 'published' and new.status in ('suspended', 'changes_requested', 'archived', 'draft')) or
        (old.status = 'rejected' and new.status in ('pending_review', 'draft', 'archived')) or
        (old.status = 'suspended' and new.status in ('published', 'changes_requested', 'draft', 'archived')) or
        (old.status = 'archived' and new.status in ('draft', 'pending_review'))
      ) then
        raise exception 'Invalid property status transition from % to %', old.status, new.status;
      end if;
    end if;
  end if;

  if new.status = 'published' and old.status <> 'published' and new.published_at is null then
    new.published_at := timezone('utc', now());
  end if;

  return new;
end;
$$;


revoke all on function public.enforce_property_lifecycle_and_ownership() from public,anon,authenticated;
create or replace function wonderhost_private.guard_publication() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='published' and (tg_op='INSERT' or old.status<>'published') then
  if new.is_demo or not exists(select 1 from public.property_pricing where property_id=new.id) or not exists(select 1 from public.property_images i join storage.objects o on o.bucket_id=i.bucket_id and o.name=i.storage_path where i.property_id=new.id and i.bucket_id='property-photos-private') then raise exception 'Publication requires genuine uploaded photographs and pricing'; end if;
 end if;
 return new;
end $$;
revoke all on function wonderhost_private.guard_publication() from public,anon,authenticated;
create trigger wh_guard_publication before insert or update of status on public.properties for each row execute function wonderhost_private.guard_publication();
-- Never overwrite/delete linked approved media through generic storage privileges.
drop policy property_photos_private_owner_update on storage.objects;
drop policy property_photos_private_owner_delete on storage.objects;
drop policy property_photos_public_owner_insert on storage.objects;
drop policy property_photos_public_owner_update on storage.objects;
drop policy property_photos_public_owner_delete on storage.objects;
alter policy avatars_public_read on storage.objects to authenticated using(bucket_id='avatars' and public.storage_path_uuid(name,1)=(select auth.uid()));
-- Do not return public reservation identifiers through reviews.
create or replace function wonderhost_private.read_reviews() returns table(id uuid,property_id uuid,reservation_id uuid,author_user_id uuid,author_name text,author_location text,rating smallint,comment text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,r.property_id,case when r.author_user_id=auth.uid() then r.reservation_id end,case when r.author_user_id=auth.uid() then r.author_user_id end,case when r.author_user_id=auth.uid() then coalesce(p.full_name,'Verified traveler') else 'Verified traveler' end,r.author_location,r.rating,r.comment,r.created_at from public.reviews r join public.profiles p on p.id=r.author_user_id where not r.is_hidden and not r.is_demo and (public.is_published_property(r.property_id) or r.author_user_id=auth.uid()) order by r.created_at desc limit 500
$$;
create function public.read_reviews() returns table(id uuid,property_id uuid,reservation_id uuid,author_user_id uuid,author_name text,author_location text,rating smallint,comment text,created_at timestamptz)
language sql stable security invoker set search_path='' as $$ select * from wonderhost_private.read_reviews() $$;
revoke all on function public.read_reviews(),wonderhost_private.read_reviews() from public,anon,authenticated;
grant execute on function public.read_reviews(),wonderhost_private.read_reviews() to anon,authenticated;
revoke select,update on public.reviews from anon,authenticated;
revoke update(author_location,rating,comment) on public.reviews from authenticated;
