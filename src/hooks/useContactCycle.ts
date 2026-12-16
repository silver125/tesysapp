import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { contactCycle, invitationDeadline, expiresAt, lastContact, groupInterests } from '../lib/contactCycle';
import type { Lead } from '../types';

type Renewal = {
  invitation_id: string; company_id: string; doctor_id: string; decision: 'approved'|'declined'|'requested';
  requested_at: string; expires_at: string; phone?: string;
};
export function useContactCycle(leads: Lead[], id?: string) {
  const [now,setNow] = useState(Date.now);
  const [rows,setRows] = useState<Renewal[]>([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const sequence = useRef({ version: 0 }).current;
  const refresh = useCallback(async () => {
    setNow(Date.now());
    if (!id || !isSupabaseConfigured) return;
    const version = ++sequence.version;
    const result = await supabase.from('contact_renewals').select('*');
    if (version !== sequence.version) return;
    if (result.error) { setError('Não foi possível atualizar as renovações.'); return; }
    setRows(result.data as Renewal[]);
    setError('');
  },[id,sequence]);
  useEffect(()=>{
    const update = () => { if (!document.hidden) void refresh(); };
    update();
    const timer = setInterval(update,60000);
    window.addEventListener('focus',update);
    return ()=>{ sequence.version++; clearInterval(timer); window.removeEventListener('focus',update); };
  },[refresh,sequence]);

  async function act(key: string, action: 'request'|'approved'|'declined') {
    if (busy) return false;
    setBusy(true);
    try {
      const {error} = await supabase.rpc('monthly_contact',{p_id:key,p_action:action});
      await refresh();
      if (error) setError(error.message);
      return !error;
    } catch {
      setError('Não foi possível confirmar a operação. Atualize os contatos.');
      return false;
    } finally {setBusy(false);}
  }
  const {active,expired} = contactCycle(leads,now);
  const live = rows.filter(r=>Date.parse(r.expires_at)>now && (r.company_id===id || r.doctor_id===id));
  const renewal = (l: Lead) => live.find(r=>r.company_id===l.companyId && r.doctor_id===l.doctorId);
  const available = expired.filter(l=>!renewal(l));
  const renewed: Lead[] = [];
  for (const r of live) {
    const source = leads.find(l=>!l.archived && renewal(l)===r);
    if (!source || r.decision==='declined') continue;
    renewed.push({
      id:r.invitation_id, companyId:source.companyId, companyName:source.companyName,
      doctorId:source.doctorId, doctorName:source.doctorName, doctorSpecialty:source.doctorSpecialty,
      doctorAvatarUrl:source.doctorAvatarUrl, itemType:'company', itemName:'Renovação de contato',
      intent:'representative_contact', createdAt:r.requested_at, connectionStatus:r.decision,
      doctorWhatsapp:r.decision==='approved' ? r.phone : undefined, renewalExpiresAt:r.expires_at,
    });
  }
  // One ordinary invitation per pair. Keep explicit permissions separate.
  const pair = (l:Lead)=>l.companyId+':'+l.doctorId;
  const reserved = new Set([...leads.filter(l=>l.invitationClosedAt || l.connectionRequestedAt || l.connectionApprovedAt)
    .filter(l=>expiresAt(lastContact(l))>now).map(pair), ...live.map(r=>r.company_id+':'+r.doctor_id)]);
  const visible = active.filter(l=>l.contactConsentAt || l.connectionStatus==='requested' ||
    l.connectionStatus==='approved' || !reserved.has(pair(l)));
  const valid = renewed.filter(l=>l.connectionStatus!=='requested'||now<invitationDeadline(l));
  return {active:[...valid,...groupInterests(visible)],available,act,busy,error,refresh};
}
