-- Logo lookup uses the caller's existing profile policy.
create or replace function public.get_company_branding(company_ids uuid[])
returns table(id uuid, avatar_url text)
language sql stable security invoker set search_path='' as $$
  select p.id, nullif(btrim(p.avatar_url),'') from public.profiles p
  where p.id=any(company_ids) and p.role in ('empresa','company');
$$;
revoke all on function public.get_company_branding(uuid[]) from public,anon;
grant execute on function public.get_company_branding(uuid[]) to authenticated;

notify pgrst,'reload schema';
