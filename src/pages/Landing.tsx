import './tessy-landing.css';

export default function Landing() {
  return (
    <div className="ty" id="topo">
      <header>
        <a className="logo" href="#topo">tessy</a>
        <nav>
          <a href="#como-funciona">Como funciona</a>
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
          <img src="/tessy/capa.webp" alt="Representante apresenta um produto a uma médica no consultório" width="1002" height="887"/>
          <div>
            <h1>A indústria médica<br/>ao seu alcance.</h1>
            <p>Encontre na sua região os representantes das marcas da sua especialidade.</p>
            <div className="actions">
              <a className="btn" href="/cadastro?perfil=medico">Sou médico</a>
              <a className="btn line" href="/cadastro?perfil=representante">Sou representante</a>
            </div>
          </div>
        </section>
        <section className="pad" id="como-funciona">
          <h2>Como funciona a Tessy?</h2>
          <div className="steps">
            <article>
              <img loading="lazy" src="/tessy/busca.webp" alt="" />
              <h3>
                <span>01</span> Encontre</h3>
              <p>Busque por marca ou especialidade.</p>
            </article>
            <article>
              <img loading="lazy" src="/tessy/contato.webp" alt="" />
              <h3>
                <span>02</span> Escolha</h3>
              <p>Confira quem atende a sua região.</p>
            </article>
            <article>
              <img loading="lazy" src="/tessy/visita.webp" alt="" />
              <h3>
                <span>03</span> Converse</h3>
              <p>Tire dúvidas ou combine uma visita pelo WhatsApp.</p>
            </article>
          </div>
        </section>
        <section className="demo pad" id="recursos">
          <div>
            <h2>Quem atende<br/>a sua região?</h2>
            <p>Escolha uma cidade no exemplo e veja como a lista de representantes muda.</p>
            <a className="btn" href="/cadastro?perfil=medico">Buscar representantes</a>
          </div>
          <div className="phone">
            <i>
            </i><b className="logo">tessy</b>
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
            <small>Marca e perfis ilustrativos</small>
          </div>
        </section>
        <section className="feature rep" id="representantes">
          <img loading="lazy" src="/tessy/representante.webp" alt="Representante comercial consultando o celular" width="950" height="887"/>
          <div>
            <h2>Você representa<br/>uma marca?</h2>
            <p>Informe as marcas que representa e as regiões que atende para que os médicos encontrem você.</p>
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
              <summary>Como encontro uma marca?</summary>
              <p>Entre como médico, procure a marca na busca e confira a região de atendimento de cada representante.</p>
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
        <a href="#topo" className="logo">tessy</a>
        <a href="/para-empresas">Para empresas</a>
        <a href="/termos">Termos de uso</a>
        <a href="/privacidade">Privacidade</a>
        <a href="mailto:contato@tessybr.com">Contato</a>
      </footer>
    </div>
  );
}
