-- Sign-ups from the free course «أساسيات ريادة الأعمال» on learn.lifeeasy.us.
-- Filled only by the course-welcome edge function (service role). No client access.
-- Applied to production on 2026-12-22 via the Supabase MCP.
create table if not exists public.course_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null default '',
  news_consent boolean not null default false,
  module text,
  source text not null default 'learn.lifeeasy.us',
  promo_code text not null default 'FREE-LEARN',
  unsub_token uuid not null default gen_random_uuid() unique,
  welcome_status text not null default 'pending',  -- pending | sent | failed | suppressed | skipped
  welcome_error text,
  resend_id text,
  welcome_sent_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.course_signups enable row level security;
revoke all on public.course_signups from anon, authenticated;
comment on table public.course_signups is 'Free course sign-ups (learn.lifeeasy.us) — written by course-welcome edge function only';
