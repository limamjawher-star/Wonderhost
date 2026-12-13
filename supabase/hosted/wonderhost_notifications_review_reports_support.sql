-- Account-scoped in-app events; no email or paid service.
alter table public.notifications add column if not exists href text not null default '/account';
grant select on public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;
grant select on public.audit_logs to authenticated;
create or replace function wonderhost_private.notify_event() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid; host_user uuid; label text; 
begin
 if tg_table_name='messages' then
   insert into public.notifications(user_id,notification_type,title,body,href)
   select cp.user_id,'message','New message','A participant sent you a message.','/account' from public.conversation_participants cp where cp.conversation_id=new.conversation_id and cp.user_id<>new.sender_user_id;
 elsif tg_table_name='reservations' then
   if tg_op='UPDATE' and old.status=new.status then return new;end if;
   select user_id into host_user from public.host_profiles where id=new.host_id;
   if tg_op='INSERT' then
     if host_user is not null then insert into public.notifications(user_id,notification_type,title,body,href) values(host_user,'reservation','New reservation','A traveler requested a stay.','/host/dashboard');end if;
   else
     insert into public.notifications(user_id,notification_type,title,body,href) values(new.guest_user_id,'reservation','Reservation updated','Your reservation status is now '||new.status::text||'.','/account/trips');
     if host_user is not null then insert into public.notifications(user_id,notification_type,title,body,href) values(host_user,'reservation','Reservation updated','Reservation status: '||new.status::text,'/host/dashboard');end if;
   end if;
 elsif tg_table_name='properties' then
   if tg_op='UPDATE' and old.status=new.status then return new;end if;
   select user_id into host_user from public.host_profiles where id=new.host_id;
   if host_user is not null then insert into public.notifications(user_id,notification_type,title,body,href) values(host_user,'listing','Listing status updated','Your listing is now '||new.status::text||'.','/host/dashboard');end if;
 elsif tg_table_name='reviews' then
   select h.user_id into host_user from public.properties p join public.host_profiles h on h.id=p.host_id where p.id=new.property_id;
   if host_user is not null then insert into public.notifications(user_id,notification_type,title,body,href) values(host_user,'review','New guest review','A completed-stay guest left a review.','/host/dashboard');end if;
 end if;
 return new;
end $$;
revoke all on function wonderhost_private.notify_event() from public,anon,authenticated;
create trigger wh_notify_message after insert on public.messages for each row execute function wonderhost_private.notify_event();
create trigger wh_notify_reservation after insert or update of status on public.reservations for each row execute function wonderhost_private.notify_event();
create trigger wh_notify_listing after insert or update of status on public.properties for each row execute function wonderhost_private.notify_event();
create trigger wh_notify_review after insert on public.reviews for each row execute function wonderhost_private.notify_event();
-- Reporting is rate-limited per authenticated account; no direct moderation writes.
grant select on public.content_reports to authenticated;
create unique index if not exists wh_open_review_report on public.content_reports(reporter_user_id,target_id) where target_type='review' and status in ('open','reviewing');
create function wonderhost_private.report_review(p_id uuid,p_reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v uuid;
begin
 if u is null or length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'Sign in and provide a report reason';end if;
 perform 1 from public.profiles where id=u for update;
 if (select count(*) from public.content_reports where reporter_user_id=u and created_at>now()-interval '1 day')>=10 then raise exception 'Daily report limit reached';end if;
 if not exists(select 1 from public.reviews r where r.id=p_id and not r.is_hidden and not r.is_demo and public.is_published_property(r.property_id)) then raise exception 'Review unavailable';end if;
 insert into public.content_reports(reporter_user_id,target_type,target_id,reason) values(u,'review',p_id,trim(p_reason)) returning id into v;
 return v;
end $$;
create function public.report_review(p_id uuid,p_reason text) returns uuid language sql security invoker set search_path='' as $$ select wonderhost_private.report_review(p_id,p_reason) $$;
create function wonderhost_private.resolve_review_report(p_id uuid,p_remove boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not public.is_admin() then raise exception 'Administrator required';end if;
 perform 1 from public.reviews where id=p_id for update;
 update public.content_reports set status=case when p_remove then 'resolved_removed'::public.report_status else 'dismissed'::public.report_status end,resolved_by=u where target_type='review' and target_id=p_id and status in ('open','reviewing');
 if not found then raise exception 'No open review report';end if;
 if p_remove then update public.reviews set is_hidden=true where id=p_id;end if;
 insert into public.moderation_actions(moderator_user_id,target_type,target_id,action) values(u,'review',p_id,case when p_remove then 'hide_review' else 'dismiss_report' end);
 insert into public.audit_logs(actor_user_id,actor_label,action,target_type,target_id,target_label) values(u,'Administrator',case when p_remove then 'Review hidden' else 'Report dismissed' end,'review',p_id::text,'Review moderation');
 return true;
end $$;
create function public.resolve_review_report(p_id uuid,p_remove boolean) returns boolean language sql security invoker set search_path='' as $$ select wonderhost_private.resolve_review_report(p_id,p_remove) $$;
revoke all on function public.report_review(uuid,text),wonderhost_private.report_review(uuid,text),public.resolve_review_report(uuid,boolean),wonderhost_private.resolve_review_report(uuid,boolean) from public,anon,authenticated;
grant execute on function public.report_review(uuid,text),wonderhost_private.report_review(uuid,text),public.resolve_review_report(uuid,boolean),wonderhost_private.resolve_review_report(uuid,boolean) to authenticated;
-- Authenticated support: authoritative identity, bounded messages and private admin inbox.
create table public.contact_inquiries(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,name text not null,email text not null,message text not null check(length(trim(message)) between 5 and 3000),created_at timestamptz not null default now());
alter table public.contact_inquiries enable row level security;
revoke all on public.contact_inquiries from public,anon,authenticated;
create index wh_contact_user_date on public.contact_inquiries(user_id,created_at desc);
create policy wh_contact_admin_read on public.contact_inquiries for select to authenticated using((select public.is_admin()));
grant select on public.contact_inquiries to authenticated;
create function wonderhost_private.submit_contact(p_message text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v uuid;
begin
 if u is null or length(trim(coalesce(p_message,''))) not between 5 and 3000 then raise exception 'Sign in and enter a message of 5 to 3000 characters';end if;
 perform 1 from public.profiles where id=u for update;
 if (select count(*) from public.contact_inquiries where user_id=u and created_at>now()-interval '1 day')>=5 then raise exception 'Daily inquiry limit reached';end if;
 insert into public.contact_inquiries(user_id,name,email,message) select id,full_name,email,trim(p_message) from public.profiles where id=u returning id into v;
 if v is null then raise exception 'Account unavailable';end if;
 return v;
end $$;
create function public.submit_contact(p_message text) returns uuid language sql security invoker set search_path='' as $$ select wonderhost_private.submit_contact(p_message) $$;
revoke all on function public.submit_contact(text),wonderhost_private.submit_contact(text) from public,anon,authenticated;
grant execute on function public.submit_contact(text),wonderhost_private.submit_contact(text) to authenticated;
