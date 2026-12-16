import { useState } from 'react';
import { Check, CheckCircle, Clock, EnvelopeSimple, Handshake, Heart, LockKey, PaperPlaneTilt, ShieldCheck, X } from '@phosphor-icons/react';
import type { Lead } from '../types';
import { expiresAt, invitationDeadline } from '../lib/contactCycle';
import { useAuth } from '../context/useAuth';
import './connectionSteps.css';

export function ConnectionTabs({company=false,leads,value,change}:{
  company?:boolean; leads: Lead[]; value:string; change:(key:string)=>void;
}) {
  const wait = {key:'none',label:company?'Novos':'Aguardando',icon:company?Heart:Clock};
  const ask = {key:'requested',label:company?'Aguardando':'Convites',icon:company?Clock:EnvelopeSimple};
  const tabs = [...(company?[wait,ask]:[ask,wait]),{key:'approved',label:'Conectados',icon:Handshake}];
  return <div className="cx-tabs" role="group" aria-label="Etapa da conexão">
    {tabs.map(({key,label,icon:Icon})=><button type="button" key={key} aria-pressed={value===key}
      onClick={()=>change(value===key?'all':key)}>
      <span><Icon aria-hidden size={21} weight="duotone"/>{leads.filter(l=>(l.connectionStatus??'none')===key).length}</span>
      {label}
    </button>)}
  </div>;
}

const stamp = (t:number) => new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
export function ConnectionSteps({lead,company=false}:{lead:Lead;company?:boolean}) {
  const renewal = lead.renewalExpiresAt;
  const direct = Boolean(lead.contactConsentAt);
  const done = lead.connectionStatus==='approved';
  const pending = lead.connectionStatus==='requested';
  const step = done?2:pending || direct?1:0;
  const labels = renewal ? ['Renovação','Convite enviado','Conexão'] :
    direct ? ['Pedido','Autorização','Conexão'] : ['Interesse','Convite','Conexão'];
  const icons = [Heart,direct?ShieldCheck:PaperPlaneTilt,Handshake];
  const until = renewal ? Date.parse(renewal) : expiresAt(Date.parse(lead.connectionApprovedAt || lead.createdAt));
  const title = done ? 'Conectado' : pending ? (company?'Aguardando o médico':'Falta sua autorização')
    : !company ? 'Aguardando a empresa' : direct ? 'Contato autorizado pelo médico' : 'Novo interesse';
  const detail = done ? 'Acesso ao WhatsApp até '+stamp(until)
    : pending ? (company?'Prazo para resposta até ':'Responda até ')+stamp(invitationDeadline(lead))
    : direct ? (company?'Aceite para abrir a conversa.':'Você já autorizou o contato por WhatsApp.')
    : company?'Envie um convite para pedir acesso ao WhatsApp.':'Seu WhatsApp continua privado.';
  const Status = done?CheckCircle:pending&&!company?LockKey:company&&!pending?EnvelopeSimple:Clock;
  return <div className="cx-track" data-tone={done?'done':company===pending?'wait':'action'}>
    {lead.relatedInterests?.length && <details className="cx-related"><summary>Outros interesses ({lead.relatedInterests.length})</summary>
      {lead.relatedInterests.map((item,i)=><div key={i}>{item.name}</div>)}</details>}
    <ol aria-label="Progresso da conexão">
      {labels.map((label,i)=>{
        const Icon = i<step?Check:icons[i];
        return <li key={label} data-state={i<step?'past':i===step?'now':'next'} aria-current={i===step?'step':undefined}>
          <span><Icon aria-hidden size={17} weight="bold"/></span>{label}
        </li>;
      })}
    </ol>
    <div className="cx-status"><Status size={22} weight="duotone" aria-hidden/><div><strong>{title}</strong><div>{detail}</div></div></div>
  </div>;
}

export function CloseInvitation({lead,company=false,refresh}:{lead:Lead;company?:boolean;refresh?:()=>Promise<void>}) {
  const {closeInvitation}=useAuth();
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function close(){
    setBusy(true);
    try {await closeInvitation(lead.id,Boolean(lead.renewalExpiresAt));await refresh?.();}
    catch(e){setError(e instanceof Error?e.message:'Não foi possível encerrar o convite.');}
    finally{setBusy(false);}
  }
  return <div className="cx-close">
    {!confirm?<button type="button" onClick={()=>setConfirm(true)}><X size={16}/>{company?'Cancelar convite':'Agora não'}</button>:
      <><div>{company?'Cancelar este convite?':'Recusar este convite sem compartilhar seu WhatsApp?'}</div>
      <button type="button" disabled={busy} onClick={()=>void close()}>{company?'Sim, cancelar':'Recusar convite'}</button>
      <button type="button" disabled={busy} onClick={()=>setConfirm(false)}>Voltar</button></>}
    {error&&<div role="alert">{error}</div>}
  </div>;
}
