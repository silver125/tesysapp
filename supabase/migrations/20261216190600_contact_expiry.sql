-- Deploy after company clients switch to company_contact_rows.
alter policy "Companies read own leads" on public.leads using (
  company_id=(select auth.uid()) and (doctor_whatsapp is null or
    (connection_status='approved' and status is distinct from 'archived'
      and (coalesce(connection_approved_at,created_at) at time zone 'UTC')+interval '1 month' > (now() at time zone 'UTC')))
);
-- Doctor metadata required by the inbox is already on the lead.
drop policy if exists "Companies read doctors from own leads" on public.profiles;

-- Prevent idempotent product acceptance from returning an expired contact.
create or replace function private.accept_product_contact(p_lead_id uuid)
returns jsonb language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare l public.leads; c private.lead_contact_consents;
begin
  select * into l from public.leads where id=p_lead_id and company_id=auth.uid() for update;
  if l.id is null or not exists (select 1 from public.profiles where id=auth.uid() and role='empresa') then
    raise exception 'Contato não encontrado ou sem permissão.';
  end if;
  if l.status='archived' or coalesce(l.connection_approved_at,l.contact_consent_at,l.created_at)+interval '1 month'<=now() then
    raise exception 'Contato expirado. Solicite uma renovação.';
  end if;
  select * into c from private.lead_contact_consents where lead_id=l.id and doctor_id=l.doctor_id and company_id=l.company_id;
  if c.lead_id is null then raise exception 'Este interesse ainda precisa da autorização do médico.'; end if;
  if l.connection_status is distinct from 'approved' then
    update public.leads set connection_status='approved',connection_approved_at=now(),doctor_whatsapp=c.whatsapp
      where id=l.id returning * into l;
    update public.profiles set points=points+50 where id=l.doctor_id;
  end if;
  return to_jsonb(l);
end;
$$;
