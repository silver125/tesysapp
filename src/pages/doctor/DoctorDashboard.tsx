import { useContactCycle } from '../../hooks/useContactCycle';
import { CycleError } from '../../components/ContactRenewals';
import { useLibrary } from '../../hooks/useLibrary';
import { Favorite, LibraryNav, LibraryPage, type Section } from './DoctorLibrary';
import { catalogPhoto } from '../../lib/catalogPhoto';
import { matchesCatalogQuery } from '../../lib/catalogSearch';
import ActionRow from '../../components/ActionRow';
import { filterLeadsForCatalog } from '../../lib/leadConnections';
import RepresentativeWhatsapp from '../../components/RepresentativeWhatsapp';
import { House, Package, Users, CalendarBlank, WhatsappLogo, ChatCircleDots, EnvelopeSimple, Trophy, ArrowRight, CaretDown, MagnifyingGlass, UserCircle, GraduationCap, ArrowLeft } from '@phosphor-icons/react';
import MarketScope from '../../components/MarketScope';
import { medicalSegment, matchesSegment, normalized } from '../../lib/segments';
import { BRAZIL_STATES, matchesGeography, stateAfterRegionChange } from '../../lib/geography';
import ConnectionHistory from '../../components/ConnectionHistory';
import { useConnectionFeedback } from '../../hooks/useConnectionFeedback';
import { rankWithFeedback } from '../../lib/connectionFeedback';
import '../../components/company/companyOverview.css';
import './doctorOverview.css';
import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { useDashboardTab } from '../../hooks/useDashboardTab';
import Layout, { type NavItem } from '../../components/Layout';
import { openProfileSettings, openHelp } from '../../lib/profileSettingsEvents';
import { doctorInterestList, sortByDoctorInterests } from '../../lib/doctorPreferences';
import { useAuth } from '../../context/useAuth';
import {
  CompanyMark, VerifiedBadge, Mono, BannerCard, Chip, ModalityBadge,
} from '../../components/ui';
import { buildWhatsappLink, categoryTint, companyInitials, companyTint } from '../../lib/uiHelpers';
import {
  buildRepresentativeProfiles,
  selectContactShortlist,
  representativeInitials,
  representativeDisplayName,
  representativeDisplayImageUrl,
  representativeCompanyBadgeUrl,

  matchesRepresentativeSearch,
  representativeOfferSummary,
  type RepresentativeProfile,
} from '../../lib/representatives';
import { buildHomeFeed, type HomeFeedItem } from '../../lib/homeFeed';
import { formatLeadError } from '../../lib/leadErrors';
import { getLevelProgress, getBadges, POINTS_PER_INTEREST, POINTS_PER_CONNECTION, countApprovedConnections } from '../../lib/gamification';
import { FilterBar, MarketGrid, MarketCard, PhotoBadge, Sheet } from '../../components/market';
import { fetchCompanyLogos } from '../../lib/companyBranding';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { Event, Product, Course, Lead, Location, User, LeadIntent, LeadItemType } from '../../types';

type Tab = Section | 'home' | 'products' | 'events' | 'representatives' | 'connections';
type ScheduleLike = { date?: string | null; time?: string | null; start_date?: string | null; event_date?: string | null };
type CompanyMatch = {
  id: string;
  name: string;
  whatsapp?: string;
  products: Product[];
  events: Event[];
  courses: Course[];
  locations: Location[];
};

function includesQ(value: string | undefined | null, q: string) {
  return normalized(value).includes(normalized(q));
}

const NAV_ITEMS: NavItem[] = [
  { key: 'home', label: 'Início', icon: active => <House size={23} weight={active ? 'fill' : 'regular'} /> },
  { key: 'search', label: 'Buscar', icon: () => <MagnifyingGlass size={23} /> },
  { key: 'connections', label: 'Contatos', icon: active => <ChatCircleDots size={23} weight={active ? 'fill' : 'regular'} /> },
  { key: 'profile', label: 'Perfil', icon: () => <UserCircle size={23} /> },
];

const MONTHS_PT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function pickScheduleDate(item: ScheduleLike) {
  return item.start_date || item.event_date || item.date || '';
}

