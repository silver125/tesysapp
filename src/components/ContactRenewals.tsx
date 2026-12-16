import { useState } from 'react';
import type { useContactCycle } from '../hooks/useContactCycle';
import { normalized } from '../lib/segments';

type Cycle = ReturnType<typeof useContactCycle>;
export function CycleError({cycle}: {cycle: Cycle}) {
  if (!cycle.error) return null;
  return <p role="alert">{cycle.error} <button className="experience-text-button" onClick={()=>void cycle.refresh()}>Atualizar</button></p>;
}

export default function ContactRenewals({cycle}: {cycle: Cycle}) {
  const [query,setQuery] = useState('');
  const [confirm,setConfirm] = useState('');
  const [notice,setNotice] = useState('');
  const matches = cycle.available.filter(l=>normalized(l.doctorName+' '+l.doctorSpecialty).includes(normalized(query)));
  return <>
    <CycleError cycle={cycle}/>
    {notice && !cycle.error && <p role="status">{notice}</p>}
    {cycle.available.length > 0 && <details className="experience-details library-page" style={{marginBottom:16}}>
      <summary>Renovar contatos ({cycle.available.length})</summary>
      <p>Um pedido por médico a cada mês. O médico decide se quer compartilhar o WhatsApp novamente.</p>
      <input type="search" aria-label="Buscar para renovar" placeholder="Nome ou especialidade" value={query} onChange={e=>setQuery(e.target.value)}/>
      {!matches.length && <p>Nenhum médico encontrado.</p>}
      {matches.map(l=><article key={l.id}>
        <strong>{l.doctorName}</strong>
        <p>{l.doctorSpecialty}</p>
        {confirm===l.id ? <>
          <p>Enviar um novo pedido de contato para {l.doctorName}?</p>
          <button className="experience-primary" disabled={cycle.busy} onClick={async()=>{
            setNotice('');
            if (await cycle.act(l.id,'request')) setNotice('Pedido enviado. Aguarde a resposta do médico.');
            setConfirm('');
          }}>Confirmar envio</button>
          <button className="experience-text-button" disabled={cycle.busy} onClick={()=>setConfirm('')}>Cancelar</button>
        </> : <button className="experience-text-button" onClick={()=>setConfirm(l.id)}>Solicitar renovação</button>}
      </article>)}
    </details>}
  </>;
}
