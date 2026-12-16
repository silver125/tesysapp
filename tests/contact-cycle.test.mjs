import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../src/lib/contactCycle.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const {contactCycle,expiresAt}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
const now=Date.parse('2026-12-16T12:00:00Z');
const old={companyId:'A',doctorId:'B',createdAt:'2026-09-20'};
test('month end is clamped, including leap year',()=>{
  assert.equal(expiresAt(Date.parse('2024-01-31')),Date.parse('2024-02-29'));
  assert.equal(expiresAt(Date.parse('2026-01-31')),Date.parse('2026-02-28'));
});
test('one renewal per company and doctor, no old contacts in active list',()=>{
 const result=contactCycle([old,old,{...old,doctorId:'C'},{...old,companyId:'B'}],now);
 assert.equal(result.expired.length,3);assert.equal(result.active.length,0);
});
test('recent approval blocks renewal until the exact anniversary',()=>{
 const lead={...old,connectionApprovedAt:'2026-11-16T12:00:00Z'};
 assert.deepEqual(contactCycle([old,lead],now-1),{active:[lead],expired:[]});
 assert.deepEqual(contactCycle([old,lead],now),{active:[],expired:[lead]});
});
test('archived contacts stay out of active and renewal lists',()=>{
 const recent={...old,createdAt:'2026-12-15',archived:true};
 assert.deepEqual(contactCycle([old,recent],now),{active:[],expired:[]});
});
test('closed and seven-day requests leave no pending row before monthly renewal',()=>{
 const pending={...old,createdAt:'2026-12-08',connectionStatus:'requested',connectionRequestedAt:'2026-12-09T12:00:00Z'};
 assert.deepEqual(contactCycle([pending],now-1).active,[pending]);
 assert.deepEqual(contactCycle([pending],now),{active:[],expired:[]});
 assert.deepEqual(contactCycle([{...pending,invitationClosedAt:'2026-12-10'}],now-1),{active:[],expired:[]});
 assert.equal(contactCycle([pending],Date.parse('2027-01-09T12:00:00Z')).expired.length,1);
});
test('group only ordinary interests without transferring permission or losing a contact', async()=>{
 const {groupInterests}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));
 const items=[{...old,id:'a',itemName:'Evento'},{...old,id:'b',itemName:'Workshop'},
   {...old,id:'c',contactConsentAt:'2026-12-10'},{...old,id:'d',connectionStatus:'approved'}];
 const grouped=groupInterests(items);
 assert.deepEqual(grouped.map(i=>i.id),['a','c','d']);
 assert.equal(grouped[0].relatedInterests[0].name,'Workshop');
 assert.equal(items[0].relatedInterests,undefined);
});