function parseLocalDate(raw?: string | null) {
  if (!raw) return null;
  const value = raw.includes('T') ? raw.split('T')[0] : raw;
  const [year, month, day] = value.split('-').map(Number);
  if (year && month && day) return new Date(year, month - 1, day);

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function monthShort(d?: string | null) {
  const date = parseLocalDate(d);
  return date ? MONTHS_PT[date.getMonth()] : '';
}

function dayNum(d?: string | null) {
  const date = parseLocalDate(d);
  return date ? String(date.getDate()).padStart(2, '0') : '';
}

function courseDisplayDate(course: Course) {
  if (course.date) return course.date;
  return '';
}

function eventDateTime(ev: ScheduleLike) {
  const date = parseLocalDate(pickScheduleDate(ev));
  if (!date) return null;
  const [hour = 0, minute = 0] = (ev.time || '00:00').split(':').map(Number);
  date.setHours(Number.isFinite(hour) ? hour : 0, Number.isFinite(minute) ? minute : 0, 0, 0);
  return date;
}

function startOfDay(date: Date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

function eventCountdown(ev: ScheduleLike, now = new Date()) {
  const target = eventDateTime(ev);
  if (!target || Number.isNaN(target.getTime())) return '';

  const diffDays = Math.ceil((startOfDay(target).getTime() - startOfDay(now).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) return `Faltam ${diffDays} dias`;
  if (diffDays === 1) return 'É amanhã';
  if (diffDays === 0) return 'É hoje';
  return 'Evento encerrado';
}

function formatEventTime(time?: string | null) {
  if (!time) return 'Horário a confirmar';
  const [rawHour, rawMinute = '0'] = time.split(':');
  const hourNumber = Number(rawHour);
  const minuteNumber = Number(rawMinute);
  if (!Number.isFinite(hourNumber)) return 'Horário a confirmar';
  const hour = String(hourNumber).padStart(2, '0');
  if (!Number.isFinite(minuteNumber) || minuteNumber === 0) return `${hour}H`;
  return `${hour}H${String(minuteNumber).padStart(2, '0')}`;
}

function eventDateLabel(ev: ScheduleLike) {
  const dateText = pickScheduleDate(ev);
  if (!parseLocalDate(dateText)) return 'Data a confirmar';
  return `${dayNum(dateText)} ${monthShort(dateText)} • ${formatEventTime(ev.time)}`;
}

function locationText(location?: string | null) {
  return location?.trim() || 'Local a confirmar';
}

function eventSeatText(total: number | undefined, remaining: number) {
  if (!total || total <= 0) return 'Vagas limitadas';
  return `${remaining} ${remaining === 1 ? 'vaga restante' : 'vagas restantes'}`;
}

function isUpcomingEvent(ev: ScheduleLike) {
  const target = eventDateTime(ev);
  if (!target) return true;
  return startOfDay(target).getTime() >= startOfDay(new Date()).getTime();
}

function leadKey(itemType: LeadItemType, itemId: string | undefined, intent: LeadIntent) {
  return `${itemType}:${itemId ?? 'none'}:${intent}`;
}

function hasLeadInterest(leads: Lead[], itemType: LeadItemType, itemId: string | undefined, intent: LeadIntent) {
  return leads.some(lead => leadKey(lead.itemType, lead.itemId, lead.intent) === leadKey(itemType, itemId, intent));
}

function buildCompanyMatches(events: Event[], products: Product[], courses: Course[], locations: Location[] = []) {
  const companyMap = new Map<string, CompanyMatch>();
  const ensureCompany = (id: string, name: string, whatsapp?: string) => {
    const ex = companyMap.get(id) ?? { id, name, whatsapp, products: [], events: [], courses: [], locations: [] };
    companyMap.set(id, { ...ex, whatsapp: ex.whatsapp ?? whatsapp });
    return companyMap.get(id)!;
  };

  events.forEach(e => ensureCompany(e.companyId, e.companyName, e.companyWhatsapp).events.push(e));
  products.forEach(p => ensureCompany(p.companyId, p.companyName, p.companyWhatsapp).products.push(p));
  courses.forEach(c => ensureCompany(c.companyId, c.companyName, c.companyWhatsapp).courses.push(c));
  locations.forEach(l => companyMap.get(l.companyId)?.locations.push(l));

  return [...companyMap.values()].sort((a, b) =>
    (b.products.length * 3 + b.events.length * 2 + b.courses.length) -
    (a.products.length * 3 + a.events.length * 2 + a.courses.length),
  );
}

function matchesDoctorProfile(user: User | null | undefined, ...texts: Array<string | undefined>) {
  const specialty = user?.specialty?.trim().toLowerCase();
  if (!specialty) return true;
  return texts.some(text => text?.toLowerCase().includes(specialty));
}

function eventFormat(ev: Pick<Event, 'category' | 'location'>) {
  const text = `${ev.category} ${ev.location}`.toLowerCase();
  if (text.includes('híbrido') || text.includes('hibrido')) return 'Híbrido';
  if (text.includes('online') || text.includes('virtual') || text.includes('webinar')) return 'Online';
  return 'Presencial';
}

function modalityText(modality: Course['modality']) {
  const labels: Record<Course['modality'], string> = {
    online: 'Online',
    presencial: 'Presencial',
    hibrido: 'Híbrido',
  };
  return labels[modality] ?? modality;
}

function visualUrl(src?: string | null) {
  return src?.trim() || '';
}

export default function DoctorDashboard() {
  const { user, events: allEvents, products: allProducts, courses: allCourses, leads, locations, representatives: registeredReps, refreshData } = useAuth();
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const segment = selectedSegment ?? medicalSegment(user?.specialty) ?? '';
  const [macroRegion, setMacroRegion] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const events = allEvents.filter(e => matchesSegment(e, segment) && matchesGeography([e.location, eventFormat(e)], macroRegion, stateFilter));
  const courses = allCourses.filter(c => matchesSegment(c, segment) && matchesGeography([c.location ?? '', c.modality === 'online' ? 'online' : ''], macroRegion, stateFilter));
  const products = allProducts.filter(p => matchesSegment(p, segment) && matchesGeography(locations.filter(l => l.companyId === p.companyId).flatMap(l => [l.state ?? '', l.city ?? '']), macroRegion, stateFilter));
  const [tab, setTab] = useDashboardTab<Tab>('home', [
    'home', 'products', 'events', 'representatives', 'connections', 'favorites', 'recent', 'agenda',
  ] as const);
  const section = tab === 'agenda' || tab === 'favorites' || tab === 'recent' ? tab : undefined;
  const library = useLibrary(user?.id);
  const [openRep, setOpenRep] = useState<RepresentativeProfile | null>(null);
  function viewRep(rep: RepresentativeProfile) {
    library.visit('rep-' + rep.id);
    setOpenRep(rep);
  }
  const [search, setSearch] = useState('');
  const [evFilter, setEvFilter] = useState('all');
  const [productFilter, setProductFilter] = useState('all');
  const [openProduct, displayProduct] = useState<Product | null>(null);
  const [openEvent, displayEvent] = useState<Event | null>(null);
  const [openCourse, displayCourse] = useState<Course | null>(null);
  function setOpenProduct(value: Product | null) {
    if (value) library.visit("product-" + value.id);
    displayProduct(value);
  }
  function setOpenCourse(value: Course | null) {
    if (value) library.visit("course-" + value.id);
    displayCourse(value);
  }
  function setOpenEvent(value: Event | null) {
    if (value) library.visit("event-" + value.id);
    displayEvent(value);
  }
  const [companyLogos, setCompanyLogos] = useState<Record<string, string>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  // Refresh data every time the doctor switches tabs so new items from companies appear
  useEffect(() => {
    refreshData();
  }, [tab, refreshData]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const ids = [...new Set([
      ...allProducts.map(p => p.companyId),
      ...allEvents.map(e => e.companyId),
      ...allCourses.map(c => c.companyId),
      ...locations.map(l => l.companyId),
      ...registeredReps.map(r => r.companyId),
    ].filter(Boolean))];
    let cancelled = false;
    void fetchCompanyLogos(ids).then(logos => {
      if (!cancelled) setCompanyLogos(logos);
    });
    return () => { cancelled = true; };
  }, [allProducts, allEvents, allCourses, locations, registeredReps]);


  const connectionFeedback = useConnectionFeedback(user?.id);
  const q = search.toLowerCase();
  const doctorInterests = doctorInterestList(user);
  const rankedProducts = rankWithFeedback(sortByDoctorInterests(
    products,
    doctorInterests,
    p => [p.name, p.category, p.description, p.availableFor],
  ), connectionFeedback.items);
  const upcomingEvents = events.filter(isUpcomingEvent);
  const homeProductPool = (() => {
    const recommended = rankedProducts.filter(p => matchesDoctorProfile(user, p.name, p.category, p.description, p.availableFor));
    if (recommended.length === 0) return rankedProducts;
    const seen = new Set(recommended.map(p => p.id));
    return [...recommended, ...rankedProducts.filter(p => !seen.has(p.id))];
  })();
  const filtEvents = events.filter(e => {
    const matchQ = !q || includesQ(e.title, q) || includesQ(e.companyName, q);
    const filter = evFilter.toLowerCase();
    const matchFilter = evFilter === 'all'
      || includesQ(e.category, filter)
      || includesQ(eventFormat(e), filter);
    return matchQ && matchFilter;
  });
  const filtProducts = rankedProducts.filter(p => {
    const matchQ = !q || includesQ(p.name, q) || includesQ(p.companyName, q);
    const matchCat = productFilter === 'all' || includesQ(p.category, productFilter);
    return matchQ && matchCat;
  }).sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  const homeEvents = upcomingEvents
    .filter(e => !q || includesQ(e.title, q) || includesQ(e.companyName, q));
  const homeWorkshops = courses.filter(c => !q || includesQ(c.title, q) || includesQ(c.companyName, q));
  const filtCourses = courses.filter(c => {
    const matchQ = !q || includesQ(c.title, q) || includesQ(c.companyName, q);
    const matchFilter = evFilter === 'all'
      || evFilter === 'workshop'
      || (evFilter === 'online' && c.modality === 'online');
    return matchQ && matchFilter;
  });
  const productChips = productCategoryChips(products);
  const representatives = sortByDoctorInterests(
    buildRepresentativeProfiles(events, products, courses, locations, user, registeredReps, companyLogos)
      .filter(rep => matchesSegment(rep, segment) && matchesGeography(rep.regionKeys, macroRegion, stateFilter)),
    doctorInterests,
    rep => [
      rep.companyName,
      rep.repLabel,
      rep.specialty,
      ...rep.products.map(p => p.name),
      ...rep.events.map(e => e.title),
      ...rep.events.map(e => e.category),
    ],
  );
  const filtRepresentatives = representatives.filter(rep => {
    return matchesRepresentativeSearch(rep, search)
;
  });
  const companyMatches = buildCompanyMatches(events, products, courses, locations);
  const homeState = stateFilter !== 'all' ? stateFilter : user?.crmState && BRAZIL_STATES[user.crmState.toUpperCase()] ? user.crmState.toUpperCase() : 'all';
  const homeRepresentatives = selectContactShortlist(representatives.filter(rep => Boolean(buildWhatsappLink(rep.whatsapp))), homeState);
  function exploreRepresentatives() {
    setStateFilter(homeState);
    openTab('representatives');
  }
  const homeFeed = buildHomeFeed(homeProductPool, homeEvents, homeWorkshops, []);
  const doctorLeads = leads.filter(lead => lead.doctorId === user?.id);
  const cycle = useContactCycle(doctorLeads,user?.id);
  const visible = new Set(filterLeadsForCatalog(cycle.active, { events, products, courses, representatives }).map(l=>l.id));
  const pendingConnections = cycle.active.filter(l=>l.connectionStatus==='requested' && (l.renewalExpiresAt || visible.has(l.id)));

  const [inboxVersion, setInboxVersion] = useState(0);
  function scrollToPendingConnections() {
    setInboxVersion(version => version + 1);
    setTab('connections');

  }

  function openTab(k: Tab, nextSearch = '') {
    setTab(k);
    setSearch(nextSearch);
  }

  function goTab(k: string) {
    if (k === 'search') {
      setSearchOpen(true);
      return;
    }
    if (inboxVersion) setInboxVersion(0);
    openTab(k as Tab);
  }

  const nav = <LibraryNav active={section} go={key => openTab(key)} />;
  function repTools(rep: RepresentativeProfile) {
    return <div className="library-tools">
      <button className="library-rep" onClick={() => viewRep(rep)}>Ver perfil</button>
      <Favorite library={library} id={'rep-' + rep.id} />
    </div>;
  }
  return (
    <Layout
      wide={false}
      navItems={NAV_ITEMS}
      activeKey={section ? 'connections' : ['products', 'events', 'representatives'].includes(tab) ? 'search' : tab}
      onNavChange={goTab}
      notificationCount={pendingConnections.length}
      onNotificationClick={scrollToPendingConnections}
    >

      {tab !== 'home' && <button type="button" className={tab === 'connections' ? 'experience-back contacts-back' : 'experience-back'} onClick={() => openTab('home')}><ArrowLeft size={18} /> Voltar ao início</button>}
      {!section && tab !== 'home' && tab !== 'connections' && <MarketScope segment={segment} region={macroRegion} state={stateFilter} onSegment={value => { setSelectedSegment(value); setOpenEvent(null); setOpenProduct(null); setOpenCourse(null); }} onRegion={value => { setMacroRegion(value); setStateFilter(stateAfterRegionChange(value, stateFilter)); }} onState={setStateFilter} />}


      {section && <>
        {nav}
        <LibraryPage key={section} section={section} library={library} leads={doctorLeads}
          products={allProducts} courses={allCourses} events={allEvents}
          reps={buildRepresentativeProfiles(allEvents, allProducts, allCourses, locations, user, registeredReps, companyLogos)}
          product={setOpenProduct} event={setOpenEvent} course={setOpenCourse} representative={viewRep}
          explore={() => section === 'agenda' ? exploreRepresentatives() : openTab('home')} />
      </>}
      {tab === 'home' && (
        <div className="experience-home">
          <section className="experience-start">
            <HomeGreeting />
            <h1>O que você precisa<br className="desktop-break" /> hoje?</h1>
            <p className="experience-subtitle">Escolha um caminho. A Tessy aproxima você de quem pode ajudar.</p>
            <form className="experience-search" onSubmit={event => { event.preventDefault(); setSearchOpen(true); }}>
              <MagnifyingGlass size={22} aria-hidden="true" />
              <input aria-label="O que você procura?" value={globalQuery} onChange={event => setGlobalQuery(event.target.value)} placeholder="Buscar na Tessy" />
              <button aria-label="Buscar na Tessy" type="submit"><ArrowRight size={22} /></button>
            </form>
            {nav}
            <div className="experience-choices">
              <ActionRow photo="/catalogo/representantes.jpg" title="Encontrar representantes" description="Veja quem atende sua especialidade" icon={<Users size={25} />} tone="pink" onClick={exploreRepresentatives} />
              <ActionRow photo="/catalogo/produtos.jpg" title="Novos produtos no mercado" description="Soluções e tecnologias para sua prática" icon={<Package size={25} />} tone="blue" onClick={() => { setProductFilter('all'); openTab('products'); }} />
              <ActionRow photo="/catalogo/congresso.jpg" title="Participar de eventos" description="Congressos, encontros e webinars" icon={<CalendarBlank size={25} />} tone="green" onClick={() => { setEvFilter('all'); openTab('events'); }} />
              <ActionRow photo="/catalogo/workshop.jpg" title="Aprender em workshops" description="Cursos e capacitações médicas" icon={<GraduationCap size={25} />} tone="purple" onClick={() => { setEvFilter('workshop'); openTab('events'); }} />
            </div>
          </section>
          <aside className="experience-aside">
            {pendingConnections.length > 0 && <ActionRow title="Empresas querem falar com você" description="Você decide quem pode acessar seu contato" icon={<EnvelopeSimple size={25} />} badge={pendingConnections.length} onClick={scrollToPendingConnections} />}
            <section className="experience-panel">
              <div className="experience-heading"><h2>Encontre seu próximo contato</h2><Users size={22} aria-hidden="true" /></div>
              <p className="experience-muted">{segment || 'Sua especialidade'} · {homeState === 'all' ? 'Todo o Brasil' : homeState}</p>
              {homeRepresentatives.length ? homeRepresentatives.slice(0, 2).map(rep => <article className="experience-person" key={rep.id}>
                <div className="experience-person__head"><RepAvatar rep={rep} size={44} /><div><h3>{representativeDisplayName(rep)}</h3><p>{rep.companyName}</p></div></div>
                <p className="experience-muted">{rep.specialty} · {rep.regionLabel}</p>
                {repTools(rep)}
                <RepresentativeWhatsapp rep={rep} />
              </article>) : <div className="experience-empty"><p>Ainda não há representantes disponíveis para este perfil.</p><p>Explore outras especialidades ou regiões.</p></div>}
              <button className="experience-text-button" onClick={exploreRepresentatives}>Ver representantes <ArrowRight size={17} /></button>
            </section>
            <button className="experience-help" onClick={openHelp}><span>Primeira vez por aqui?</span><strong>Veja como a Tessy funciona <ArrowRight size={17} /></strong></button>
          </aside>
          {homeFeed.length > 0 && <section className="experience-discover">
            <div className="experience-heading"><h2>Explore na sua especialidade</h2><button className="experience-text-button" onClick={() => { setProductFilter('all'); openTab('products'); }}>Ver produtos <ArrowRight size={17} /></button></div>
            <HomeCarousel>{homeFeed.slice(0, 3).map(item => <HomeFeedCard key={homeFeedKey(item)} item={item} onOpenProduct={setOpenProduct} onOpenEvent={setOpenEvent} onOpenCourse={setOpenCourse} />)}</HomeCarousel>
          </section>}
        </div>
      )}
      {tab === 'connections' && <div className="experience-connections">
        <header className="experience-page-header"><h1>Seus contatos</h1><p>Atividade do último mês. Seus representantes aprovados continuam em Minha agenda.</p></header>
        {nav}
        <CycleError cycle={cycle} />
        <ConnectionHistory
          key={inboxVersion}
          showRequests={inboxVersion > 0 && pendingConnections.length > 0}
          leads={cycle.active}
          logos={companyLogos}
          catalog={[...allProducts, ...allCourses, ...allEvents]}
          representatives={registeredReps}
          pending={pendingConnections}
          renderRequest={lead => lead.renewalExpiresAt ? <article className="do-request-card">
            <h3>{lead.companyName} quer renovar o contato</h3>
            <p className="do-consent-note">Ao aceitar, você compartilha seu WhatsApp com esta empresa até {new Date(lead.renewalExpiresAt).toLocaleDateString('pt-BR')}.</p>
            <button disabled={cycle.busy} onClick={()=>user?.whatsapp ? void cycle.act(lead.id,'approved') : openProfileSettings()}>{user?.whatsapp ? 'Aceitar renovação' : 'Cadastrar WhatsApp'}</button>
            <div><button className="experience-text-button" disabled={cycle.busy} onClick={()=>void cycle.act(lead.id,'declined')}>Recusar</button></div>
          </article> : <PendingInboxBanner lead={lead} />}
          feedback={connectionFeedback.items}
          loading={connectionFeedback.loading}
          error={connectionFeedback.error}
          onReload={connectionFeedback.reload}
          onOpen={company => openTab('representatives', company)}
        />
        <details className="experience-details"><summary>Minha atividade na Tessy</summary><DoctorPointsBar points={user?.points ?? 0} connections={countApprovedConnections(doctorLeads)} /></details>
      </div>}

      {/* ── EVENTS ── */}
      {tab === 'events' && (
        <div>
          <MarketHead title="Eventos" subtitle="Congressos, simpósios e workshops." count={events.length + courses.length} countWord="atividade" />
          <SearchBar value={search} onChange={setSearch} placeholder="Evento ou workshop" />
          <FilterBar
            chips={[['all','Todos'],['congresso','Congresso'],['workshop','Workshop'],['online','Online']]}
            active={evFilter} onChange={setEvFilter}
          />
          {filtEvents.length === 0 && filtCourses.length === 0
            ? <Empty text="Nenhum evento ou workshop encontrado para esses filtros." hint="Novas oportunidades aparecerão aqui quando forem publicadas." />
            : (
              <MarketGrid>
                {filtEvents.map(e => <EventMarketCard key={e.id} ev={e} onOpen={() => setOpenEvent(e)} />)}
                {filtCourses.map(c => <CourseMarketCard key={c.id} course={c} onOpen={() => setOpenCourse(c)} />)}
              </MarketGrid>
            )
          }
        </div>
      )}

      {/* ── PRODUCTS ── */}
      {tab === 'products' && (
        <div>
          <MarketHead title="Produtos" subtitle="Os produtos publicados mais recentemente na Tessy aparecem primeiro." count={products.length} countWord="produto" />
          <SearchBar value={search} onChange={setSearch} placeholder="Produto ou empresa" />
          <FilterBar chips={productChips} active={productFilter} onChange={setProductFilter} />
          {filtProducts.length === 0
            ? <Empty
                text="Nenhum produto encontrado para esses filtros."
                hint="Empresas publicam novidades aqui em breve."
                actionLabel="Atualizar interesses"
                onAction={openProfileSettings}
              />
            : <MarketGrid>{filtProducts.map(p => <ProductMarketCard key={p.id} product={p} onOpen={() => setOpenProduct(p)} />)}</MarketGrid>
          }
        </div>
      )}

      {tab === 'representatives' && (
        <RepresentativesView
          tools={repTools}
          representatives={filtRepresentatives}
          search={search}
          onSearchChange={setSearch}
          doctorRegion={[segment, stateFilter !== 'all' ? stateFilter : macroRegion !== 'all' ? macroRegion : 'Todo o Brasil'].filter(Boolean).join(' · ')}
        />
      )}

      <Sheet centered open={!!openRep} label="Perfil do representante" onClose={() => setOpenRep(null)}>
        {openRep && <div style={{padding: '8px 20px 24px', overflowWrap: 'anywhere'}}>
          <RepAvatar rep={openRep} size={78} />
          <h2>{representativeDisplayName(openRep)}</h2>
          <p>{openRep.companyName} · {openRep.regionLabel}</p>
          <p>{openRep.specialty}</p>
          {openRep.bio && <p>{openRep.bio}</p>}
          {representativeOfferSummary(openRep) && <p>{representativeOfferSummary(openRep)}</p>}
          <div className="library-tools"><Favorite library={library} id={'rep-' + openRep.id} /></div>
          <RepresentativeWhatsapp rep={openRep} />
        </div>}
      </Sheet>
      <Sheet open={openProduct !== null} onClose={() => setOpenProduct(null)}>
        <div style={{ padding: '4px 14px 14px' }}>
          {openProduct && <div className="library-tools"><Favorite library={library} id={"product-" + openProduct.id} /></div>}
          {openProduct && <ProductCard product={openProduct} />}
        </div>
      </Sheet>
      <Sheet open={openEvent !== null} onClose={() => setOpenEvent(null)}>
        <div style={{ padding: '4px 14px 14px' }}>
          {openEvent && <div className="library-tools"><Favorite library={library} id={"event-" + openEvent.id} /></div>}
          {openEvent && <EventCard ev={openEvent} />}
        </div>
      </Sheet>
      <Sheet open={openCourse !== null} onClose={() => setOpenCourse(null)}>
        <div style={{ padding: '4px 14px 14px' }}>
          {openCourse && <div className="library-tools"><Favorite library={library} id={"course-" + openCourse.id} /></div>}
          {openCourse && <CourseCard course={openCourse} />}
        </div>
      </Sheet>
      <GlobalSearchSheet
        logos={companyLogos}
        open={searchOpen}
        query={globalQuery}
        onQueryChange={setGlobalQuery}
        onClose={() => { setSearchOpen(false); setGlobalQuery(''); }}
        companies={companyMatches}
        events={events}
        courses={courses}
        onOpenCourse={course => { setSearchOpen(false); setOpenCourse(course); }}
        products={rankedProducts}
        representatives={representatives}
        onOpenCompany={name => { setSearchOpen(false); openTab('representatives', name); }}
        onOpenEvent={ev => { setSearchOpen(false); setOpenEvent(ev); }}
        onOpenProduct={p => { setSearchOpen(false); setOpenProduct(p); }}
        onOpenRep={rep => { setSearchOpen(false); viewRep(rep); }}
      />
    </Layout>
  );
}

/* ─── Cabeçalho de vitrine ─── */
function MarketHead({ title, subtitle, count, countWord }: {
  title: string; subtitle?: string; count: number; countWord: string;
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      <h1 className="tessy-page-title" style={{ marginBottom: 6, fontWeight: 600 }}>
        {title}<span style={{ color: 'var(--accent)' }}>.</span>
      </h1>
      <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.45 }}>
        {subtitle ? `${subtitle} ` : ''}
        <b style={{ color: 'var(--accent)' }}>{count}</b> {count === 1 ? countWord : `${countWord}s`} {count === 1 ? 'disponível' : 'disponíveis'}.
      </p>
    </div>
  );
}

