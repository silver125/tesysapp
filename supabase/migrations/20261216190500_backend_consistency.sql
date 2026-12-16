-- Logo lookup uses the caller's existing profile policy.
create or replace function public.get_company_branding(company_ids uuid[])
returns table(id uuid, avatar_url text)
language sql stable security invoker set search_path='' as $$
  select p.id, nullif(btrim(p.avatar_url),'') from public.profiles p
  where p.id=any(company_ids) and p.role in ('empresa','company');
$$;
revoke all on function public.get_company_branding(uuid[]) from public,anon;
grant execute on function public.get_company_branding(uuid[]) to authenticated;

-- Read-only readiness check. No reservation or email delivery.
create or replace function public.email_digest_ready() returns boolean
language sql stable security invoker set search_path='' as $$
  select current_user='service_role'
    and has_function_privilege(current_user,'public.claim_doctor_email_digest()','execute')
    and has_function_privilege(current_user,'public.finish_doctor_email_digest(uuid,text)','execute');
$$;
revoke all on function public.email_digest_ready() from public,anon,authenticated;
grant execute on function public.email_digest_ready() to service_role;

-- Serialize contenders for the last seat before the existing AFTER trigger counts them.
create or replace function private.check_event_interest() returns trigger
language plpgsql security definer set search_path='' as $$
declare e public.events;
begin
  if new.item_type='event' or new.intent='event_interest' then
    if new.item_type is distinct from 'event' or new.intent is distinct from 'event_interest' then
      raise exception 'Tipo de interesse inválido.';
    end if;
    select * into e from public.events where id=new.item_id and company_id=new.company_id for update;
    if not found then raise exception 'Evento não encontrado.'; end if;
    if e.max_participants>0 and e.registered_count>=e.max_participants and not exists (
      select 1 from public.leads where item_id=e.id and doctor_id=new.doctor_id and item_type='event' and intent='event_interest'
    ) then raise exception 'Evento esgotado.'; end if;
  end if;
  return new;
end;
$$;
revoke all on function private.check_event_interest() from public,anon,authenticated;
create trigger check_event_interest before insert on public.leads
for each row execute function private.check_event_interest();

create or replace function private.check_event_capacity() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.max_participants>0 and new.max_participants < new.registered_count then
    raise exception 'Vagas insuficientes para os inscritos.';
  end if;
  return new;
end;
$$;
create trigger check_event_capacity before update of max_participants,registered_count on public.events
for each row execute function private.check_event_capacity();

-- No stale authorization can be reactivated through the legacy contact actions.
create or replace function private.guard_contact_change() returns trigger
language plpgsql security invoker set search_path='' set timezone='UTC' as $$
begin
  if new.connection_status in ('requested','approved') and
    (old.status='archived' or greatest(old.created_at,old.connection_requested_at,old.connection_approved_at)
      +interval '1 month' <= now()) then
    raise exception 'Contato expirado. Solicite uma renovação.';
  end if;
  return new;
end;
$$;
create trigger guard_contact_change before update of connection_status on public.leads
for each row execute function private.guard_contact_change();

-- Return the company's own history with expired phone numbers removed.
create or replace function private.company_contact_rows() returns setof public.leads
language plpgsql stable security definer set search_path='' set timezone='UTC' as $$
declare actor uuid:=auth.uid(); l public.leads;
begin
  if actor is null or not exists(select 1 from public.profiles where id=actor and role in ('empresa','company')) then
    raise exception 'Entre com o perfil da empresa.';
  end if;
  for l in select * from public.leads where company_id=actor order by created_at desc loop
    if l.connection_status is distinct from 'approved' or l.status='archived'
       or coalesce(l.connection_approved_at,l.created_at)+interval '1 month'<=now() then
      l.doctor_whatsapp:=null;
    end if;
    return next l;
  end loop;
end;
$$;
revoke all on function private.company_contact_rows() from public,anon;
grant execute on function private.company_contact_rows() to authenticated;
create or replace function public.company_contact_rows() returns setof public.leads
language sql stable security invoker set search_path='' as $$ select * from private.company_contact_rows(); $$;
revoke all on function public.company_contact_rows() from public,anon;
grant execute on function public.company_contact_rows() to authenticated;
notify pgrst,'reload schema';
