import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('event capacity, monthly expiry and company isolation', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const [company,doctor,other,event] = [1,2,3,4].map(n=>'00000000-0000-0000-0000-00000000000'+n);
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth; create schema private;
    create function auth.uid() returns uuid language sql as $$ select current_setting('test.actor')::uuid $$;
    create table profiles(id uuid primary key,role text,avatar_url text,points int);
    create table events(id uuid primary key,company_id uuid,max_participants int,registered_count int);
    create table leads(id uuid,company_id uuid,doctor_id uuid,status text,created_at timestamptz,
      connection_requested_at timestamptz,connection_approved_at timestamptz,connection_status text,
      contact_consent_at timestamptz,doctor_whatsapp text,item_id uuid,item_type text,intent text);
    create table private.lead_contact_consents(lead_id uuid,doctor_id uuid,company_id uuid,whatsapp text);
    alter table leads enable row level security;
    create policy "Companies read own leads" on leads for select to authenticated using (company_id=auth.uid());
    grant select on profiles,leads to authenticated;
    grant usage on schema private,auth to authenticated;
    insert into profiles values ('${company}','empresa','logo',0),('${doctor}','medico','private',0);
    insert into events values ('${event}','${company}',1,1);
    insert into leads(company_id,doctor_id,created_at,connection_status,doctor_whatsapp) values
      ('${company}','${doctor}',now()-interval '2 months','approved','old'),
      ('${company}','${doctor}',now(),'approved','current'),
      ('${other}','${doctor}',now(),'approved','foreign');
  `);
  for (const file of ['20261216190500_backend_consistency','20261216190600_contact_expiry']) {
    await db.exec(readFileSync(new URL('../supabase/migrations/'+file+'.sql',import.meta.url),'utf8'));
  }
  await assert.rejects(db.exec(`insert into leads(company_id,doctor_id,item_id,item_type,intent)
    values ('${company}','${doctor}','${event}','event','event_interest')`), /esgotado/);
  await assert.rejects(db.exec("update leads set connection_status='requested' where doctor_whatsapp='old'"),/expirado/);
  await db.exec(`set test.actor='${company}'; set role authenticated;`);
  const phones = async source => (await db.query('select doctor_whatsapp from '+source+' order by created_at')).rows.map(r=>r.doctor_whatsapp);
  assert.deepEqual(await phones('company_contact_rows()'),[null,'current']);
  assert.deepEqual(await phones('leads'),['current']);
  assert.deepEqual((await db.query(`select avatar_url from get_company_branding(array['${company}','${doctor}']::uuid[])`)).rows,[{avatar_url:'logo'}]);
  await assert.rejects(db.query('select email_digest_ready()'),/permission denied/);
});
