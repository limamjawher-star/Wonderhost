-- Move privileged helpers out of the exposed API schema; keep invoker wrappers for existing callers.
revoke create on schema public from public,anon,authenticated;
grant usage on schema wonderhost_private to anon;
alter function public.current_user_has_role(public.app_role) set schema wonderhost_private;
create function public.current_user_has_role(target_role public.app_role) returns boolean language sql stable security invoker set search_path='' as $$ select wonderhost_private.current_user_has_role(target_role) $$;
revoke all on function public.current_user_has_role(public.app_role) from public,anon,authenticated;
grant execute on function public.current_user_has_role(public.app_role) to authenticated;
alter function public.is_admin() set schema wonderhost_private;
create function public.is_admin() returns boolean language sql stable security invoker set search_path='' as $$ select wonderhost_private.is_admin() $$;
revoke all on function public.is_admin() from public,anon,authenticated;
grant execute on function public.is_admin() to authenticated;
alter function public.owns_host_profile(uuid) set schema wonderhost_private;
create function public.owns_host_profile(p_host_id uuid) returns boolean language sql stable security invoker set search_path='' as $$ select wonderhost_private.owns_host_profile(p_host_id) $$;
revoke all on function public.owns_host_profile(uuid) from public,anon,authenticated;
grant execute on function public.owns_host_profile(uuid) to authenticated;
alter function public.owns_property(uuid) set schema wonderhost_private;
create function public.owns_property(p_property_id uuid) returns boolean language sql stable security invoker set search_path='' as $$ select wonderhost_private.owns_property(p_property_id) $$;
revoke all on function public.owns_property(uuid) from public,anon,authenticated;
grant execute on function public.owns_property(uuid) to authenticated;
alter function public.is_published_property(uuid) set schema wonderhost_private;
create function public.is_published_property(p_property_id uuid) returns boolean language sql stable security invoker set search_path='' as $$ select wonderhost_private.is_published_property(p_property_id) $$;
revoke all on function public.is_published_property(uuid) from public,anon,authenticated;
grant execute on function public.is_published_property(uuid) to anon, authenticated;
alter function public.activate_host_profile(text,text,text,text,text) set schema wonderhost_private;
create function public.activate_host_profile(p_display_name text, p_slug text, p_city text default '', p_country text default '', p_bio text default '') returns public.host_profiles language sql volatile security invoker set search_path='' as $$ select wonderhost_private.activate_host_profile(p_display_name,p_slug,p_city,p_country,p_bio) $$;
revoke all on function public.activate_host_profile(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.activate_host_profile(text,text,text,text,text) to authenticated;
alter extension btree_gist set schema extensions;
-- Preserve the index supporting the exclusion constraint; remove only the redundant standalone index.
drop index public.idx_property_blocked_dates_range;
-- Split overlapping ALL write policies into explicit operations; existing SELECT policies already cover owners/admins.
do $$ declare p record; begin
 for p in select * from pg_policies where schemaname='public' and policyname in ('host_storefronts_owner_write','property_images_write','property_amenities_write','property_experiences_write','property_rules_write','property_pricing_write','property_offers_write','property_availability_write','property_blocked_dates_write') loop
 execute format('drop policy %I on public.%I',p.policyname,p.tablename);
 execute format('create policy %I on public.%I for insert to authenticated with check (%s)',p.policyname||'_insert',p.tablename,p.with_check);
 execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',p.policyname||'_update',p.tablename,p.qual,p.with_check);
 execute format('create policy %I on public.%I for delete to authenticated using (%s)',p.policyname||'_delete',p.tablename,p.qual);
 end loop; end $$;
