import { useState } from 'react';
import { Users, Package, CalendarBlank, Heart, MagnifyingGlass, MapPin, ArrowDown, UserCircle } from '@phosphor-icons/react';
import './tessy-landing.css';

const clients = [
  { name: 'Round Lab', src: '/clients/round-lab.svg' },
  { name: 'TIRTIR', src: '/clients/tirtir.svg' },
  { name: 'd’Alba', src: '/clients/dalba.svg' },
  { name: 'VT Cosmetics', src: '/clients/vt-cosmetics.svg' },
  { name: 'Torriden', src: '/clients/torriden.svg' },
  { name: 'SKIN1004', src: '/clients/skin1004.svg' },
  { name: 'Dr. Althea', src: '/clients/dr-althea.svg' },
];

function BrandStrip() {
  const [paused, setPaused] = useState(false);
  return (
    <section id="clientes" className="ty-brands" aria-labelledby="ty-brands-title">
      <div className="ty-brand-heading">
        <h2 id="ty-brands-title">Marcas na Tessy</h2>
        <button type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Retomar rolagem das marcas' : 'Pausar rolagem das marcas'}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M4 2v12l10-6z' : 'M4 2h3v12H4zM9 2h3v12H9z'} />
          </svg>
        </button>
      </div>
      <div className="ty-brand-window">
        <div className="ty-brand-track" style={{ animationPlayState: paused ? 'paused' : 'running' }}>
          {[0, 1, 2].map(copy => (
            <ul key={copy} aria-hidden={copy !== 0}>
              {clients.map(brand => (
                <li key={brand.src}><img src={brand.src} alt={copy === 0 ? brand.name : ''} /></li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

const resources = [
  {
    icon: Users, title: 'Representantes',
    text: 'Procure pelo nome da marca, produto ou cidade. No exemplo, alterne entre São Paulo e Santos para ver quem atende em cada local.',
    rows: [],
  },
  {
    icon: Package, title: 'Produtos e equipamentos',
    text: 'Consulte a descrição e as condições informadas pela empresa. Pelo WhatsApp, pergunte sobre preços ou solicite uma demonstração.',
    rows: [['Laser fracionado', 'Luméa · Demonstração sob consulta'], ['Dermatoscópio digital', 'Visia Sul · Solicite um orçamento']],
  },
  {
    icon: CalendarBlank, title: 'Cursos e eventos',
    text: 'Veja quando e onde acontecem os próximos workshops e congressos. Nos cursos, consulte o instrutor e a duração antes de decidir.',
    rows: [['Workshop de lasers', '12 de março · São Paulo · 4 horas'], ['Simpósio de dermatologia', '18 de abril · Santos · Presencial']],
  },
  {
    icon: Heart, title: 'Favoritos e histórico',
    text: 'Use o coração para salvar o que interessa. Esqueceu o nome de um equipamento? Abra “Vistos recentemente” para encontrá-lo de novo.',
    rows: [['Favoritos', 'Ana Martins · Representante da Luméa'], ['Vistos recentemente', 'Dermatoscópio digital · Visia Sul']],
  },
];

function ResourceGuide() {
  const [selected, setSelected] = useState(0);
  const current = resources[selected];
  return (
    <section className="demo pad" id="recursos">
      <div>
        <h2>O que você encontra na Tessy?</h2>
        <div className="ty-options" role="group" aria-label="Explorar funções">
          {resources.map(({ title, icon: Icon }, index) => (
            <button key={title} type="button" aria-pressed={selected === index}
              onClick={() => setSelected(index)}>
              <Icon size={24} aria-hidden="true" />{title}
            </button>
          ))}
        </div>
        <p aria-live="polite">{current.text}</p>
        <a className="btn" href="/cadastro?perfil=medico">Criar meu perfil médico</a>
      </div>
      <div className="phone" aria-label="Demonstração da plataforma">
        <i></i><b className="logo"><img src="/tessy-icon.png?v=brand-gradient-20260502" width="40" height="40" alt=""/><span className="tessy-wordmark">tessy</span></b>
        <div hidden={selected !== 0}>
            <h3>Representantes</h3>
            <div className="search">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor">
                <circle cx="8" cy="8" r="6"/>
                <path d="M12.5 12.5L18 18"/>
              </svg> Luméa</div>
            <fieldset>
              <legend>Exemplo de busca por cidade</legend>
              <input type="radio" name="cidade" id="sp" defaultChecked/>
              <label htmlFor="sp">São Paulo</label>
              <input type="radio" name="cidade" id="sts"/>
              <label htmlFor="sts">Santos</label>
              <div className="results" aria-live="polite">
                <div className="capital">
                  <div>
                    <b>Ana Martins</b>
                    <small>Luméa · Itaim Bibi</small>
                  </div>
                  <div>
                    <b>Rafael Alves</b>
                    <small>Luméa · Moema</small>
                  </div>
                </div>
                <div className="santos">
                  <div>
                    <b>Luiza Braga</b>
                    <small>Luméa · Gonzaga</small>
                  </div>
                  <div>
                    <b>João Lima</b>
                    <small>Luméa · Boqueirão</small>
                  </div>
                </div>
              </div>
            </fieldset>
        </div>
        {selected !== 0 && (
          <div className="ty-sample">
            <h3>{current.title}</h3>
            {current.rows.map(([title, detail]) => (
              <div key={title}><current.icon size={25} aria-hidden="true" />
                <b>{title}</b><small>{detail}</small>
              </div>
            ))}
          </div>
        )}
        <small>Exemplo com dados fictícios</small>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="ty" id="topo">
      <header>
        <a className="logo" href="#topo"><img src="/tessy-icon.png?v=brand-gradient-20260502" width="40" height="40" alt=""/><span className="tessy-wordmark">tessy</span></a>
        <nav>
          <a href="#como-funciona">Como funciona</a>
          <a href="#recursos">Funcionalidades</a>
          <a href="#representantes">Para representantes</a>
          <a href="#faq">Dúvidas</a>
        </nav>
        <a className="btn line" href="/entrar">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
            style={{ marginRight: 7, flexShrink: 0 }}>
            <circle cx="12" cy="7.5" r="4" />
            <path d="M4.5 20.5c.3-4.2 3-6.4 7.5-6.4s7.2 2.2 7.5 6.4" />
          </svg>
          Entrar
        </a>
      </header>
      <main>
        <section className="feature hero" id="proposito">
          <figure>
            {/* https://www.pexels.com/photo/5327653/ */}
            <img src="/tessy/consultorio-5327653.webp" alt="Dois profissionais de saúde conversam ao lado de um notebook" width="1550" height="1033"/>
            <a className="ty-tour" href="#recursos"><MapPin size={22} aria-hidden="true"/>Ver busca por cidade<ArrowDown size={18} aria-hidden="true"/></a>
          </figure>
          <div>
            <h1>A indústria médica<br/><span>ao seu alcance.</span></h1>
            <p>Encontre representantes de marcas médicas na sua região e fale pelo WhatsApp sobre produtos, preços e demonstrações.</p>
            <div className="actions">
              <a className="btn" href="/cadastro?perfil=medico">Sou médico</a>
              <a className="btn line" href="/cadastro?perfil=representante">Sou representante</a>
            </div>
          </div>
        </section>
        <BrandStrip />
        <section className="pad" id="como-funciona">
          <h2>Como falar com um representante?</h2>
          <div className="steps">
            <article>
              <div className="ty-example" aria-hidden="true">
                <div className="ty-query"><MagnifyingGlass size={21}/>Laser fracionado</div>
              </div>
              <h3>
                <span>01</span> Encontre</h3>
              <p>Crie seu perfil médico. Em “Buscar”, digite o nome de uma marca ou de um equipamento.</p>
            </article>
            <article>
              <div className="ty-example" aria-hidden="true">
                <div className="ty-contact"><UserCircle size={38} weight="duotone"/><div><strong>Ana Martins</strong><small>Itaim Bibi, São Paulo</small></div></div>
              </div>
              <h3>
                <span>02</span> Escolha</h3>
              <p>Confira as regiões atendidas e escolha o representante que cobre a cidade do seu consultório.</p>
            </article>
            <article>
              <div className="ty-example ty-dialog" aria-hidden="true">
                <div>Posso ver o laser em ação?</div>
                <div>Claro! Quinta às 14h?</div>
              </div>
              <h3>
                <span>03</span> Converse</h3>
              <p>Toque em “WhatsApp direto” para tirar dúvidas, pedir um orçamento ou combinar uma visita.</p>
            </article>
          </div>
        </section>
        <ResourceGuide />
        <section className="feature rep" id="representantes">
          <figure>
            {/* https://www.pexels.com/photo/3760263/ */}
            <img loading="lazy" src="/tessy/telefone-3760263.webp" alt="Profissional ao telefone em uma mesa de trabalho" width="1550" height="1033"/>
          </figure>
          <div>
            <h2>Você representa<br/>uma marca?</h2>
            <p>Mostre aos médicos o que sua empresa oferece e quem atende em cada região.</p>
            <ul className="ty-business">
              <li><strong>Equipe comercial</strong>Cadastre os representantes, o WhatsApp e as regiões de atendimento de cada um.</li>
              <li><strong>Catálogo</strong>Apresente produtos e equipamentos com descrição, condições e formas de solicitar uma demonstração.</li>
              <li><strong>Capacitações</strong>Divulgue cursos e eventos com datas, locais e informações para os participantes.</li>
            </ul>
            <a className="btn" href="/cadastro?perfil=representante">Cadastrar meu perfil</a>
          </div>
        </section>
        <section className="pad faq" id="faq">
          <h2>Dúvidas frequentes</h2>
          <div>
            <details open>
              <summary>Quem pode usar a Tessy?</summary>
              <p>Médicos que procuram produtos e equipamentos para a prática clínica e representantes das empresas que os oferecem.</p>
            </details>
            <details>
              <summary>Quem pode ver meu WhatsApp?</summary>
              <p>Você autoriza o compartilhamento ao aceitar um convite ou confirmar que deseja receber contato. Se preferir iniciar a conversa, o representante verá seu número quando você enviar a mensagem pelo WhatsApp.</p>
            </details>
            <details>
              <summary>Preciso esperar um convite para conversar?</summary>
              <p>Quando houver um número cadastrado, selecione “WhatsApp direto” no perfil do representante ou nos detalhes do produto. Você decide se quer enviar a mensagem.</p>
            </details>
            <details>
              <summary>Como cadastro minha empresa?</summary>
              <p>Selecione “Sou representante”, informe o segmento da empresa e complete os dados de atendimento no painel. <a href="/para-empresas">Saiba mais sobre o cadastro de empresas.</a>
              </p>
            </details>
          </div>
        </section>
        <section className="join">
          <h2>Crie seu perfil</h2>
          <div className="actions">
            <a className="btn" href="/cadastro?perfil=medico">Sou médico</a>
            <a className="btn line" href="/cadastro?perfil=representante">Sou representante</a>
          </div>
        </section>
      </main>
      <footer>
        <a href="#topo" className="logo"><img src="/tessy-icon.png?v=brand-gradient-20260502" width="40" height="40" alt=""/><span className="tessy-wordmark">tessy</span></a>
        <a href="/para-empresas">Para empresas</a>
        <a href="/termos">Termos de uso</a>
        <a href="/privacidade">Privacidade</a>
        <a href="mailto:contato@tessybr.com">Contato</a>
      </footer>
    </div>
  );
}
