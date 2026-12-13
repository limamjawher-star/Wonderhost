-- WonderHost Phase 2A — Migration 0001: Extensions, Enums, and Timestamp Utilities
-- Safe for PostgreSQL 15+ / Supabase

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

do $$ begin
  create type public.app_role as enum ('traveler', 'host', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.property_status as enum (
    'draft',
    'pending_review',
    'changes_requested',
    'approved',
    'published',
    'rejected',
    'suspended',
    'archived'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reservation_status as enum (
    'pending',
    'accepted',
    'declined',
    'confirmed',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cancellation_policy as enum ('flexible', 'moderate', 'strict');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('inactive', 'trialing', 'active', 'past_due', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'reviewing', 'resolved_removed', 'dismissed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_channel as enum ('in_app', 'email_queued');
exception when duplicate_object then null; end $$;

-- Shared updated_at trigger function (security invoker, safe search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;
