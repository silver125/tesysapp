import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';

test('invitation actions require ownership, respect deadlines and preserve registration',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  const [company,doctor,stranger,first,second,third]=[1,2,3,4,5,6].map(n=>'00000000-0000-0000-0000-00000000000'+n);
  await db.exec(`create role authenticated;create role anon;create schema auth;create schema private;
    grant usage on schema auth,private to authenticated;
    create function auth.uid() returns uuid language sql as $$select current_setting('test.actor')::uuid$$;
    create table profiles(id uuid primary key,role text,whatsapp text);
    create table leads(id uuid primary key,company_id uuid,doctor_id uuid,status text,created_at timestamptz default now(),
      connection_status text default 'none',connection_requested_at timestamptz,connection_approved_at timestamptz,
      contact_consent_at timestamptz,contact_consent_version text, doctor_whatsapp text);
    create table private.lead_contact_consents(lead_id uuid primary key,doctor_id uuid,company_id uuid,whatsapp text,
      version text check(version='product-contact-v1'));
    insert into profiles values ('${doctor}','medico','11900000000'),('${company}','empresa',null);
    insert into leads(id,company_id,doctor_id) values ('${first}','${company}','${doctor}'),
      ('${second}','${company}','${doctor}'),('${third}','${company}','${doctor}');`);
  for (const file of ['20261216190000_monthly_contacts','20261216194500_invitation_steps'])
    await db.exec(readFileSync(new URL('../supabase/migrations/'+file+'.sql',import.meta.url),'utf8'));
  const login=id=>db.exec(`set role authenticated;set test.actor='${id}'`);
  const request=id=>db.query("update leads set connection_status='requested',connection_requested_at=now() where id=$1",[id]);
  const close=(id,renewal=false)=>db.query("select close_invitation($1,$2)",[id,renewal]);
  const authorize=()=>db.query("select authorize_contact($1,$2)",[third,company]);
  await request(first);
  await assert.rejects(request(second),/convite ou contato/);
  await login(stranger);
  await assert.rejects(close(first),/indisponível/);
  await assert.rejects(authorize(),/Confira/);
  await login(doctor);
  await close(first);
  await assert.rejects(close(first),/indisponível/);
  await authorize();
  await authorize();
  await db.exec('reset role');
  assert.equal((await db.query('select * from leads')).rows.length,3);
  assert.equal((await db.query('select * from private.lead_contact_consents')).rows.length,1);
  assert.equal((await db.query('select doctor_whatsapp from leads where id=$1',[third])).rows[0].doctor_whatsapp,null);
  await assert.rejects(request(first),/encerrado/);
  await db.exec(`update leads set connection_requested_at=now()-interval '2 months' where id='${first}'`);
  await request(second);
  await login(company);
  await close(second);
  await db.exec(`reset role;update leads set connection_requested_at=now()-interval '2 months',created_at=now()-interval '2 months';
    update leads set contact_consent_at=null;
    insert into contact_renewals(company_id,doctor_id,requested_at,expires_at,decision)
      values('${company}','${doctor}',now()-interval '8 days',now()+interval '20 days','requested');`);
  const id=(await db.query('select invitation_id from contact_renewals')).rows[0].invitation_id;
  await login(doctor);
  await assert.rejects(db.query("select monthly_contact($1,'approved')",[id]),/encerrado/);
  await db.exec("reset role;update contact_renewals set requested_at=now()");
  await login(company);await close(id,true);
});
