-- Formally add evaluator/staff role columns to profiles.
-- These may already exist if added manually in production — IF NOT EXISTS is safe.
alter table public.profiles
  add column if not exists is_evaluador     boolean not null default false,
  add column if not exists is_command_staff boolean not null default false,
  add column if not exists is_instructor    boolean not null default false;