function productCategoryChips(products: Product[]): [string, string][] {
  const cats: string[] = [];
  for (const p of products) {
    const c = p.category?.trim();
    if (c && !cats.includes(c)) cats.push(c);
  }
  return [['all', 'Todos'], ...cats.slice(0, 8).map(c => [c, c] as [string, string])];
}

function HomeGreeting() {
  const { user } = useAuth();
  const name = user?.name?.trim().split(/\s+/)[0] || 'doutor(a)';
  return <p className="experience-greeting">Olá, {name}</p>;
}

function DoctorPointsBar({
  points,
  connections,
}: {
  points: number;
  connections: number;
}) {
  const progress = getLevelProgress(points);
  const badges = getBadges(connections, points);
  const unlockedBadges = badges.filter(b => b.unlocked);

  return <div className="do-points" aria-label="Sua pontuação">
    <div className="do-score-line"><div><strong key={progress.points} className="do-score-number" aria-live="polite">{progress.points}<small> pts</small></strong><span>Nível {progress.level.index + 1} · {progress.level.name}</span></div><Trophy size={30} weight="duotone" className="doctor-trophy" aria-hidden="true" /></div>
    <progress aria-label="Progresso para o próximo nível" value={progress.percent} max={100} />
    <details className="do-details"><summary>Como ganhar pontos <CaretDown size={12} aria-hidden="true" /></summary><p>Novo interesse: +{POINTS_PER_INTEREST} pts. Conexão aprovada: +{POINTS_PER_CONNECTION} pts.</p><p>Ações repetidas não somam novamente.</p>
      {unlockedBadges.length > 0 && <div className="do-badges">{unlockedBadges.map(badge => <span key={badge.id} title={badge.description}>{badge.label}</span>)}</div>}
      <button className="co-text-button" onClick={openHelp}>Ver regras →</button>
    </details>
  </div>;
}

