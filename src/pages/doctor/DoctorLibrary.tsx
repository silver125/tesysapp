import type { useLibrary } from '../../hooks/useLibrary';
import { useState } from 'react';
import { AddressBook, ClockCounterClockwise, Heart } from '@phosphor-icons/react';
import type { Course, Event, Product, Lead } from '../../types';
import { normalized } from '../../lib/segments';
import { catalogPhoto } from '../../lib/catalogPhoto';
import { representativeDisplayImageUrl, representativeDisplayName, type RepresentativeProfile } from '../../lib/representatives';
import RepresentativeWhatsapp from '../../components/RepresentativeWhatsapp';

const sections = [
  { key: 'favorites', name: 'Favoritos', icon: Heart },
  { key: 'recent', name: 'Recentes', icon: ClockCounterClockwise },
  { key: 'agenda', name: 'Minha agenda', icon: AddressBook },
] as const;
export type Section = typeof sections[number]['key'];
type Library = ReturnType<typeof useLibrary>;
export function Favorite({ library, id, compact = false }: {library: Library; id: string; compact?: boolean}) {
  const active = library.favorites.includes(id);
  const label = active ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
  return <button type="button" className="library-heart" aria-pressed={active} aria-label={label} onClick={() => library.toggle(id)}>
    <Heart size={20} weight={active ? 'fill' : 'regular'} />{!compact && (active ? 'Nos favoritos' : 'Favoritar')}
  </button>;
}

export function LibraryNav({ active, go }: {active?: Section; go: (key: Section) => void}) {
  return <nav className="library-nav" aria-label="Minha biblioteca">{sections.map(({key,name,icon: Icon}) =>
    <button type="button" key={key} aria-current={active === key ? 'page' : undefined} onClick={() => go(key)}>
      <Icon size={20} />{name}
    </button>)}</nav>;
}

type Entry = { key: string; title: string; subtitle: string; photo?: string; open: () => void; rep?: RepresentativeProfile };
type Props = {
  section: Section; library: Library; leads: Lead[];
  products: Product[]; events: Event[]; courses: Course[]; reps: RepresentativeProfile[];
  product: (p: Product) => void; event: (e: Event) => void; course: (c: Course) => void;
  representative: (r: RepresentativeProfile) => void; explore: () => void;
};
export function LibraryPage(p: Props) {
  const [query, setQuery] = useState('');
  const { library, section } = p;
  const entries = new Map<string, Entry>();
  function add(key: string, item: Product | Event | Course, kind: string, open: () => void) {
    entries.set(key, { key, title: 'name' in item ? item.name : item.title,
      subtitle: kind + ' · ' + item.companyName, photo: catalogPhoto(item), open });
  }
  p.products.forEach(v => add('product-'+v.id,v,'Produto',()=>p.product(v)));
  p.events.forEach(v => add('event-'+v.id,v,'Evento',()=>p.event(v)));
  p.courses.forEach(v => add('course-'+v.id,v,'Curso',()=>p.course(v)));
  const agenda = new Set(library.favorites.filter(id => id.startsWith('rep-')));
  for (const rep of p.reps) {
    const key = 'rep-' + rep.id;
    entries.set(key,{key, rep, title: representativeDisplayName(rep), photo: representativeDisplayImageUrl(rep),
      subtitle: [rep.companyName,rep.specialty,rep.regionLabel].filter(Boolean).join(' · '), open: ()=>p.representative(rep)});
    if (p.leads.some(l => l.companyId === rep.companyId && l.intent === 'representative_contact' &&
      l.connectionStatus === 'approved' && (rep.registered ? l.itemId === rep.id : !l.itemId))) agenda.add(key);
  }
  const keys = section === 'agenda' ? [...agenda] : library[section];
  const items = keys.map(key=>entries.get(key)).filter((row): row is Entry => Boolean(row));
  const results = items.filter(row=>normalized(row.title+' '+row.subtitle).includes(normalized(query)));
  const title = {favorites:'Favoritos',recent:'Vistos recentemente',agenda:'Minha agenda de representantes'}[section];
  const help = {favorites:'Salve produtos, eventos, cursos e representantes pelo coração. Seus favoritos ficam neste navegador.',
    recent:'Os últimos 20 itens abertos neste navegador. O histórico é apagado ao sair da conta.',
    agenda:'Representantes favoritos e conexões aprovadas. Remover um favorito mantém a conexão.'}[section];
  return <section className="experience-panel library-page">
    <h1>{title}</h1><p>{help}</p>
    {section === 'recent' && keys.length > 0 && <button className="experience-text-button" onClick={() => {library.clear();setQuery('');}}>Limpar histórico</button>}
    {items.length > 0 && <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nome ou empresa" aria-label="Buscar na lista" />}
    {library.error && <p role="alert">Não foi possível salvar neste navegador.</p>}
    {!results.length && (items.length ? <p>Nenhum resultado. Tente outro nome.</p> : <>
      <p>{keys.length ? 'Os itens salvos não estão disponíveis no catálogo atual.' : 'Sua lista ainda está vazia.'}</p>
      <button className="experience-primary" onClick={p.explore}>{section === 'agenda' ? 'Encontrar representantes' : 'Explorar catálogo'}</button></>)}
    {results.map(item=><article key={item.key}>
      <div className="library-row">
        <button className="library-open" onClick={item.open}>
          {item.photo ? <img src={item.photo} alt="" /> : <span className="contact-initial">{item.title.slice(0,2).toUpperCase()}</span>}
          <span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
        </button>
        <Favorite library={library} id={item.key} compact />
      </div>
      {section === 'agenda' && item.rep && <RepresentativeWhatsapp rep={item.rep} />}
    </article>)}
  </section>;
}
