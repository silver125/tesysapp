-- A closed invitation is not a deleted interest or a cancelled registration.
alter table public.leads add column invitation_closed_at timestamptz;

create function private.check_invitation_step() returns trigger
language plpgsql security definer set search_path='' set timezone='UTC' as $$
begin
  if new.connection_status not in ('approved','requested') then return new; end if;
  if old.invitation_closed_at is not null or
     (old.connection_status='requested' and old.connection_requested_at + interval '7 days' <= now()) then
    raise exception 'Convite encerrado.';
  end if;
  if new.connection_status='requested' then
    perform pg_advisory_xact_lock(hashtextextended(new.company_id::text || new.doctor_id::text,0));
    if exists(select 1 from public.leads l where l.company_id=new.company_id and l.doctor_id=new.doctor_id
      and l.id<>new.id and greatest(l.connection_requested_at,l.connection_approved_at)+interval '1 month'>now())
    or exists(select 1 from public.contact_renewals r where r.company_id=new.company_id
      and r.doctor_id=new.doctor_id and r.expires_at>now()) then
      raise exception 'Já existe um convite ou contato neste mês.';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.check_invitation_step() from public,anon,authenticated;
create trigger check_invitation_step before update of connection_status on public.leads
for each row execute function private.check_invitation_step();

create function private.check_renewal_reply() returns trigger
language plpgsql set search_path='' set timezone='UTC' as $$
begin
  if old.invitation_id=new.invitation_id and old.decision='requested' and old.requested_at+interval '7 days'<=now() then
    raise exception 'Convite encerrado.';
  end if;
  return new;
end;
$$;
create trigger check_renewal_reply before update of decision on public.contact_renewals
for each row execute function private.check_renewal_reply();

create function private.close_invitation(p_id uuid,p_renewal boolean) returns void
language plpgsql security definer set search_path='' set timezone='UTC' as $$
begin
  if p_renewal then
    update public.contact_renewals set decision='declined'
    where invitation_id=p_id and company_id=auth.uid() and decision='requested'
      and expires_at>now() and requested_at+interval '7 days'>now();
  else
    update public.leads set invitation_closed_at=now(),connection_status='none'
    where id=p_id and auth.uid() in (company_id,doctor_id) and connection_status='requested'
      and invitation_closed_at is null and connection_requested_at+interval '7 days'>now();
  end if;
  if not found then raise exception 'Convite indisponível. Atualize seus contatos.'; end if;
end;
$$;
revoke all on function private.close_invitation(uuid,boolean) from public,anon;
grant execute on function private.close_invitation(uuid,boolean) to authenticated;
create function public.close_invitation(p_id uuid,p_renewal boolean) returns void
language sql security invoker set search_path='' as $$ select private.close_invitation(p_id,p_renewal); $$;
revoke all on function public.close_invitation(uuid,boolean) from public,anon;
grant execute on function public.close_invitation(uuid,boolean) to authenticated;
notify pgrst,'reload schema';

alter table private.lead_contact_consents drop constraint lead_contact_consents_version_check,
  add constraint lead_contact_consents_version_check check (version in ('product-contact-v1','contact-v1'));
create function private.authorize_contact(p_id uuid,p_company uuid) returns void
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare l public.leads; phone text;
begin
  select * into l from public.leads where id=p_id and doctor_id=auth.uid() and company_id=p_company for update;
  if l.id is null or l.status='archived' or l.invitation_closed_at is not null or
     l.created_at+interval '1 month'<=now() or l.connection_status in ('approved','requested') then
    raise exception 'Confira o pedido em Contatos antes de continuar.';
  end if;
  if l.contact_consent_at is not null then return; end if;
  select regexp_replace(whatsapp,'[^0-9]','','g') into phone from public.profiles where id=l.doctor_id and role='medico';
  if coalesce(length(phone),0) not between 10 and 15 then raise exception 'Cadastre um WhatsApp válido.'; end if;
  insert into private.lead_contact_consents(lead_id,doctor_id,company_id,whatsapp,version)
    values(l.id,l.doctor_id,l.company_id,phone,'contact-v1');
  update public.leads set contact_consent_at=now(),contact_consent_version='contact-v1' where id=l.id;
end;
$$;
revoke all on function private.authorize_contact(uuid,uuid) from public,anon;
grant execute on function private.authorize_contact(uuid,uuid) to authenticated;
create function public.authorize_contact(p_id uuid,p_company uuid) returns void
language sql security invoker set search_path='' as $$ select private.authorize_contact(p_id,p_company); $$;
revoke all on function public.authorize_contact(uuid,uuid) from public,anon;
grant execute on function public.authorize_contact(uuid,uuid) to authenticated;