function HomeCarousel({ children }: { children: ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScroll = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    updateScroll();
    const el = railRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    const observer = new ResizeObserver(updateScroll);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
      observer.disconnect();
    };
  }, [updateScroll, children]);

  function scrollByDir(dir: -1 | 1) {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.82), behavior: 'smooth' });
  }

  const showControls = canScrollLeft || canScrollRight;

  return (
    <div className="tessy-home-carousel">
      {showControls && (
        <button
          type="button"
          className="tessy-home-carousel__btn tessy-home-carousel__btn--prev"
          aria-label="Anterior"
          disabled={!canScrollLeft}
          onClick={() => scrollByDir(-1)}
        >
          ‹
        </button>
      )}
      <div ref={railRef} className="tessy-home-rail">
        {children}
      </div>
      {showControls && (
        <button
          type="button"
          className="tessy-home-carousel__btn tessy-home-carousel__btn--next"
          aria-label="Próximo"
          disabled={!canScrollRight}
          onClick={() => scrollByDir(1)}
        >
          ›
        </button>
      )}
    </div>
  );
}

function HomeMediaColumn({
  imageUrl,
  fallbackCode,
  fallbackTint,
  topBadge,
  bottomBadge,
}: {
  imageUrl?: string;
  fallbackCode: string;
  fallbackTint: string;
  topBadge?: ReactNode;
  bottomBadge?: ReactNode;
}) {
  return (
    <div className="tessy-home-wide-card__media">
      {imageUrl ? (
        <div
          className="tessy-home-wide-card__media-fill"
          style={{ backgroundImage: `url(${imageUrl})` }}
        />
      ) : (
        <div className="tessy-home-wide-card__media-fallback">
          <CompanyMark code={fallbackCode} tint={fallbackTint} size={56} radius={8} />
        </div>
      )}
      {topBadge}
      {bottomBadge}
    </div>
  );
}

function homeFeedKey(item: HomeFeedItem): string {
  switch (item.kind) {
    case 'product': return `product-${item.product.id}`;
    case 'event': return `event-${item.event.id}`;
    case 'course': return `course-${item.course.id}`;
    case 'rep': return `rep-${item.rep.id}`;
  }
}

function HomeFeedCard({
  item,
  onOpenProduct,
  onOpenEvent,
  onOpenCourse,
}: {
  item: HomeFeedItem;
  onOpenProduct: (p: Product) => void;
  onOpenEvent: (e: Event) => void;
  onOpenCourse: (c: Course) => void;
}) {
  if (item.kind === 'product') {
    return <HomeProductCard product={item.product} onOpen={() => onOpenProduct(item.product)} />;
  }
  if (item.kind === 'event') {
    return <HomeEventRow ev={item.event} onOpen={() => onOpenEvent(item.event)} />;
  }
  if (item.kind === 'course') {
    return <HomeCourseRow course={item.course} onOpen={() => onOpenCourse(item.course)} />;
  }
  return (
    <HomeRepCard
      rep={item.rep}
    />
  );
}

