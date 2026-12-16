import { ConnectionSteps } from '../ConnectionSteps';
import { useState } from 'react';
import { Users, Plus, ArrowRight, ChatCircleDots, Clock, CheckCircle, WhatsappLogo, Storefront } from '@phosphor-icons/react';
import ActionRow from '../ActionRow';
import { runCompanyContactAction } from '../../lib/companyContactAction';
import type { Course, Event, Lead, Product, User } from '../../types';
import type { ConnectionFilter } from '../../lib/companyConnections';
import './companyOverview.css';

export type CompanyOverviewProps = {
  user: User | null;
  contacts: Lead[];
  interests: Lead[];
  events: Event[];
  products: Product[];
  courses: Course[];
  representativeCount: number;
  locationCount: number;
  onConnections: (filter: ConnectionFilter) => void;
  onPublish: () => void;
  onManage: (tab: 'listings' | 'representatives' | 'locations') => void;
  onEvent: (id: string) => void;
  onRequestConnection: (id: string) => Promise<string | void>;
};

export default function CompanyOverview(props: CompanyOverviewProps) {
  const { user, contacts, onConnections, onPublish, onManage } = props;
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fresh = contacts.filter(lead => !lead.connectionStatus || lead.connectionStatus === 'none');
  const waiting = contacts.filter(lead => lead.connectionStatus === 'requested');
  const approved = contacts.filter(lead => lead.connectionStatus === 'approved');
  const priority = [...fresh].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const published = props.events.length + props.products.length + props.courses.length;
  async function request(lead: Lead) {
    if (pendingIds.includes(lead.id)) return;
    setPendingIds(ids => [...ids, lead.id]); setError(''); setNotice('');
    try {
      await runCompanyContactAction(lead, props.onRequestConnection);
      setNotice(lead.contactConsentAt ? 'Contato autorizado. Acesse o WhatsApp em Contatos.' : 'Pedido enviado. O médico será avisado e poderá autorizar o contato.');
    } catch { setError('Não foi possível concluir. Tente novamente.'); }
    finally { setPendingIds(ids => ids.filter(id => id !== lead.id)); }
  }
  return <div className="experience-home experience-home--company">
    <section className="experience-start">
      <p className="experience-greeting">{user?.company || user?.name || 'Sua empresa'}</p>
      <h1>Boas conexões<br className="desktop-break" /> começam aqui.</h1>
      <p className="experience-subtitle">Veja quem se interessou e dê o próximo passo.</p>
      <div className="experience-choices">
        <ActionRow title="Novos interesses" description={fresh.length ? 'Veja quem aguarda sua atenção' : 'Os próximos interessados aparecerão aqui'} icon={<ChatCircleDots size={25} />} tone="green" badge={fresh.length} onClick={() => onConnections('none')} />
        <ActionRow title="Contatos liberados" description="Médicos que autorizaram conversar" icon={<CheckCircle size={25} />} tone="blue" badge={approved.length} onClick={() => onConnections('approved')} />
        <ActionRow title="Aguardando autorização" description="Pedidos enviados aos médicos" icon={<Clock size={25} />} tone="purple" badge={waiting.length} onClick={() => onConnections('requested')} />
      </div>
      <p className="experience-footnote">Um interesse é o começo. A conversa acontece pelo WhatsApp.</p>
      <button className="experience-primary" onClick={onPublish}><Plus size={21} /> Publicar uma oportunidade</button>
    </section>
    <aside className="experience-aside">
      <section className="experience-panel">
        <div className="experience-heading"><h2>{fresh.length ? 'Para atender agora' : 'Seu próximo passo'}</h2><ChatCircleDots size={23} aria-hidden="true" /></div>
        {error && <p role="alert" className="experience-feedback is-error">{error}</p>}
        {notice && <p role="status" className="experience-feedback">{notice}</p>}
        {priority.length ? priority.map(lead => <article className="experience-person" key={lead.id}>
          <div className="experience-person__head">{lead.doctorAvatarUrl ? <img className="contact-photo" src={lead.doctorAvatarUrl} alt="" /> : <span className="experience-avatar" aria-hidden="true"><Users size={23} /></span>}<div><h3>{lead.doctorName || 'Médico interessado'}</h3><p>{lead.doctorSpecialty || 'Especialidade não informada'}</p></div></div>
          <p className="experience-interest">Interesse em <strong>{lead.itemName}</strong></p>
          <ConnectionSteps lead={lead} company/>
          <button className="experience-primary" disabled={pendingIds.includes(lead.id)} onClick={() => void request(lead)}>{pendingIds.includes(lead.id) ? 'Aguarde…' : lead.contactConsentAt ? 'Aceitar e abrir WhatsApp' : 'Enviar convite'}<ArrowRight size={18} /></button>
        </article>) : approved.length ? <div className="experience-empty"><CheckCircle size={32} /><h3>Nenhum novo interesse pendente</h3><p>Você já tem contatos liberados. Continue pelo WhatsApp quando fizer sentido.</p><button className="experience-primary" onClick={() => onConnections('approved')}><WhatsappLogo size={21} /> Ver contatos liberados</button></div> : <div className="experience-empty"><Storefront size={34} /><h3>{published ? 'Sua vitrine está pronta' : 'Apresente sua primeira solução'}</h3><p>{published ? 'Quando um médico se interessar, você verá aqui o que ele procura.' : 'Publique um produto, evento ou curso para que os médicos conheçam sua empresa.'}</p><button className="experience-primary" onClick={published ? () => onManage('listings') : onPublish}>{published ? 'Ver minhas publicações' : 'Criar primeira publicação'}<ArrowRight size={18} /></button></div>}
        {priority.length > 0 && <button className="experience-text-button" onClick={() => onConnections('none')}>Ver todos os novos interesses <ArrowRight size={17} /></button>}
      </section>
      {props.representativeCount === 0 && <ActionRow photo="/catalogo/representantes.jpg" title="Quem representa sua empresa?" description="Adicione sua equipe para receber contatos" icon={<Users size={24} />} tone="pink" onClick={() => onManage('representatives')} />}
    </aside>
  </div>;
}
