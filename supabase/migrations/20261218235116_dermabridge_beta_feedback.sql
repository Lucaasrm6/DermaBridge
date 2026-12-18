-- Optional product feedback. No pictures, clinical observations or training vectors.
create table public.dermabridge_beta_feedback (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  version text not null check (version ~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$'),
  feature text not null check (feature in ('camera','onboarding','history','personalization')),
  rating smallint not null check (rating between 1 and 5),
  submitted_at timestamptz not null default now(),
  primary key (user_id, version, feature)
);
alter table public.dermabridge_beta_feedback enable row level security;
revoke all on public.dermabridge_beta_feedback from public, anon, authenticated;
grant select, delete on public.dermabridge_beta_feedback to authenticated;
grant insert (version,feature,rating) on public.dermabridge_beta_feedback to authenticated;
grant update (rating) on public.dermabridge_beta_feedback to authenticated;
create policy feedback_owner on public.dermabridge_beta_feedback
  for all to authenticated
  using ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') = 'false')
  with check ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') = 'false');