function HomeCourseRow({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const image = catalogPhoto(course);
  return (
    <article className="tessy-home-wide-card tessy-home-wide-card--action">
      <HomeMediaColumn
        imageUrl={image}
        fallbackCode={companyInitials(course.companyName)}
        fallbackTint={companyTint(course.companyName)}
        topBadge={<span className="tessy-home-wide-card__badge tessy-home-wide-card__badge--top">Workshop</span>}
      />
      <div className="tessy-home-wide-card__body tessy-home-wide-card__body--stacked">
        <div className="tessy-home-wide-card__copy">
          <div className="tessy-home-card__label">{course.companyName}</div>
          <div className="tessy-home-card__title">{course.title}</div>
        </div>
        <div className="tessy-home-wide-card__footer">
          <button type="button" className="tessy-home-btn-inline" onClick={onOpen}>
            Ver workshop
          </button>
        </div>
      </div>
    </article>
  );
}

function HomeRepCard({ rep }: { rep: RepresentativeProfile }) {
  const image = visualUrl(representativeDisplayImageUrl(rep));
  const displayName = representativeDisplayName(rep);
  const showCompany = rep.companyName.trim()
    && rep.companyName.trim().toLowerCase() !== displayName.trim().toLowerCase();

  return (
    <article className="tessy-home-wide-card tessy-home-wide-card--action">
      <HomeMediaColumn
        imageUrl={image}
        fallbackCode={representativeInitials(displayName)}
        fallbackTint={companyTint(rep.companyName)}
        topBadge={rep.specialty ? (
          <span className="tessy-home-wide-card__badge tessy-home-wide-card__badge--top">{rep.specialty}</span>
        ) : undefined}
      />
      <div className="tessy-home-wide-card__body tessy-home-wide-card__body--stacked">
        <div className="tessy-home-wide-card__copy">
          <div className="tessy-home-card__label">Representante Comercial</div>
          <div className="tessy-home-card__title">{displayName}</div>
          {showCompany && <div className="tessy-home-card__meta">{rep.companyName}</div>}
          {representativeOfferSummary(rep) && (
            <div className="tessy-home-card__info">{representativeOfferSummary(rep)}</div>
          )}
          {rep.regionLabel && <div className="tessy-home-card__info">{rep.regionLabel}</div>}
        </div>
        <div className="tessy-home-wide-card__footer">
          <RepresentativeWhatsapp rep={rep} />
        </div>
      </div>
    </article>
  );
}

function HomeProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const image = catalogPhoto(product);

  return (
    <article className="tessy-home-wide-card tessy-home-wide-card--action">
      <HomeMediaColumn
        imageUrl={image}
        fallbackCode={companyInitials(product.companyName)}
        fallbackTint={companyTint(product.companyName)}
        topBadge={product.category ? (
          <span className="tessy-home-wide-card__badge tessy-home-wide-card__badge--top">{product.category}</span>
        ) : undefined}
      />
      <div className="tessy-home-wide-card__body tessy-home-wide-card__body--stacked">
        <div className="tessy-home-wide-card__copy">
          <div className="tessy-home-card__title">{product.name}</div>
          <div className="tessy-home-card__meta">{product.companyName}</div>
        </div>
        <div className="tessy-home-wide-card__footer">
          <button type="button" className="tessy-home-btn-inline" onClick={onOpen}>
            Ver detalhes
          </button>
        </div>
      </div>
    </article>
  );
}

function AvatarBubble({ photoUrl, initials, tint, size = 52 }: { photoUrl?: string; initials: string; tint: string; size?: number }) {
  if (photoUrl) {
    return (
      <div style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: `url(${photoUrl}) center/cover`,
        border: '2px solid #fff',
        boxShadow: '0 6px 16px rgba(80,90,120,0.12)',
        flexShrink: 0,
      }} />
    );
  }
  return <CompanyMark code={initials} tint={tint} size={size} radius={999} />;
}

function RepAvatar({ rep, size = 52 }: { rep: RepresentativeProfile; size?: number }) {
  const photo = representativeDisplayImageUrl(rep);
  const badge = representativeCompanyBadgeUrl(rep);
  const radius = size >= 56 ? 18 : 999;
  const displayName = representativeDisplayName(rep);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {photo ? (
        <div style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: `url(${photo}) center/cover`,
          border: '1px solid rgba(216,222,236,0.92)',
          boxShadow: '0 6px 16px rgba(80,90,120,0.1)',
        }} />
      ) : (
        <AvatarBubble
          initials={representativeInitials(displayName)}
          tint={companyTint(rep.companyName)}
          size={size}
        />
      )}
      {badge && (
        <div style={{
          position: 'absolute',
          right: -4,
          bottom: -4,
          width: Math.round(size * 0.42),
          height: Math.round(size * 0.42),
          borderRadius: 8,
          border: '2px solid #fff',
          background: `url(${badge}) center/cover`,
          boxShadow: '0 4px 10px rgba(80,90,120,0.12)',
        }} />
      )}
    </div>
  );
}

function HomeEventRow({ ev, onOpen }: { ev: Event; onOpen: () => void }) {
  const countdown = eventCountdown(ev);
  const dateBadge = `${dayNum(ev.date)} ${monthShort(ev.date)}`.trim();
  const image = catalogPhoto(ev);

  return (
    <button type="button" onClick={onOpen} className="tessy-home-wide-card" style={{ cursor: 'pointer', padding: 0 }}>
      <HomeMediaColumn
        imageUrl={image}
        fallbackCode={companyInitials(ev.companyName)}
        fallbackTint={companyTint(ev.companyName)}
        topBadge={<span className="tessy-home-wide-card__badge tessy-home-wide-card__badge--top">{eventFormat(ev)}</span>}
        bottomBadge={dateBadge ? (
          <span className="tessy-home-wide-card__badge tessy-home-wide-card__badge--bottom">{dateBadge}</span>
        ) : undefined}
      />
      <div className="tessy-home-wide-card__body">
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-blue)' }}>
          {ev.category || 'Evento'}
        </div>
        <div className="tessy-home-card__title" style={{ marginTop: 5 }}>{ev.title}</div>
        <div className="tessy-home-card__meta" style={{ marginTop: 6 }}>{locationText(ev.location)}</div>
      </div>
      <div className="tessy-home-wide-card__aside">
        {countdown && (
          <span style={{
            padding: '5px 8px',
            borderRadius: 6,
            background: 'var(--accent-soft)',
            color: 'var(--accent)',
            fontSize: 11,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}>
            {countdown}
          </span>
        )}
        <span style={{ color: 'var(--muted)', fontSize: 20, lineHeight: 1 }} aria-hidden>›</span>
      </div>
    </button>
  );
}

