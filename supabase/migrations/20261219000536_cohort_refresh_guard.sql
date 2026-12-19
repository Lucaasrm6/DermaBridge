create or replace function derma_private.refit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(180410);
 delete from public.db_centroids where label between 0 and 3;
 insert into public.db_centroids(label,center)
 select label,array[round(avg(features[1]),1),round(avg(features[2]),1),
 round(avg(features[3]),1),round(avg(features[4]),1),
 round(avg(features[5]),1),round(avg(features[6]),1)]
 from public.db_contributions group by label having count(*)>=10;
 return null;
end $$;
revoke all on function derma_private.refit() from public,anon,authenticated;
drop trigger refit_centers on public.db_contributions;
create trigger refit_centers after insert or delete on public.db_contributions
 for each row execute function derma_private.refit();


