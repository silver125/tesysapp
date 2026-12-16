import { lastContact } from '../lib/contactCycle';
import { catalogPhoto } from '../lib/catalogPhoto';
import { useState } from 'react';
import { WhatsappLogo, MagnifyingGlass } from '@phosphor-icons/react';
import { normalized } from '../lib/segments';
import { buildWhatsappLink } from '../lib/uiHelpers';
import { Sheet } from './market';
import type { Lead, Representative, Product, Course, Event } from '../types';
import type { ConnectionFeedback } from '../lib/connectionFeedback';
import { supabase } from '../lib/supabase';
import './connectionHistory.css';

type Props = {
  logos: Record<string, string>;
  catalog: (Product | Course | Event)[];
  representatives: Representative[];
  pending: Lead[];
  renderRequest: (lead: Lead) => React.ReactNode;
  showRequests: boolean;
  leads: Lead[]; feedback: ConnectionFeedback[]; loading: boolean; error: string; onReload: () => void; onOpen: (company: string) => void };
export default function ConnectionHistory({logos,catalog,representatives,pending,renderRequest,showRequests,leads,feedback,loading,error,onReload,onOpen}: Props) {
  const [query,setQuery]=useState('');
  const [expanded,setExpanded]=useState(false);
  const [editing,setEditing]=useState<string | null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [saveError,setSaveError]=useState('');
  const [filter, setFilter] = useState(showRequests ? 'requested' : 'all');
  const requests = new Set(pending.map(lead => lead.id));
  const reps = new Map(representatives.map(rep => [rep.id, rep]));
  const items = new Map(catalog.map(item => [item.id, item]));
  const rows = leads.map(lead => {
    const candidate = lead.intent === 'representative_contact' && lead.itemId ? reps.get(lead.itemId) : undefined;
    const rep = candidate?.companyId === lead.companyId ? candidate : undefined;
    const approved = lead.connectionStatus === 'approved';
    const stage = requests.has(lead.id) ? 'requested' : approved ? 'approved' : 'interest';
    const item = lead.itemId && lead.itemType !== 'company' ? items.get(lead.itemId) : undefined;
    const photo = rep?.photoUrl || (item?.companyId === lead.companyId ? catalogPhoto(item) : logos[lead.companyId]);
    return { lead, rep, stage, photo, link: approved ? buildWhatsappLink(rep?.whatsapp) : '' };
  });
  const stages = [['all','Todos'], ['requested','Pedidos'], ['approved','Conectados'], ['interest','Interesses']];
  const tokens = normalized(query).split(/\s+/);
  const filtered = rows.filter(({ lead, rep, stage }) => {
    const text = normalized([lead.companyName, lead.itemName, rep?.name].join(' '));
    return (filter === 'all' || filter === stage) && tokens.every(token => text.includes(token));
  }).sort((a,b) => Number(b.stage === 'requested') - Number(a.stage === 'requested')
    || lastContact(b.lead) - lastContact(a.lead));
  const companies = new Set<string>();
  const compact = filtered.filter(row => {
    if (row.stage === 'requested') return true;
    if (companies.has(row.lead.companyId)) return false;
    companies.add(row.lead.companyId);
    return true;
  }).slice(0,6);
  const selected = leads.find(lead => lead.id === editing);
  const current = feedback.find(item => item.lead_id === editing);
  async function save(lead: Lead, received: boolean, useful: boolean | null) {
    if(busy)return;
    setBusy(true);setSaveError('');setNotice('');
    try {
      const {error}=await supabase.rpc('save_connection_feedback',{p_lead_id:lead.id,p_received_reply:received,p_useful:useful});
      if(error)throw error;
      setNotice('Avaliação salva. Você pode alterá-la ou removê-la.');setEditing(null);onReload();
    }catch{setSaveError('Não foi possível salvar. Tente novamente.');}finally{setBusy(false);}
  }
  async function remove(id: string) {
    if(busy)return;setBusy(true);setSaveError('');setNotice('');
    try {const {error}=await supabase.rpc('delete_connection_feedback',{p_lead_id:id});if(error)throw error;onReload();setNotice('Avaliação removida.');setEditing(null);}
    catch{setSaveError('Não foi possível remover. Tente novamente.');}finally{setBusy(false);}
  }
  return <section className="experience-panel connection-history" aria-label="Histórico de contatos">
    <label className="contact-search">
      <MagnifyingGlass size={20} aria-hidden="true" />
      <input type="search" aria-label="Buscar nos contatos" placeholder="Empresa, pessoa ou produto" value={query}
        onChange={e => { setQuery(e.target.value); setExpanded(false); }} />
    </label>
    <div className="contact-stages" aria-label="Filtrar contatos">
      {stages.map(([key,label]) => <button key={key} aria-pressed={filter === key}
        onClick={() => { setFilter(key); setExpanded(false); }}>
        {label} <span>{key === 'all' ? rows.length : rows.filter(row => row.stage === key).length}</span>
      </button>)}
    </div>
    {error && <p role="alert">{error} <button onClick={onReload}>Tentar novamente</button></p>}
    {notice && <p role="status">{notice}</p>}
    {!filtered.length && <div className="experience-empty">
      <p>{query ? 'Nenhum contato encontrado.' : filter === 'requested' ? 'Tudo em dia. Você não tem pedidos pendentes.' :
        filter === 'approved' ? 'Nenhuma conexão aprovada no último mês.' : 'Nenhum contato ativo no último mês.'}</p>
      {(query || filter !== 'all') && <button className="experience-text-button" onClick={() => { setFilter('all'); setQuery(''); }}>Ver todos os contatos</button>}
    </div>}
    {(expanded ? filtered : compact).map(({lead, rep, stage, link, photo}) => {
      if (stage === 'requested') return <div className="contact-request" key={lead.id}>{renderRequest(lead)}</div>;
      const rating = feedback.find(f => f.lead_id === lead.id);
      const eligible = !lead.renewalExpiresAt && (stage === 'approved' || lead.intent === 'representative_contact');
      return <article key={lead.id} className="connection-history-row">
        <div className="contact-identity">
          {photo ? <img className="contact-photo" src={photo} alt="" /> : <div className="contact-initial" aria-hidden="true">{lead.companyName.trim().slice(0,2).toUpperCase()}</div>}
          <div>
            <h3>{rep?.name || lead.itemName || lead.companyName}</h3>
            <p>{lead.companyName} · <time dateTime={new Date(lastContact(lead)).toISOString()}>{new Date(lastContact(lead)).toLocaleDateString('pt-BR')}</time></p>
            <small data-stage={stage}>{stage === 'approved' ? 'Conectado' : lead.connectionStatus === 'requested' ? 'Convite fora do catálogo atual' : 'Interesse registrado'}</small>
            {rating && <p>{!rating.received_reply ? 'Ainda sem retorno' : rating.useful ? 'Conversa útil' : 'Conversa não foi útil'}</p>}
          </div>
        </div>
        <div className="connection-history-actions">
          {link ? <a href={link} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={18} /> WhatsApp</a>
            : <button onClick={() => onOpen(lead.companyName)}>Ver representantes</button>}
          {eligible && <button disabled={busy || loading || Boolean(error)} onClick={() => {
            setEditing(lead.id); setNotice(''); setSaveError('');
          }}>{rating ? 'Editar avaliação' : 'Avaliar'}</button>}
        </div>
      </article>;
    })}
    {filtered.length > compact.length && <button className="experience-text-button" onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Mostrar menos' : 'Ver todos (' + filtered.length + ')'}
    </button>}
    <Sheet open={Boolean(selected)} centered label="Avaliar contato" onClose={() => setEditing(null)}>
      {selected && <fieldset className="contact-feedback" disabled={busy}>
        <legend>O contato com {selected.companyName} foi útil?</legend>
        <p>Sua resposta é opcional e privada. A empresa vê apenas resultados agrupados.</p>
        <div className="connection-history-actions">
          <button onClick={() => void save(selected,true,true)}>Sim</button>
          <button onClick={() => void save(selected,true,false)}>Não</button>
          <button onClick={() => void save(selected,false,null)}>Ainda sem retorno</button>
          {current && <button onClick={() => void remove(selected.id)}>Remover avaliação</button>}
        </div>
        {busy && <p role="status">Salvando…</p>}
        {saveError && <p role="alert">{saveError}</p>}
      </fieldset>}
    </Sheet>
  </section>;
}
