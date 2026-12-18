create extension if not exists pgcrypto;
-- Guest-first design: no auth.users dependency and no account registration.
-- session_token_hash must be generated server-side; never store raw guest tokens.
create table if not exists public.guest_sessions(id uuid primary key default gen_random_uuid(),session_token_hash text not null unique,age_assurance_status text not null default 'unverified' check(age_assurance_status in('unverified','pending','verified','rejected')),created_at timestamptz not null default now(),expires_at timestamptz not null);
create table if not exists public.guest_blocks(id uuid primary key default gen_random_uuid(),blocker_session_id uuid not null references public.guest_sessions(id) on delete cascade,blocked_session_hash text not null,created_at timestamptz not null default now(),unique(blocker_session_id,blocked_session_hash));
create table if not exists public.user_reports(id uuid primary key default gen_random_uuid(),reporter_session_id uuid references public.guest_sessions(id) on delete set null,reported_session_hash text,reason text not null check(reason in('harassment','sexual_content','underage','scam','spam','other')),details text not null default '' check(char_length(details)<=2000),status text not null default 'open' check(status in('open','reviewing','actioned','dismissed')),created_at timestamptz not null default now());
create table if not exists public.moderation_audit(id bigint generated always as identity primary key,moderator_subject text not null,report_id uuid references public.user_reports(id),action text not null,notes text not null default '',created_at timestamptz not null default now());
alter table public.guest_sessions enable row level security;alter table public.guest_blocks enable row level security;alter table public.user_reports enable row level security;alter table public.moderation_audit enable row level security;
-- No public policies: guest sessions, blocks, reports and audit are service-role only.
-- Use server API routes to validate short-lived signed guest cookies and enforce rate limits.
-- Never expose the Supabase service-role key to browser code.
