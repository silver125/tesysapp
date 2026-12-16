-- The app already subscribes to this table and re-reads it under the user's policies.
do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
    and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime'
      and schemaname='public' and tablename='representatives') then
    alter publication supabase_realtime add table public.representatives;
  end if;
end;
$$;
