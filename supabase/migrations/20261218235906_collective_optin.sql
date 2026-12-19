-- One active contribution per installation. Only coarse photographic features.
create table public.db_contributions (
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 label smallint not null check(label between 0 and 3),
 features smallint[] not null check(array_ndims(features)=1 and array_lower(features,1)=1 and cardinality(features)=6 and array_position(features,null) is null and 0<=all(features) and 10>=all(features)),
 terms text not null check(terms='beta-1'),
 adult_opt_in boolean not null check(adult_opt_in),
 accepted_at timestamptz not null default now()
);
alter table public.db_contributions enable row level security;
revoke all on public.db_contributions from public,anon,authenticated;
grant select,delete on public.db_contributions to authenticated;
grant insert(label,features,terms,adult_opt_in) on public.db_contributions to authenticated;
create policy contribution_owner on public.db_contributions for all to authenticated
 using (owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));

-- Fixed schema, only 4 potential classes. Never expose individual labels or counts.
create table public.db_centroids (
 label smallint primary key, center numeric[] not null
);
alter table public.db_centroids enable row level security;
revoke all on public.db_centroids from public,anon,authenticated;
grant select on public.db_centroids to anon,authenticated;
create policy aggregate_only on public.db_centroids for select to anon,authenticated using(true);
create schema if not exists derma_private;
revoke all on schema derma_private from public,anon,authenticated;
create function derma_private.refit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(180410);
 delete from public.db_centroids;
 insert into public.db_centroids(label,center)
 select label,array[round(avg(features[1]),1),round(avg(features[2]),1),
 round(avg(features[3]),1),round(avg(features[4]),1),
 round(avg(features[5]),1),round(avg(features[6]),1)]
 from public.db_contributions group by label having count(*)>=10;
 return null;
end $$;
revoke all on function derma_private.refit() from public,anon,authenticated;
create trigger refit_centers after insert or delete on public.db_contributions
 for each statement execute function derma_private.refit();

