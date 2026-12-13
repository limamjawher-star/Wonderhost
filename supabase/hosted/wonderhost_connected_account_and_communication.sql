-- Narrow connected account access and atomic conversation initiation.
alter policy host_profiles_public_select on public.host_profiles to authenticated using (user_id=(select auth.uid()) or public.is_admin() or (not is_demo and exists(select 1 from public.properties p where p.host_id=host_profiles.id and p.status='published' and not p.is_demo)));
-- Only public-facing columns are readable without a session.
create policy wh_anon_host_profiles on public.host_profiles for select to anon using (not is_demo and exists(select 1 from public.properties p where p.host_id=host_profiles.id and p.status='published' and not p.is_demo));
grant select(id,slug,display_name,city,country,bio,languages,response_rate_pct,response_time_hours,avatar_url,is_verified,created_at) on public.host_profiles to anon;
grant select,insert,delete on public.saved_searches to authenticated;
grant execute on function public.activate_host_profile(text,text,text,text,text) to authenticated;
grant update(display_name,city,country,bio,languages,avatar_url) on public.host_profiles to authenticated;
-- Reviews: immutable reservation/author and moderation flags for ordinary clients.
grant select on public.reviews to anon,authenticated;
grant insert(property_id,reservation_id,author_user_id,author_location,rating,comment) on public.reviews to authenticated;
grant update(author_location,rating,comment) on public.reviews to authenticated;
-- Participant membership is never directly writable by a client.
grant select on public.conversations,public.conversation_participants,public.messages to authenticated;
grant insert(conversation_id,sender_user_id,body) on public.messages to authenticated;
create or replace function wonderhost_private.start_conversation(p_property_id uuid,p_body text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_host uuid; v_id uuid;
begin
 if v_uid is null or length(trim(coalesce(p_body,''))) not between 1 and 1000 then raise exception 'Invalid message or unauthenticated'; end if;
 select hp.user_id into v_host from public.properties p join public.host_profiles hp on hp.id=p.host_id where p.id=p_property_id and p.status='published' and not p.is_demo for update of p;
 if not found or v_host=v_uid then raise exception 'Listing unavailable or owned by sender'; end if;
 select c.id into v_id from public.conversations c where c.property_id=p_property_id and c.reservation_id is null and exists(select 1 from public.conversation_participants cp where cp.conversation_id=c.id and cp.user_id=v_uid) and exists(select 1 from public.conversation_participants cp where cp.conversation_id=c.id and cp.user_id=v_host) order by c.created_at limit 1;
 if v_id is null then
  insert into public.conversations(property_id,subject) values(p_property_id,'Property inquiry') returning id into v_id;
  insert into public.conversation_participants(conversation_id,user_id,role_in_thread) values(v_id,v_uid,'guest'),(v_id,v_host,'host');
 end if;
 insert into public.messages(conversation_id,sender_user_id,body) values(v_id,v_uid,trim(p_body));
 return v_id;
end $$;
revoke all on function wonderhost_private.start_conversation(uuid,text) from public,anon,authenticated;
grant execute on function wonderhost_private.start_conversation(uuid,text) to authenticated;
create or replace function public.start_conversation(p_property_id uuid,p_body text) returns uuid language sql security invoker set search_path='' as $$ select wonderhost_private.start_conversation(p_property_id,p_body) $$;
revoke all on function public.start_conversation(uuid,text) from public,anon,authenticated;
grant execute on function public.start_conversation(uuid,text) to authenticated;
-- No booking or property creation privileges released in this slice.
