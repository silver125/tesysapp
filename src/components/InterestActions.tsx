import { useState } from 'react';
import { Heart, ShieldCheck } from '@phosphor-icons/react';
import type { LeadInput } from '../types';
import { useAuth } from '../context/useAuth';
import { openProfileSettings } from '../lib/profileSettingsEvents';
import { expiresAt, invitationDeadline, lastContact } from '../lib/contactCycle';
import { formatLeadError } from '../lib/leadErrors';
import { ConnectionSteps } from './ConnectionSteps';

export default function InterestActions({input,full=false}:{input:LeadInput;full?:boolean}) {
  const {user,addLead,leads,authorizeContact}=useAuth();
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  const lead=leads.find(l=>l.doctorId===user?.id && l.companyId===input.companyId &&
    l.itemType===input.itemType && (l.itemId||'')===(input.itemId||'') && l.intent===input.intent);
  const closed=lead && (lead.archived || lead.invitationClosedAt || expiresAt(lastContact(lead))<=Date.now() ||
    (lead.connectionStatus==='requested' && invitationDeadline(lead)<=Date.now()));
  const canAsk=!closed && !lead?.contactConsentAt && (!lead || !lead.connectionStatus || lead.connectionStatus==='none');
  async function save(contact:boolean) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const id=lead?.id || (await addLead(input)).leadId;
      if (contact) await authorizeContact(id,input.companyId);
      setConfirm(false);
    } catch(e) {
      setError(formatLeadError(e instanceof Error?e.message:'Não foi possível salvar. Confira seus contatos.'));
    } finally {setBusy(false);}
  }
  if (full && !lead) return <button className="cx-action" disabled>Esgotado</button>;
  return <div className="cx-interest">
    {lead && (closed?<p>Interesse registrado. Ciclo de contato encerrado.</p>:<ConnectionSteps lead={lead}/>)}
    {!lead && !confirm && <button className="cx-action" type="button" disabled={busy} onClick={()=>void save(false)}><Heart size={19}/>Tenho interesse</button>}
    {canAsk && !confirm && <>
      <button className="cx-action cx-secondary" type="button" disabled={busy} onClick={()=>user?.whatsapp?setConfirm(true):openProfileSettings()}>
        <ShieldCheck size={19}/>{user?.whatsapp?'Quero receber contato':'Cadastrar WhatsApp para receber contato'}
      </button>
      {!lead && <p>Demonstrar interesse mantém seu WhatsApp privado.</p>}
    </>}
    {canAsk && confirm && <>
      <p>Autoriza {input.companyName} a receber seu WhatsApp para falar sobre {input.itemName}? O acesso na Tessy dura um mês após o aceite da empresa.</p>
      <button type="button" className="cx-action" disabled={busy} onClick={()=>void save(true)}><ShieldCheck size={19}/>{busy?'Salvando…':'Autorizar contato'}</button>
      <button type="button" className="cx-action cx-secondary" disabled={busy} onClick={()=>setConfirm(false)}>Voltar</button>
    </>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
