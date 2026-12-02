# Tessy — revisão da experiência

final result: passed

## Escopo e fonte visual

Reestruturação de um produto existente: descoberta e contatos para médicos; atendimento de interesses, publicações e gestão para empresas. A referência orienta a linguagem visual, adaptada ao catálogo médico e às permissões existentes; não é uma reprodução do aplicativo de eventos ou de sua suposta IA.

Fonte: `/var/folders/88/gkpqrj3x0872jz9y4rlh3vm00000gp/T/codex-clipboard-7d6a490d-7f46-4f6e-bf0f-c36014a230ac.png` (2100 × 4500 px).

Implementação: componentes reais em prévia local com dados fictícios identificados, `http://127.0.0.1:4174/`. Sem gravações de teste no Supabase de produção.

## Evidências comparadas

- Comparação conjunta da referência e início médico: `/Users/Silvio/Documents/Codex/2026-12-01/tes/work/design-comparison.png`.
- Comparação conjunta focada nos resultados: `/Users/Silvio/Documents/Codex/2026-12-01/tes/work/design-comparison-results.png`.
- Captura do catálogo final: `/Users/Silvio/Documents/Codex/2026-12-01/tes/work/catalog-final.png`.
- Inícios finais: `/Users/Silvio/Documents/Codex/2026-12-01/tes/outputs/tessy-medico-celular.png`, `tessy-medico-desktop.png`, `tessy-empresa-celular.png`, `tessy-empresa-desktop.png` no mesmo diretório.

Viewports CSS: 390 × 844, 1280 × 900 e 1280 × 720; verificação adicional a 320 × 740. Captura mobile retornada pelo navegador: 375 × 812 px; desktop final: 1265 × 712 px. O navegador reduz a captura em relação ao viewport solicitado. O recorte da referência (1425,245)-(1955,1320) foi reduzido proporcionalmente para 390 px de largura; comparação de direção visual, sem reivindicar equivalência pixel a pixel. Moldura física e notch não são componentes do app web. Estado comparado: início sem diálogo aberto; resultados em lista. Conteúdo, idioma e quantidade de opções diferem intencionalmente.

## Superfícies de fidelidade

- Tipografia: Helvetica Neue/Helvetica/Arial, próxima da sans da referência. Pergunta principal com hierarquia forte, rótulos explícitos e descrição menor. A referência não identifica a família original. Quebras de texto verificadas nos dois tamanhos principais.
- Espaçamento: escolhas em linhas arredondadas, ícones circulares pastel, respiro entre ações. No desktop, duas colunas distribuem descoberta e próximos contatos. Navegação persistente com quatro destinos.
- Cores: superfície branca/verde muito claro; ação principal verde escuro; ícones rosa, azul, verde e violeta. Símbolo Tessy preservado; sufixo verde .app removido conforme pedido.
- Imagens: imagens reais do catálogo continuam sendo utilizadas. Publicação sem foto usa ícone de categoria, sem inventar produto ou empresa. Fotos de eventos da referência não pertencem ao catálogo e não foram copiadas. Ícones da biblioteca Phosphor.
- Conteúdo: tarefas em português, confirmação e falha explícitas, contatos condicionados à autorização. Sem percentuais fictícios de compatibilidade, vendas ou datas de cursos inferidas.

## Histórico de ajustes

1. P2: início móvel muito alto colocava a busca atrás da navegação. Reduzidos espaços e altura das escolhas. Evidência pós-ajuste: `tessy-medico-celular.png`.
2. P2: resultados usavam grandes áreas vazias de imagem; depois, uma regra legada ainda mantinha a coluna vertical. Corrigidos thumbnail, flex-direction e densidade. Evidência pós-ajuste: `catalog-final.png` e comparação focada.
3. P2: início desktop deixava busca sob a barra inferior. Ajustados título, espaço superior e altura das escolhas. Evidência pós-ajuste: `tessy-medico-desktop.png`.
4. P2: detalhes sem controle de foco/fechamento explícito. Adicionados botão de fechar, Escape, ciclo de Tab, restauração de foco e pilha de diálogos; ações do fundo ficam inativas enquanto o diálogo está aberto.
5. P2: cursos sem instrutor exibiam `undefined`; cursos sem data ganhavam data presumida. Agora mostram valores a confirmar.
6. P2: barra de publicação em portal não recebia a regra responsiva. Corrigido seletor para o portal no body.

7. P2: em janelas desktop de 720 px de altura, a navegação inferior cobria parcialmente a ação de publicar. Acima de 1000 px de largura, a navegação agora fica no topo, com rótulos completos. Barra inferior preservada no celular. Evidência: capturas desktop finais.

Sem P0/P1/P2 pendentes nos fluxos revisados.

## Validação funcional

- Busca “quero workshop de cardiologia” encontra o curso e abre seus detalhes.
- Médico autoriza convite e vê status aprovado; falha simulada mantém convite pendente e mostra erro.
- Empresa navega entre Início, Contatos, Publicações e Empresa; publicação de produto simulada aparece na lista com confirmação.
- Início vazio mostra próximo passo; falha ao aceitar interesse não informa sucesso.
- Busca do catálogo tem nome acessível; detalhe responde a Tab/Escape e retorna à navegação.
- Sem overflow horizontal a 320 px nos inícios médico e empresarial.
- Console: nenhuma mensagem de erro na sessão final limpa. Uma sessão anterior durante HMR registrou duplicação de createRoot do harness local; não está no código de produção.
- Build TypeScript/Vite e ESLint aprovados. 40 testes automatizados aprovados, incluindo busca, navegação, isolamento de empresas, contatos, consentimento, segmentação e email.

Produção: navegação Início → Empresa → Início validada com a sessão empresarial já existente no navegador, sem erros de console e sem alterações de dados.

Limites: ações de gravação exercitadas com contexto local controlado. Não houve novo login com credenciais reais nem envio de WhatsApp. Permanecem avisos de build sobre tamanho do pacote principal e base Browserslist antiga; os dois painéis agora carregam separadamente. Não constitui teste de usabilidade com pessoas leigas.

## Conferência de implementação

Concluídos: escolhas orientadas a tarefas; navegação de quatro destinos; área de gestão separada; busca simples; resultados compactos; estados vazios e falhas; foco em diálogos; componentes compartilhados; carregamento separado dos painéis.

Aprimoramento futuro P3: avaliar compreensão dos rótulos e tempo até o primeiro contato com médicos e empresas reais.
