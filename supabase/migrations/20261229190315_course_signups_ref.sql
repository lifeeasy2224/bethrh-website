-- Applied to production Dec 29, 2026 (version 20261229190315). Influencer referral for course sign-ups.
alter table public.course_signups
  add column if not exists ref text
  check (ref is null or ref ~ '^[a-z0-9-]{1,30}$');
comment on column public.course_signups.ref is 'Influencer referral from learn.lifeeasy.us/?ref=<name> (e.g. batoul). NULL when none.';