function PendingInboxBanner({ lead }: { lead: Lead }) {
  const { user, approveConnection, representatives } = useAuth();
  const rep = representatives.find(item => item.id === lead.itemId && item.companyId === lead.companyId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function approveNow() {
    if (!user?.whatsapp) {
      openProfileSettings();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await approveConnection(lead.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao aprovar.');
    } finally {
      setBusy(false);
    }
  }

  return <article className="do-request-card">
    <div className="doctor-invite-person">
      {rep?.photoUrl ? <img src={rep.photoUrl} alt="" /> : <CompanyMark code={companyInitials(lead.companyName)} tint="var(--accent-action)" size={44} />}
      <div><h3>{lead.companyName} quer se conectar</h3><p>{rep?.name || lead.itemName || 'Representante'}</p></div>
    </div>
    <button type="button" disabled={busy} onClick={() => void approveNow()}>{busy ? 'Aceitando…' : user?.whatsapp ? 'Aceitar convite' : 'Cadastrar WhatsApp'}</button>
    <p className="do-consent-note">Ao aceitar, você compartilha seu WhatsApp com esta empresa.</p>
    {error && <p role="alert">{error}</p>}
  </article>;
}

/* ─── Cards compactos de vitrine ─── */
function ProductMarketCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const hasPrice = /^r\$/i.test(product.price?.trim() ?? '');
  const isPartnership = product.listingType === 'partnership';
  return (
    <MarketCard
      image={catalogPhoto(product)}
      topLeft={<PhotoBadge color={isPartnership ? 'var(--accent)' : '#1EA97C'}>
        {isPartnership ? 'Parceria' : 'Produto'}
      </PhotoBadge>}
      highlight={hasPrice ? product.price : undefined}
      title={product.name}
      subtitle={`${product.companyName} • ${product.category}`}
      onClick={onOpen}
    />
  );
}

function EventMarketCard({ ev, onOpen }: { ev: Event; onOpen: () => void }) {
  const countdown = eventCountdown(ev);
  const dateBadge = `${dayNum(ev.date)} ${monthShort(ev.date)}`.trim();
  return (
    <MarketCard
      image={catalogPhoto(ev)}
      topLeft={dateBadge ? <PhotoBadge color="var(--accent)">{dateBadge}</PhotoBadge> : undefined}
      topRight={<PhotoBadge solid={false}>{eventFormat(ev)}</PhotoBadge>}
      title={ev.title}
      subtitle={`${ev.companyName} • ${locationText(ev.location)}`}
      tag={countdown ? <Chip color="var(--accent)">{countdown}</Chip> : undefined}
      onClick={onOpen}
    />
  );
}

function CourseMarketCard({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const displayDate = courseDisplayDate(course);
  const dateBadge = displayDate ? `${dayNum(displayDate)} ${monthShort(displayDate)}`.trim() : '';
  const countdown = displayDate ? eventCountdown({ date: displayDate, time: course.time }) : '';
  return (
    <MarketCard
      image={catalogPhoto(course)}
      topLeft={dateBadge ? <PhotoBadge color="#F58220">{dateBadge}</PhotoBadge> : <PhotoBadge color="#F58220">Workshop</PhotoBadge>}
      topRight={<PhotoBadge solid={false}>{modalityText(course.modality)}</PhotoBadge>}
      title={course.title}
      subtitle={`${course.companyName} • ${course.category}`}
      tag={countdown ? <Chip color="#F58220">{countdown}</Chip> : <Chip color="#F58220">Workshop</Chip>}
      onClick={onOpen}
    />
  );
}


/* ─── Representatives view ─── */
function RepresentativesView({
  tools,
  representatives,
  search,
  onSearchChange,
  doctorRegion,
}: {
  representatives: RepresentativeProfile[];
  search: string;
  onSearchChange: (value: string) => void;
  tools: (rep: RepresentativeProfile) => ReactNode;
  doctorRegion: string;
}) {
  return (
    <div>
      <img className="rep-cover" src="/catalogo/representantes.jpg" alt="" />
      <MarketHead title="Representantes" subtitle={doctorRegion} count={representatives.length} countWord="representante" />
      <SearchBar value={search} onChange={onSearchChange} placeholder="Nome, marca, produto ou cidade..." />
      {representatives.length === 0 ? (
        <Empty text="Nenhum representante encontrado." hint="Tente outra região, categoria ou termo de busca." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {representatives.map(rep => {
            return <article key={rep.id} style={{
              padding: 16,
              borderRadius: 20,
              background: '#fff',
              border: '1px solid rgba(216,222,236,0.92)',
              boxShadow: '0 10px 26px rgba(85,96,130,0.05)',
            }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <RepAvatar rep={rep} size={56} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Mono style={{ fontSize: 9, color: 'var(--accent)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>Representante Comercial</Mono>
                  <div style={{ marginTop: 4, fontSize: 16, fontWeight: 620, color: 'var(--ink)' }}>{representativeDisplayName(rep)}</div>
                  <div style={{ marginTop: 2, fontSize: 12.5, color: 'var(--muted)' }}>{rep.companyName}</div>
                  {representativeOfferSummary(rep) && (
                    <div style={{ marginTop: 4, fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.35 }}>
                      {representativeOfferSummary(rep)}
                    </div>
                  )}
                  <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <Chip color="#B9C1EA">{rep.specialty}</Chip>
                    {rep.regionLabel && <Chip color="#F58220">{rep.regionLabel}</Chip>}
                  </div>
                </div>
              </div>
              {tools(rep)}
              <RepresentativeWhatsapp rep={rep} />
            </article>;
          })}
        </div>
      )}
    </div>
  );
}

/* ─── WebsiteLink (link para site da empresa, exibido nos cards) ─── */
function WebsiteLink({ url }: { url?: string }) {
  if (!url) return null;
  let host = url;
  try { host = new URL(url).host.replace(/^www\./, ''); } catch { /* manter url original se inválida */ }
  return (
    <a
      href={url} target="_blank" rel="noopener noreferrer"
      onClick={e => e.stopPropagation()}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        marginTop: 6, padding: '4px 10px', borderRadius: 999,
        background: 'rgba(91,110,245,0.10)', border: '1px solid rgba(91,110,245,0.25)',
        color: 'var(--accent)', fontSize: 11, fontWeight: 600, textDecoration: 'none',
        maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}
    >
      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ flexShrink: 0 }}>
        <circle cx="8" cy="8" r="6.5" /><path d="M1.5 8h13M8 1.5c2 2.2 3 4.5 3 6.5s-1 4.3-3 6.5M8 1.5c-2 2.2-3 4.5-3 6.5s1 4.3 3 6.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      {host}
    </a>
  );
}

/* ─── EventCard (full banner) ─── */
function EventCard({ ev }: { ev: Event }) {
  const { registerInterest, registeredEventIds, addLead, leads } = useAuth();
  const [tint1, tint2] = categoryTint(ev.category);
  const registered = registeredEventIds.has(ev.id) || hasLeadInterest(leads, 'event', ev.id, 'event_interest');
  const effectiveRegisteredCount = registered ? Math.max(ev.registeredCount, 1) : ev.registeredCount;
  const totalSeats = ev.maxParticipants || 0;
  const remainingSeats = totalSeats > 0 ? Math.max(0, totalSeats - effectiveRegisteredCount) : 0;
  const pct = totalSeats > 0 ? Math.min(100, Math.round((effectiveRegisteredCount / totalSeats) * 100)) : 0;
  const full = pct >= 100;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const code = companyInitials(ev.companyName);

  async function handleInterest() {
    if ((full && !registered) || busy) return;
    setBusy(true);
    setErr('');
    try {
      if (registered) return;
      const result = await addLead({
        companyId: ev.companyId,
        companyName: ev.companyName,
        itemType: 'event',
        itemId: ev.id,
        itemName: ev.title,
        intent: 'event_interest',
        message: `Médico demonstrou interesse no evento ${ev.title}.`,
      });
      try {
        await registerInterest(ev.id);
      } catch (countErr) {
        console.warn('Interesse registrado, mas a contagem de vagas não foi atualizada.', countErr);
      }
      if (result.pointsAwarded > 0) {
        setErr('');
      }
    } catch (e) {
      setErr(formatLeadError(e instanceof Error ? e.message : ''));
    } finally {
      setBusy(false);
    }
  }

  const btnLabel = busy ? '...' : registered ? 'Interesse enviado' : full ? 'Esgotado' : `Avisar empresa (+${POINTS_PER_INTEREST} pts)`;
  const btnBg = full && !registered ? 'var(--chip)' : registered ? 'rgba(30,169,124,0.10)' : 'var(--accent)';
  const btnColor = full && !registered ? 'var(--muted)' : registered ? '#1EA97C' : '#fff';
  const btnBorder = registered ? '1px solid rgba(30,169,124,0.28)' : 'none';
  const btnCursor = (full && !registered) || busy || registered ? 'not-allowed' : 'pointer';
  const dateLabel = eventDateLabel(ev);
  const formatLabel = eventFormat(ev);
  const countdown = eventCountdown(ev);
  const eventStatus = full ? 'Inscrições encerradas' : 'Inscrições abertas';

  return (
    <BannerCard
      tint1={tint1}
      tint2={tint2}
      month={monthShort(ev.date)}
      day={dayNum(ev.date)}
      format={ev.category || 'Evento'}
      imageUrl={catalogPhoto(ev)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <CompanyMark code={code} tint={companyTint(ev.companyName)} size={22} radius={6} />
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{ev.companyName}</span>
        <VerifiedBadge size={10} />
      </div>
      <div style={{ marginBottom: 6, fontSize: 12, color: 'var(--accent)', fontWeight: 560, lineHeight: 1.35 }}>
        Para médicos que buscam atualização prática em {(ev.category || 'saúde').toLowerCase()}.
      </div>
      <div style={{ fontSize: 16, fontWeight: 560, letterSpacing: 0, lineHeight: 1.25, color: 'var(--ink)' }}>{ev.title}</div>
      {ev.description && (
        <div style={{ marginTop: 4, fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.35 }}>
          {ev.description}
        </div>
      )}
      {ev.website && <div><WebsiteLink url={ev.website} /></div>}
      <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Mono style={{ fontSize: 12, color: 'var(--ink)', letterSpacing: '0.06em' }}>
          {dateLabel}
        </Mono>
        <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.35 }}>
          {locationText(ev.location)} • {formatLabel}
        </div>
        {countdown && (
          <div style={{ fontSize: 12, color: full ? 'var(--danger)' : 'var(--accent)', fontWeight: 560 }}>
            {countdown}
          </div>
        )}
        <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.35 }}>
          {eventStatus} • Exclusivo médicos
        </div>
      </div>

      {/* seats */}
      <div style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <Mono style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Vagas</Mono>
          <Mono style={{ fontSize: 10, color: full ? 'var(--danger)' : 'var(--muted)' }}>
            {eventSeatText(totalSeats, remainingSeats)}
          </Mono>
        </div>
        <div style={{ height: 4, borderRadius: 999, background: 'var(--line)', overflow: 'hidden' }}>
          <div style={{ height: '100%', borderRadius: 999, background: full ? 'var(--danger)' : tint1, width: `${pct}%`, transition: 'width 0.4s' }} />
        </div>
      </div>

      {err && (
        <div style={{
          marginTop: 10, padding: '8px 10px', borderRadius: 8,
          background: 'rgba(232,69,69,0.08)', color: 'var(--danger)', fontSize: 12,
        }}>
          {err}
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <button
          onClick={handleInterest}
          disabled={(full && !registered) || busy || registered}
          style={{
            width: '100%', padding: '11px 0', borderRadius: 12, border: btnBorder,
            background: btnBg, color: btnColor,
            fontSize: 13, fontWeight: 560, cursor: btnCursor,
            transition: 'all 0.2s',
          }}
        >
          {btnLabel}
        </button>
      </div>
    </BannerCard>
  );
}

/* ─── ProductCard ─── */
function ProductCard({ product }: { product: Product }) {
  const { user, addLead, leads, representatives: registeredReps } = useAuth();
  const contactRep = registeredReps.find(rep => rep.companyId === product.companyId
    && matchesSegment(rep, product.segment ?? product.category) && buildWhatsappLink(rep.whatsapp));
  const contactHref = buildWhatsappLink(contactRep?.whatsapp || product.companyWhatsapp,
    `Olá! Vi ${product.name} na Tessy e gostaria de saber mais.`);
  const [leadSent, setLeadSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [tint1] = categoryTint(product.category);
  const code = companyInitials(product.companyName);
  const intent = product.listingType === 'partnership' ? 'instagram_partnership' : 'sample_request';
  const existingInterest = leads.find(lead => lead.itemType === 'product' && lead.itemId === product.id && lead.intent === intent);
  const interestSent = leadSent || Boolean(existingInterest);

  const [leadError, setLeadError] = useState('');

  async function sendProductInterest() {
    if (interestSent || sending) return;
    if (!user?.whatsapp) { openProfileSettings(); return; }
    setLeadError('');
    setSending(true);
    try {
      const result = await addLead({
        companyId: product.companyId,
        companyName: product.companyName,
        itemType: 'product',
        itemId: product.id,
        itemName: product.name,
        intent,
        contactConsentVersion: 'product-contact-v1',
        message: 'Médico pediu amostra, material científico e condições comerciais.',
      });
      setLeadSent(true);
      if (result.pointsAwarded > 0) {
        setLeadError('');
      }
    } catch (e) {
      setLeadSent(false);
      setLeadError(e instanceof Error ? e.message : 'Erro ao registrar interesse.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{
      background: 'var(--card)',
      borderRadius: 18,
      border: '1px solid var(--line)',
      boxShadow: '0 2px 12px rgba(90,80,130,0.06)',
      overflow: 'hidden',
    }}>
      <div style={{
        height: 88,
        padding: 12,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        background: catalogPhoto(product)
          ? `linear-gradient(135deg, rgba(18,24,40,0.38), rgba(74,168,255,0.18)), url(${catalogPhoto(product)}) center/cover`
          : 'linear-gradient(135deg, rgba(245,130,32,0.16), rgba(185,193,234,0.24))',
      }}>
        <span style={{
          padding: '5px 9px',
          borderRadius: 999,
          background: 'rgba(255,255,255,0.84)',
          color: 'var(--ink)',
          fontSize: 10,
          fontWeight: 560,
          letterSpacing: '0.04em',
        }}>
          {product.imageUrl?.trim() ? "Produto recomendado" : "Imagem ilustrativa"}
        </span>
      </div>
      <div style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <CompanyMark code={code} tint={companyTint(product.companyName)} size={44} radius={10} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, color: 'var(--ink-2)', fontWeight: 560 }}>{product.companyName}</span>
              <VerifiedBadge size={11} />
            </div>
            <h2 style={{ marginTop: 7, fontSize: 20, fontWeight: 560, letterSpacing: 0, color: 'var(--ink)', lineHeight: 1.1 }}>
              {product.name}
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 7, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Chip color={tint1}>{product.category}</Chip>
          <Chip color="#1EA97C">Amostra</Chip>
          {product.price && <Chip color="var(--accent-ink)">{product.price}</Chip>}
        </div>

        <div style={{ marginTop: 14 }}>
          <Mono style={{ display: 'block', fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 6 }}>
            Produto
          </Mono>
          <div style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.45, fontWeight: 600 }}>
            {product.description}
          </div>
        </div>

        <div style={{
          marginTop: 13,
          padding: '11px 12px',
          borderRadius: 12,
          background: 'rgba(245,130,32,0.06)',
          border: '1px solid rgba(245,130,32,0.16)',
        }}>
          <Mono style={{ display: 'block', fontSize: 9, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 5 }}>
            Próximo passo
          </Mono>
          <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.45 }}>
            {product.availableFor || 'Peça amostra, materiais e fale com o representante da empresa.'}
          </div>
        </div>

        {product.website && <div style={{ marginTop: 8 }}><WebsiteLink url={product.website} /></div>}

        <div style={{ marginTop: 14 }}>
          {contactHref ? <a className="doctor-whatsapp" href={contactHref} target="_blank" rel="noopener noreferrer"
            onClick={() => { if (user?.whatsapp) void sendProductInterest(); }}>
            <WhatsappLogo size={21} weight="fill" aria-hidden="true" /> WhatsApp direto
          </a> : <button
            type="button"
            disabled={interestSent || sending}
            onClick={() => { void sendProductInterest(); }}
            style={{
              width: '100%',
              padding: '13px 12px', borderRadius: 12, border: 'none',
              background: interestSent ? 'rgba(30,169,124,0.10)' : 'var(--accent)',
              color: interestSent ? '#1EA97C' : '#fff',
              fontSize: 14, fontWeight: 650,
              cursor: interestSent ? 'default' : 'pointer',
            }}>
            {sending ? 'Enviando…' : interestSent ? (existingInterest?.connectionStatus === 'approved' ? 'Conexão aceita' : 'Interesse enviado') : user?.whatsapp ? 'Quero conhecer' : 'Cadastrar WhatsApp'}
          </button>}
          <p style={{ marginTop: 8, fontSize: 11.5, lineHeight: 1.35, color: 'var(--muted)' }}>
            {contactHref && (interestSent || !user?.whatsapp) ? 'Converse diretamente pelo WhatsApp.' : interestSent ? (existingInterest?.connectionStatus === 'approved' ? 'A empresa já pode conversar com você.' : 'Aguarde o retorno da empresa.') : `Ao continuar, você autoriza a ${product.companyName} a falar com você pelo WhatsApp sobre este produto.`}
          </p>
        </div>
        {leadError && (
          <div style={{ marginTop: 8, fontSize: 12, color: '#F25C54', lineHeight: 1.35 }}>{leadError}</div>
        )}
      </div>
    </div>
  );
}

