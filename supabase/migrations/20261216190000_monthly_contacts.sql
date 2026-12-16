-- A single replaceable invitation per pair. Historic leads and event attendance stay intact.
create table public.contact_renewals (
  company_id uuid references public.profiles(id) on delete cascade,
  doctor_id uuid references public.profiles(id) on delete cascade,
  invitation_id uuid not null unique default gen_random_uuid(),
  requested_at timestamptz not null,
  expires_at timestamptz not null,
  decision text not null check (decision in ('requested','approved','declined')),
  phone text,
  primary key (company_id,doctor_id),
  check ((decision='approved') = (phone is not null))
);
create index contact_renewals_doctor on public.contact_renewals(doctor_id);
alter table public.contact_renewals enable row level security;
revoke all on public.contact_renewals from public,anon,authenticated;
grant select on public.contact_renewals to authenticated;
create policy own_active_renewals on public.contact_renewals for select to authenticated
 using (expires_at > now() and ((select auth.uid()) = company_id or (select auth.uid()) = doctor_id));

create schema if not exists private;
create function private.monthly_contact(p_id uuid, p_action text)
returns void language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
  actor uuid := auth.uid();
  target uuid;
  phone_value text;
  stamp timestamptz := now();
begin
  if actor is null then raise exception 'Entre novamente.'; end if;
  if p_action='request' then
    select l.doctor_id into target from public.leads l
      join public.profiles c on c.id=l.company_id and c.role='empresa'
      join public.profiles d on d.id=l.doctor_id and d.role='medico'
      where l.id=p_id and l.company_id=actor and l.status is distinct from 'archived';
    if target is null then raise exception 'Contato indisponível.'; end if;
    if exists (select 1 from public.leads l where l.company_id=actor and l.doctor_id=target
      and greatest(l.created_at,l.connection_requested_at,l.connection_approved_at) + interval '1 month' > stamp)
    then raise exception 'Aguarde um mês desde o último contato.'; end if;
    insert into public.contact_renewals as r(company_id,doctor_id,requested_at,expires_at,decision)
      values(actor,target,stamp,stamp+interval '1 month','requested')
      on conflict(company_id,doctor_id) do update set
        invitation_id=excluded.invitation_id, requested_at=stamp, expires_at=excluded.expires_at,
        decision='requested', phone=null
      where r.expires_at <= stamp;
    if not found then raise exception 'Já existe um pedido neste ciclo.'; end if;
  elsif p_action in ('approved','declined') then
    if p_action='approved' then
      select regexp_replace(whatsapp,'[^0-9]','','g') into phone_value
        from public.profiles where id=actor and role='medico';
      if coalesce(length(phone_value),0) not between 10 and 15 then raise exception 'Cadastre um WhatsApp válido.'; end if;
    end if;
    update public.contact_renewals set decision=p_action,phone=phone_value
      where doctor_id=actor and invitation_id=p_id and decision='requested' and expires_at>stamp;
    if not found then raise exception 'Este pedido expirou ou já foi respondido.'; end if;
  else raise exception 'Ação inválida.';
  end if;
end;
$$;
revoke execute on function private.monthly_contact(uuid,text) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.monthly_contact(uuid,text) to authenticated;
create function public.monthly_contact(p_id uuid,p_action text) returns void
language sql security invoker set search_path='' as $$ select private.monthly_contact(p_id,p_action); $$;
revoke execute on function public.monthly_contact(uuid,text) from public,anon;
grant execute on function public.monthly_contact(uuid,text) to authenticated;
