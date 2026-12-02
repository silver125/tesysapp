import { Storefront, Users, MapPin, ChartBar, Package, CalendarBlank, ArrowRight } from '@phosphor-icons/react';
import ActionRow from '../ActionRow';
import { openProfileSettings } from '../../lib/profileSettingsEvents';
import CompanyFeedbackInsights from './CompanyFeedbackInsights';
import InviteShareCard from '../InviteShareCard';
import type { CompanyOverviewProps } from './CompanyOverview';

type Props = Pick<CompanyOverviewProps, 'user' | 'interests' | 'events' | 'products' | 'courses' | 'representativeCount' | 'locationCount' | 'onManage' | 'onPublish' | 'onEvent'>;
export default function CompanyWorkspace(props: Props) {
  const { user, onManage, events, products, courses, interests } = props;
  const publicationCount = events.length + products.length + courses.length;
  return <div className="experience-workspace">
    <header className="experience-page-header"><p className="experience-greeting">Tudo no seu lugar</p><h1>Sua empresa</h1><p>Cuide da sua presença e da equipe que atende os médicos.</p></header>
    <div className="experience-choices">
      <ActionRow title="Perfil da empresa" description="Logo, especialidade e dados de contato" icon={<Storefront size={25} />} tone="green" onClick={openProfileSettings} />
      <ActionRow title="Representantes" description={`${props.representativeCount} cadastrado${props.representativeCount === 1 ? '' : 's'} · equipe e regiões de atendimento`} icon={<Users size={25} />} tone="pink" onClick={() => onManage('representatives')} />
      <ActionRow title="Locais de atendimento" description={`${props.locationCount} cadastrado${props.locationCount === 1 ? '' : 's'} · endereços e cobertura`} icon={<MapPin size={25} />} tone="blue" onClick={() => onManage('locations')} />
      <ActionRow title="Minhas publicações" description={`${publicationCount} publicada${publicationCount === 1 ? '' : 's'} · produtos, eventos e cursos`} icon={<Package size={25} />} tone="purple" onClick={() => onManage('listings')} />
    </div>
    <details className="experience-details"><summary><ChartBar size={22} /> Resultados e opiniões</summary>
      <p className="experience-muted">Interesses registrados em todo o período. Não representam vendas ou conversas concluídas.</p>
      <div className="experience-metrics"><div><strong>{new Set(interests.map(lead => lead.doctorId)).size}</strong><span>Médicos interessados</span></div><div><strong>{interests.length}</strong><span>Interesses registrados</span></div></div>
      {user?.id && <CompanyFeedbackInsights companyId={user.id} />}
    </details>
    <ActionRow title="Gerenciar eventos" description="Datas, vagas e interessados" icon={<CalendarBlank size={25} />} tone="blue" onClick={() => onManage('listings')} />
    {!publicationCount && <button className="experience-primary" onClick={props.onPublish}>Publicar primeira oportunidade <ArrowRight size={18} /></button>}
    <InviteShareCard target="medico" />
  </div>;
}