/* ─── CourseCard (full) ─── */
function CourseCard({ course }: { course: Course }) {
  const { addLead, leads } = useAuth();
  const [tint1, tint2] = categoryTint(course.category);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const code = companyInitials(course.companyName);
  const displayDate = courseDisplayDate(course);
  const schedule = { date: displayDate, time: course.time };
  const dateLabel = displayDate ? eventDateLabel(schedule) : 'Data a confirmar';
  const countdown = displayDate ? eventCountdown(schedule) : '';
  const placeLabel = course.location?.trim() || (course.modality === 'online' ? 'Online' : 'Local a confirmar');
  const formatLabel = modalityText(course.modality);
  const bannerLabel = course.category === 'Outros' ? 'CAPACITAÇÃO' : course.category;
  const interestSent = sent || hasLeadInterest(leads, 'course', course.id, 'course_interest');

  const [leadError, setLeadError] = useState('');

  async function sendCourseInterest() {
    if (interestSent || sending) return;
    setLeadError('');
    setSending(true);
    try {
      await addLead({
        companyId: course.companyId,
        companyName: course.companyName,
        itemType: 'course',
        itemId: course.id,
        itemName: course.title,
        intent: 'course_interest',
        message: `Médico demonstrou interesse em ${course.title}.`,
      });
      setSent(true);
    } catch (e) {
      setSent(false);
      setLeadError(e instanceof Error ? e.message : 'Erro ao registrar interesse.');
    } finally {
      setSending(false);
    }
  }

  return (
    <BannerCard
      tint1={tint1}
      tint2={tint2}
      month={displayDate ? monthShort(displayDate) : undefined}
      day={displayDate ? dayNum(displayDate) : undefined}
      format={bannerLabel}
      imageUrl={catalogPhoto(course)}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
        <CompanyMark code={code} tint={companyTint(course.companyName)} size={22} radius={6} />
        <span style={{ fontSize: 12, color: 'var(--muted)' }}>{course.companyName}</span>
        <ModalityBadge modality={course.modality} />
      </div>
      <div style={{ fontSize: 16, fontWeight: 560, letterSpacing: 0, color: 'var(--ink)' }}>{course.title}</div>
      {course.website && <div><WebsiteLink url={course.website} /></div>}
      <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 5, lineHeight: 1.5 }}>{course.description}</div>
      <div style={{ marginTop: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Mono style={{ fontSize: 12, color: 'var(--ink)', letterSpacing: '0.06em' }}>
          {dateLabel}
        </Mono>
        <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.35 }}>
          {placeLabel} • {formatLabel}
        </div>
        {countdown && (
          <div style={{ fontSize: 12, color: countdown === 'Evento encerrado' ? 'var(--danger)' : 'var(--accent)', fontWeight: 560 }}>
            {countdown}
          </div>
        )}
        <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.35 }}>
          Inscrições abertas • Exclusivo médicos
        </div>
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {[
          { label: 'INSTRUTOR', val: course.instructor || 'A confirmar' },
          { label: 'DURAÇÃO', val: course.duration || 'A confirmar' },
          { label: 'PREÇO', val: course.price || 'Sob consulta' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
            <Mono style={{ fontSize: 9, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.14em', flexShrink: 0 }}>
              {r.label}
            </Mono>
            <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>{r.val}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <button
          type="button"
          disabled={interestSent || sending}
          onClick={() => {
            void sendCourseInterest();
          }}
          style={{
            width: '100%', padding: '11px 0', borderRadius: 12, border: 'none',
            background: interestSent
              ? 'rgba(30,169,124,0.10)'
              : 'linear-gradient(135deg, var(--accent-ink) 0%, var(--accent) 100%)',
            color: interestSent ? '#1EA97C' : '#fff',
            fontSize: 13, fontWeight: 560,
            cursor: interestSent ? 'not-allowed' : 'pointer',
          }}>
          {sending ? 'Enviando…' : interestSent ? 'Interesse enviado' : `Avisar empresa (+${POINTS_PER_INTEREST} pts)`}
        </button>
        {leadError && (
          <div style={{ marginTop: 8, fontSize: 12, color: '#F25C54', lineHeight: 1.35, textAlign: 'center' }}>{leadError}</div>
        )}
      </div>
    </BannerCard>
  );
}

/* ─── Shared ─── */
function GlobalSearchSheet({
  logos,
  open,
  query,
  onQueryChange,
  onClose,
  companies,
  events,
  courses,
  onOpenCourse,
  products,
  representatives,
  onOpenCompany,
  onOpenEvent,
  onOpenProduct,
  onOpenRep,
}: {
  open: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  logos: Record<string, string>;
  companies: CompanyMatch[];
  events: Event[];
  courses: Course[];
  onOpenCourse: (course: Course) => void;
  products: Product[];
  representatives: RepresentativeProfile[];
  onOpenCompany: (name: string) => void;
  onOpenEvent: (ev: Event) => void;
  onOpenProduct: (product: Product) => void;
  onOpenRep: (rep: RepresentativeProfile) => void;
}) {
  const q = query.trim().toLowerCase();
  const companyHits = companies.filter(co => matchesCatalogQuery(q, co.name)).slice(0, 4);
  const eventHits = events.filter(e => matchesCatalogQuery(q, e.title, e.companyName, e.category, e.description, e.location, 'evento eventos')).slice(0, 4);
  const courseHits = courses.filter(c => matchesCatalogQuery(q, c.title, c.companyName, c.description, c.modality, 'curso workshop')).slice(0, 4);
  const productHits = products.filter(p => matchesCatalogQuery(q, p.name, p.companyName, p.category, p.description)).slice(0, 4);
  const repHits = representatives.filter(r => matchesCatalogQuery(q, r.companyName, r.repLabel, r.specialty, r.regionLabel, 'representante')).slice(0, 4);
  const empty = companyHits.length + eventHits.length + productHits.length + repHits.length + courseHits.length === 0;

  return (
    <Sheet open={open} onClose={onClose} label="Buscar na Tessy" centered>
      <div className="experience-search-body">
        <SearchBar
          value={query}
          onChange={onQueryChange}
          placeholder="Pesquisar no catálogo"
        />
        <div className="experience-search-results">
        {!q ? (
          <p className="experience-muted">Busque empresas, produtos, eventos, cursos ou representantes.</p>
        ) : empty ? (
          <p role="status" style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
            Nenhum resultado para essa busca.
          </p>
        ) : (
          <>
            {companyHits.length > 0 && (
              <div className="tessy-global-search__group">
                <div className="tessy-global-search__group-title">Empresas</div>
                {companyHits.map(co => (
                  <button key={co.id} type="button" className="tessy-global-search__hit" onClick={() => onOpenCompany(co.name)}><img className="result-photo" src={logos[co.id] || "/catalogo/representantes.jpg"} alt="" />
                    <div className="tessy-global-search__hit-title">{co.name}</div>
                    <div className="tessy-global-search__hit-meta">
                      {co.products.length} produtos · {co.events.length + co.courses.length} eventos
                    </div>
                  </button>
                ))}
              </div>
            )}
            {eventHits.length > 0 && (
              <div className="tessy-global-search__group">
                <div className="tessy-global-search__group-title">Eventos</div>
                {eventHits.map(ev => (
                  <button key={ev.id} type="button" className="tessy-global-search__hit" onClick={() => onOpenEvent(ev)}><img className="result-photo" src={catalogPhoto(ev)} alt="" />
                    <div className="tessy-global-search__hit-title">{ev.title}</div>
                    <div className="tessy-global-search__hit-meta">{ev.companyName}</div>
                  </button>
                ))}
              </div>
            )}
            {productHits.length > 0 && (
              <div className="tessy-global-search__group">
                <div className="tessy-global-search__group-title">Produtos</div>
                {productHits.map(p => (
                  <button key={p.id} type="button" className="tessy-global-search__hit" onClick={() => onOpenProduct(p)}><img className="result-photo" src={catalogPhoto(p)} alt="" />
                    <div className="tessy-global-search__hit-title">{p.name}</div>
                    <div className="tessy-global-search__hit-meta">{p.companyName}</div>
                  </button>
                ))}
              </div>
            )}
            {courseHits.length > 0 && <div className="tessy-global-search__group"><h3 className="tessy-global-search__group-title">Cursos e workshops</h3>{courseHits.map(course => <button key={course.id} type="button" className="tessy-global-search__hit" onClick={() => onOpenCourse(course)}><img className="result-photo" src={catalogPhoto(course)} alt="" /><strong>{course.title}</strong><span>{course.companyName} · {modalityText(course.modality)}</span></button>)}</div>}
            {repHits.length > 0 && (
              <div className="tessy-global-search__group">
                <div className="tessy-global-search__group-title">Contatos</div>
                {repHits.map(r => (
                  <button key={r.id} type="button" className="tessy-global-search__hit" onClick={() => onOpenRep(r)}><img className="result-photo" src={representativeDisplayImageUrl(r) || "/catalogo/representantes.jpg"} alt="" />
                    <div className="tessy-global-search__hit-title">{representativeDisplayName(r)}</div>
                    <div className="tessy-global-search__hit-meta">{r.companyName}</div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        </div>
      </div>
    </Sheet>
  );
}

function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="tessy-search">
      <svg className="tessy-search__icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="7" cy="7" r="5.5"/><path d="M11 11l3.5 3.5" strokeLinecap="round"/>
      </svg>
      <input
        type="search"
        className="tessy-search__input"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder || "Buscar na Tessy"}
      />
    </div>
  );
}

function Empty({
  text,
  hint,
  actionLabel,
  onAction,
}: {
  text: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="tessy-panel" style={{
      padding: '22px 16px', textAlign: 'center',
      color: 'var(--muted)', fontSize: 12.5,
    }}>
      <div style={{
        width: 44,
        height: 44,
        margin: '0 auto 12px',
        borderRadius: 14,
        background: 'linear-gradient(145deg, rgba(245,130,32,0.14), rgba(91,143,232,0.14))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 18,
        color: 'var(--accent)',
      }}>
        ···
      </div>
      <div style={{ color: 'var(--ink)', fontWeight: 600, fontSize: 14 }}>{text}</div>
      {hint && (
        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--muted)', lineHeight: 1.4 }}>
          {hint}
        </div>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          style={{
            marginTop: 14,
            padding: '9px 14px',
            borderRadius: 12,
            border: 'none',
            background: 'var(--brand-gradient)',
            color: '#fff',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 8px 18px rgba(245,130,32,0.22)',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
