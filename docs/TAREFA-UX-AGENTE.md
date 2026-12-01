# Tarefa: modernizar a UI/UX do editor Nebulosa

Briefing completo para um agente de código. Leia tudo antes de tocar em qualquer arquivo.

- **Dono:** Raphael (LAMA). Fala português, pouco código: explique em linguagem simples.
- **Arquivo alvo:** `editor/index.html` (um arquivo só, HTML + CSS + JS, ~1.400 linhas, sem build).
- **Fonte da verdade do design:** `docs/UX-EDITOR.pdf` (estrutura, fluxo e wireframes) e `docs/DESIGN.md` (identidade visual: cor, tipo, movimento, texto). Leia os dois inteiros.
- **Versão de partida:** `v0.2.0` (commit `8452816`). A tentativa anterior (`aeeef95`) foi revertida. Veja o porquê na seção 2.

---

## 1. Regras inegociáveis

1. **Não faça push.** Nunca. Nem `git push`, nem tag remota, nem PR. Trabalhe só local. O Raphael aprova e publica.
2. **Trabalhe numa branch:** `git switch -c ux/modernizacao` a partir da `main` atual. Nada de commit na `main`.
3. **Não mude o motor.** É proibido alterar a lógica de: `genome()`, `genePool()`, `phenotype()`, `faceAt()`, `eye()`, `mouth()`, `cheeks()`, `shapeFrom()`, `stepPhysics()`, `fxPts()`, hashes e sorteio. O mesmo DNA tem que gerar exatamente o mesmo rosto antes e depois. Só HTML, CSS e o JS de interface (abas, botões, listas, painéis).
4. **Não mude `SPECIES0`** (a espécie do criador embutida). O formato do save (`localStorage` `nebulosaSP`, IndexedDB `nebulosa`) só muda na **fase 6**, para a versão 2, com migração automática e testada; saves antigos têm que continuar abrindo.
5. **Estética do rosto não muda:** formas 2D flat, sem contorno, sem degradê.
6. **Sem dependências novas por CDN** além das fontes já usadas. Nada de frameworks. Nenhum segredo, chave ou token no código.
7. **Uma fase por vez** (seção 5). Cada fase termina com o editor funcionando, um commit e um relatório curto. Pare nos pontos de checagem da seção 10.

## 2. Por que a tentativa anterior quebrou (não repita)

| Erro | Efeito | Regra para evitar |
|---|---|---|
| Trocou os nomes das variáveis no `:root` (`--line`→`--border`, `--mute`→`--text-muted`, `--acc`/`--acc2`→`--accent`) mas deixou dezenas de regras usando os nomes antigos | Variáveis indefinidas: bordas, textos e botões sem cor, contraste quebrado | Mantenha os nomes antigos como **apelidos** (`--line: var(--border)`) ou troque **todas** as ocorrências. Depois rode `grep -o 'var(--[a-z0-9-]*' editor/index.html \| sort -u` e confira que cada uma está definida |
| Bloco `.save-bar` duplicado | CSS confuso e conflitos | Procure duplicatas antes de commitar |
| Base de fonte de 16 px para 13 px no `body` inteiro | Tudo encolheu, alvos de clique pequenos demais | Corpo de interface 13–14 px só nos painéis de ferramenta; botões com no mínimo 28 px de altura (32 px em chips) |
| Removeu a fonte Fredoka dos títulos e botões | Perdeu a identidade da marca | Fredoka continua nos títulos, abas e chips de pose; Inter no resto; mono para DNA e números |
| Fez 3 "fases" num commit só e publicou sem testar | Impossível achar o que quebrou | Um commit por fase, testado no navegador antes |
| Pulou a fase 1 (salvar) e foi direto para o visual | Risco de perder trabalho continuou | Siga a ordem da seção 5 |

**Rodada noturna de 30/11 (também descartada):** fez as fases 1 a 4 e parte da 5 na branch, guardada como `ux/tentativa-1`. O Raphael achou o resultado ruim. Problemas já vistos: versões puladas no CHANGELOG (0.3.0 → 0.7.0 → 0.8.0), trabalho fora de commit no fim, arquivos de ferramenta espalhados (`tests/verificar.mjs` e `tools/verificar.mjs` duplicados, `tools/patch-formas.js`, `tools/commit-msg.txt`). Não repita: versões em sequência, uma por fase; um único `tools/verificar.mjs`; nada de scripts que editam o `index.html` por substituição de texto; nada fora de commit.

**Primeiro passo obrigatório:** rode `git show aeeef95 -- editor/index.html`, leia o que ela fez e liste no relatório o que dá para aproveitar (ex.: a busca de formas) e o que estava errado.

## 3. Arquitetura do editor (para se orientar)

```
editor/index.html
├── <style>            tokens no :root, layout (.top, .app, .stage), componentes
├── <header .top>      título + abas (Criar, Espécie, Poses, Formas, Simulador, Galeria, Corpo)
├── <main .app>        grade: coluna do rosto (.stage, sticky) + painel da aba ativa
└── <script>
    ├── SPECIES0           espécie do criador (NÃO MEXER)
    ├── motor              genome, phenotype, faceAt, eye, mouth... (NÃO MEXER)
    ├── desenho/animação   drawDevice, morphStep, física (NÃO MEXER)
    ├── editor de formas   edDraw, edPos, toggleAnchor, splitSeg (pode mudar a UI ao redor)
    ├── persistência       localStorage nebulosaSP, IndexedDB nebulosa (não mudar formato)
    └── UI                 abas, listas, sliders, botões (AQUI é o trabalho)
```

Mapa detalhado de funções: `HANDOFF.md`, seção "Mapa do código". Camadas do motor: `docs/ARQUITETURA.md`.

**Arquitetura de interface que queremos chegar (PDF, seção "Princípios e nova arquitetura"):**

| Aba de hoje | Para onde vai (navegação "o rosto é o menu") |
|---|---|
| Criar | O palco e a linha "Este bicho tem" de cada módulo |
| Espécie | A parte "Na espécie" de cada módulo + Personalidade na lista de partes |
| Formas | "Editar desenho" abre o editor de formas em tela cheia; "Voltar ao rosto" ou Esc volta |
| Poses | Gaveta de emoção embaixo |
| Corpo | Tocar no anel do case, ou "Case e cor" na lista |
| Simulador | "Testar" na doca |
| Galeria | "Céu" no topo troca o palco pela Galeria Céu |

**Layout: modo Foco (minimalista e modular), único modo. Não existe modo Bancada nem abas.** Lista de **Partes** à esquerda (Rosto: Olhos, Pupilas, Boca, Bochechas · Corpo: Case e cor · Jeito de ser: Personalidade), que recolhe para ícones · rosto no centro, nunca coberto · faixa reservada de 300 px à direita para os módulos (aberto, pílula ou escondido) · doca flutuante embaixo (sortear, pose, antes/depois, Teste) · status de salvo e Salvar/Abrir no canto de cima. Três larguras só (`--vp-narrow` 375, `--vp-medium` 768, `--vp-wide` 1280): abaixo de 768 px e no tablet em pé, a lista de partes vira chips no topo e os módulos abrem como gaveta de baixo. Ver PDF, seção "Tablet e celular". Regras completas: PDF, seção "Regras de qualidade do modo Foco".

**Como construir (frontend moderno, sem framework e sem build)** — detalhe no PDF, seção "Construção do frontend":
- CSS em camadas: `@layer base, tokens, layout, componentes, estados, utilidades`. Regra nova entra na camada certa; nada de `!important`.
- Layout com CSS Grid de áreas nomeadas (`trilho`, `palco`, `modulos`, `doca`); tela estreita = outro mapa de áreas.
- `@container` nos módulos; `:focus-visible`; `inert` em módulo escondido; `color-mix()` para hover a partir dos tokens.
- Nativos antes de inventar: `popover` para menus e dicas, `<details>`/`<summary>` para grupos recolhíveis, `<input type="range">` estilizado + campo numérico.
- Ícones num sprite SVG embutido (`<symbol>` + `<use>`), traço 1,5 px.
- Biblioteca com `content-visibility: auto` e miniaturas em cache no IndexedDB; um único laço `requestAnimationFrame`; `ResizeObserver` no palco.
- Pointer Events na tela de desenho e na linha do tempo (mouse, caneta e toque); `@media (pointer: coarse)` aumenta os alvos para 44 px.
- Uma lista única de atalhos que alimenta o teclado e o painel `?`.

## 4. Sistema visual (tokens) → ver `docs/DESIGN.md`

**A identidade visual oficial está em `docs/DESIGN.md` ("o céu onde os bichinhos nascem"). Ele vence qualquer outro documento em cor, tipo, forma, movimento e texto.** Leia inteiro antes de mexer no visual.

Os nomes das variáveis continuam os mesmos da fase 2; mudam os valores e entram três novos (`--border-strong`, `--on-accent`, `--egg`):

```css
:root{
  color-scheme:dark;
  --bg:#120F2E; --surface:#1C1842; --surface-2:#262156;
  --border:#3A3478; --border-strong:#7069C4;
  --text:#F1EEFF; --text-muted:#A9A3D6;
  --accent:#FFD36E; --on-accent:#1A1533;
  --danger:#FF6B7A; --success:#6EE7A8; --warn:#FFD36E; --egg:#F4F4F8;
  --r-comum:#B4B0CF; --r-incomum:#6EE7A8; --r-raro:#6FB7FF; --r-epico:#D59CFF; --r-lendario:#FFD36E;
  --radius-field:6px; --radius-module:12px; --space:4px;
  --dur-fast:120ms; --dur-panel:200ms; --dur-birth:320ms; --ease:cubic-bezier(.2,.8,.2,1);
  /* apelidos para o código existente */
  --panel:var(--surface); --line:var(--border); --ink:var(--text); --mute:var(--text-muted);
  --acc:var(--accent); --acc2:var(--accent); --bad:var(--danger);
}
```

Resumo das regras (detalhe no `DESIGN.md`):
- **Uma ousadia só: o palco** (tela redonda do toy em tamanho real com anel branco-ovo). O resto é discreto.
- **Regra da estrela:** no máximo um elemento amarelo cheio por área visível. Texto sobre amarelo usa `--on-accent`.
- **Tipo:** Fredoka para títulos de espaço/módulo, nome do bicho e botão primário; Inter 13 px com `tabular-nums` para controles; mono **só** no código do DNA (tire o mono dos números dos sliders).
- **Proibido:** rótulos em CAIXA ALTA, metadados juntados com "·", "→" em botão, degradê, vidro fosco, sombra cinza em cartão, emoji em botão, animação de entrada ao carregar.
- **Movimento:** um momento coreografado (o nascimento ao sortear, 320 ms); o resto só responde a ação, com `opacity`/`transform`; `prefers-reduced-motion` desliga tudo.
- **Contraste:** texto ≥ 4,5:1, borda de controle ≥ 3:1 (use `--border-strong` em campos, pílulas e botões secundários).

## 5. Fases (faça nesta ordem)

Cada fase: implementar → testar (seção 6) → `git commit` → atualizar `CHANGELOG.md` → relatório curto. **Pare e espere aprovação** se algo exigir mudar o motor ou o formato do save.

### Fase 0: preparar (versão 0.2.3 → sem mudança visual)
- Criar a branch, ler PDF, `HANDOFF.md`, `docs/ARQUITETURA.md` e o diff de `aeeef95`.
- Salvar um "antes": abrir o editor, anotar 3 DNAs de teste e tirar print do rosto de cada um. Esses mesmos DNAs têm que dar o mesmo rosto no fim.

### Fase 1: não perder nada → `0.3.0`
- Barra fina no topo com "● Salvo há X min", **Abrir save** e **Salvar save** sempre visíveis (reaproveitar `#saveFile` e `#openFile` que já existem na aba Espécie).
- `Ctrl+S` salva, `Ctrl+O` abre.
- Aviso `beforeunload` só se houver mudança não exportada.
- Nome de cópia limpo: "Arqueado 2" em vez de "(cópia) (cópia)".
- **Aceite:** salvar → recarregar → abrir o arquivo restaura tudo.

### Fase 2: tokens e componentes → `0.4.0`
- Aplicar a seção 4 sem mudar a estrutura das abas.
- Sem nenhuma variável indefinida (rodar o `grep` da seção 2).
- **Aceite:** todas as 7 abas legíveis, contraste de texto ≥ 4.5:1, foco visível com Tab.

### Fase 3: Formas (editor com barra de ferramentas) → `0.5.0`
- Siga o wireframe "Formas" do PDF: biblioteca à esquerda, tela de desenho no centro com **barra de ferramentas vertical** (Selecionar V, Caneta P, Adicionar ponto +, Remover ponto −, Converter C, Simetria S, Girar/escalar R, Espaço para mover a tela) e barra de contexto no topo (simetria, grade 4/8/16, encaixe, nº de pontos).
- **Biblioteca otimizada:** categorias (Olhos, Pupilas, Bocas, Bochechas, Contornos, Terceiro olho, Efeitos); busca por nome e tag; favoritas/recentes/minhas/na geração; miniaturas desenhadas uma vez e guardadas em cache; lista que só desenha o que aparece; formas com desenho idêntico agrupadas como versões (sem apagar nenhuma do save).
- **Janela de efeitos** (módulo à direita): efeitos em camadas, reordenáveis, liga/desliga, 3 controles visíveis + "avançado", "aplicar em" forma/elemento/rosto, presets e prévia ao vivo. Use o `FX_DEFS` existente; efeitos novos do catálogo só se couberem sem mudar o save (senão, anote para a fase 6).
- **Aceite:** abrir Formas é instantâneo; todas as ferramentas funcionam com atalho; nenhuma forma do save sumiu.

### Passo de design → `0.5.1` (logo depois de terminar a fase 3)
- Aplicar o `docs/DESIGN.md` em tudo que já existe: trocar os valores do `:root` pelos da seção 4, criar `--border-strong`, `--on-accent` e `--egg`, tirar o mono dos números, trocar rótulos em caixa alta por frase normal em Fredoka, separar metadados juntados com "·", ajustar raios por hierarquia e montar o palco com anel branco-ovo.
- Atualizar o `verificar.mjs`: falhar se houver hex solto fora do `:root`, texto em `text-transform: uppercase`, ou mais de um botão com fundo `--accent` por área; e abrir também em **375×812 com toque** falhando se a página rolar de lado (`scrollWidth > clientWidth`).
- **Ponto de checagem:** mostrar prints antes/depois de todas as telas e esperar o "ok".
- A partir daqui, toda fase segue o `DESIGN.md` desde o início.

### Fase 4: Poses em grupos → `0.6.0`
- Sliders em grupos recolhíveis (Olhos, Pupilas, Boca, Contorno, Bochechas, Terceiro olho), número editável, duplo clique volta ao padrão, segurar `\` mostra antes/depois. Manter a prévia de 4 rostos.

### Fase 5: modo Foco com o rosto como menu → `0.7.0`
Siga o PDF, seção **"Navegação: o rosto é o menu"** e o wireframe dela. Não existem abas nem espaços.
- **Topo:** "Nebulosa", seletor "Editar | Céu", status de salvo, Abrir/Salvar.
- **Partes (esquerda):** grupos Rosto (Olhos, Pupilas, Boca, Bochechas), Corpo (Case e cor), Jeito de ser (Personalidade). É a navegação por teclado e leitor de tela (`role="listbox"` ou lista de botões com `aria-pressed`). Recolhe para ícones com dica. No celular e no tablet em pé vira chips em cima da gaveta.
- **Palco clicável:** cada parte do rosto e o anel do case são alvos de toque. Hover/caneta pairando mostra contorno tracejado (só em `@media (hover: hover)`); tocar seleciona; tocar no fundo tira a seleção e mostra o resumo do bicho. A parte selecionada fica marcada no palco e na lista ao mesmo tempo. Implementar com regiões de acerto calculadas a partir das formas já desenhadas (sem mexer no motor: só ler posições e tamanhos que o fenótipo já expõe).
- **Módulo da parte (direita):** título da parte; **"Este bicho tem"** (só leitura, vem do fenótipo sorteado); **"Na espécie"** (formas possíveis, pesos, faixas: é o que se edita, reaproveitando os controles da aba Espécie); botões "Trocar forma", "Editar desenho", "Efeitos". Personalidade e Case e cor seguem o mesmo molde.
- **Editar desenho:** abre o editor de formas da fase 3 em tela cheia, com "Voltar ao rosto"; Esc volta para a mesma parte.
- **Gaveta de emoção (embaixo):** chip da emoção atual (começa em "Neutro") e o texto "Escolha uma emoção para gravar mudanças nela". Até a fase 6, escolher emoção só troca a pose de prévia. Na fase 6 ela vira a linha do tempo e mostra "Gravando em Bravo" quando edições vão para o clipe.
- **Doca:** "Sortear" e "Testar" (estímulos do Simulador). Desfazer/Refazer quando não houver teclado.
- **Céu:** troca o palco pela Galeria (lote só ao clicar em "Gerar 48"); "Abrir no editor" volta para Editar com aquele bicho.
- Lembrar a última parte, a emoção e Editar/Céu ao reabrir (`localStorage`, dentro de `try/catch`).
- Atalhos: `1` a `4` escolhem Olhos, Pupilas, Boca, Bochechas; `G` alterna Editar/Céu; `F` esconde tudo (Tab continua navegando).
- **Aceite:** dá para chegar em qualquer controle das 7 abas antigas sem aba nenhuma; o rosto nunca fica coberto; nada duplicado; prints comparados com o wireframe da Navegação.

### Fase 5b: tablet e celular → `0.8.0`
Aparelho alvo: **XPPen Magic Drawing Pad** (12,2", 2160×1440, 3:2, Android, caneta EMR com pressão) no **Chrome**. Siga o PDF, seção "Tablet e celular", e o wireframe "Tablet deitado e em pé".
- **Medir primeiro:** criar `tools/medir-tela.html` que mostra `innerWidth`, `innerHeight`, `devicePixelRatio`, `matchMedia('(pointer: coarse)')` e `matchMedia('(hover: hover)')`. O Raphael abre no tablet (deitado e em pé) e te passa os números; anote no HANDOFF. Até lá, teste com 1440×960 e 1080×720 (e os mesmos em pé).
- **Três larguras só:** `--vp-narrow: 375px; --vp-medium: 768px; --vp-wide: 1280px`. Narrow = `@media (max-width: 767.98px)`. Deitado/em pé pelo `orientation`, não por largura nova. `html`, `body` e a casca do app com `width:100%` e sem `max-width`.
- **Caneta e dedo (Pointer Events):** caneta (`pointerType === 'pen'`) edita na tela de desenho e na linha do tempo; dois dedos dão zoom/pan; toques de dedo ignorados enquanto a caneta está ativa (rejeição da palma); toque com dois dedos = desfazer. Ler `pressure` e guardar disponível. `touch-action: none` **só** na área de desenho; `overscroll-behavior: none` no app.
- **Sem depender de hover:** dica com toque longo; ações de linha num botão "⋯" sempre visível; hover extra só dentro de `@media (hover: hover)`. Doca mostra Desfazer/Refazer quando `(pointer: coarse)`.
- **Alvos de 44×44 px** em tudo com `(pointer: coarse)`; bolinha do slider 18 px; texto nunca abaixo de 12 px.
- Altura com `100dvh`; meta viewport `width=device-width, initial-scale=1, viewport-fit=cover`. Salvar/abrir save testado no Android (vai para Downloads).
- **Testes automáticos novos no `verificar.mjs`** (Playwright com `hasTouch: true` e `isMobile: true`): 375×812, 768×1024, tablet deitado e em pé com os números medidos. Falhar se `scrollWidth > clientWidth`, se algum controle visível tiver menos de 44×44 px, se algum texto ficar abaixo de 12 px, se o palco ficar coberto, ou se tocar em cada espaço/módulo não abrir. Tirar prints de todos.
- **Ponto de checagem no aparelho de verdade:** o Raphael abre no XPPen (Live Server do VS Code pelo Wi-Fi, ou `chrome://inspect` pelo USB) e testa com a caneta. Só fecha a versão depois do "ok" dele.

### Fase 6: emoções e animação → `0.9.0` (ponto de checagem antes de começar)
- **Antes de codar, mostre ao Raphael o plano do formato novo do save (v2) e espere "ok".**
- Emoção vira **clipe** com linha do tempo (wireframe "Emoções" do PDF): faixas por elemento (olhos, pupilas, boca, bochechas, contorno, rosto, efeitos); quadros-chave de forma (morph entre formas da biblioteca), posição, escala, giro, **cor** e parâmetros de efeito; curvas linear/suave/elástica/degrau; espera e loop; personalidade modula por cima.
- **Cor sempre chapada:** a cor muda no tempo, a forma nunca ganha degradê.
- **Máquina de emoções:** estímulos (carinho, chacoalhar, queda, tempo parado, noite) disparam transições com duração própria; a gaveta Teste dispara os estímulos.
- **Animação de repouso dos assets:** cada forma e efeito pode ter um ciclo próprio (respirar, piscar, zZz); miniatura anima no hover; contador de faixas/efeitos ativos fica amarelo acima do orçamento de 30 quadros por segundo.
- **Save v2:** campos `emocoes` e efeitos por forma; migração automática em que cada pose antiga vira um clipe de 1 quadro; teste no `verificar.mjs` abrindo o save antigo (`saves/especie-padrao-2026-11-30.json`) e conferindo que tudo aparece. Tempos em ms inteiros, cores em hex. **DNA e sorteio `G1` não mudam.**

### Fase 6b: hierarquia e navegação → `0.10.0` (substitui a navegação da fase 5)
Motivo: na 0.9 o editor abre já no meio da edição, com tudo à vista e sem caminho de volta. Siga o PDF, seção **"Navegação: hierarquia de telas"**, com o mapa e os três níveis desenhados. Reaproveite tudo que já existe (módulos, editor de formas, linha do tempo); muda a organização, não as ferramentas.
- **Quatro níveis, cada um com uma pergunta:**
  - **Início** ("O que você quer mexer?"): bicho grande no palco; 4 botões grandes: Rosto, Corpo, Jeito de ser, Céu; ações **Sortear rosto** (estrela, principal) e **Sortear corpo** (com borda) lado a lado; menu ⋯ com Abrir save, Salvar save, Exportar espécie, Atalhos e, por último em vermelho, Restaurar espécie padrão (com confirmação escrita). Status de salvo no topo.
  - **Grupo** ("Qual parte?"): Rosto = Olhos, Pupilas, Boca, Bochechas, Contorno, Terceiro olho; Corpo = Case e cor, Material; Jeito de ser = Personalidade, Emoções; Céu = Galeria Céu. Botões grandes com miniatura.
  - **Parte** ("O que fazer com ela?"): palco aproximado na parte; "Este bicho tem" e "Na espécie"; botões Forma, Cor, Efeitos, Animar (Animar abre a linha do tempo com a faixa da parte em destaque); "Trocar forma" como troca rápida.
  - **Ferramenta** ("Como fica?"): uma ferramenta inteira (editor de formas, efeitos ou linha do tempo), com Desfazer, Refazer e **Pronto** (estrela: confirma e volta um nível).
- **Atalho pelo rosto:** no Início, tocar numa parte do bicho vai direto para o nível Parte dela; tocar no anel do case vai para Corpo.
- **Voltar:** botão "← Voltar" no canto de cima à esquerda em todas as telas menos o Início (alvo 44 px, sempre no mesmo lugar), sobe um nível. **Migalhas** ao lado ("Início / Rosto / Olhos / Forma"), cada nome tocável.
- **Rotas por tela** no endereço (`#/`, `#/rosto`, `#/rosto/olhos`, `#/rosto/olhos/forma`, `#/corpo`, `#/jeito/emocoes`, `#/ceu`) com a History API: o voltar do navegador e o gesto de voltar do Android funcionam; recarregar mantém o lugar. **Esc** = Voltar.
- **Voltar nunca perde trabalho** (edição já está guardada, com Desfazer). Não existe "Cancelar" que apaga. Ao voltar, a tela de cima reaparece como estava.
- **Sortear rosto** troca só o rosto (mantém corpo); **Sortear corpo** troca só material e cor do case (mantém rosto). Sem mexer no sorteio `G1`: o corpo usa os genes de corpo que já existem; se precisar de semente separada para o corpo, pare e me pergunte.
- **Movimento de direção:** entrar aproxima o palco na parte; voltar afasta (240 ms, só `transform`; instantâneo com reduzir movimento).
- **Hierarquia das ações:** uma estrela por tela (Sortear rosto no Início, Pronto nas ferramentas; nos níveis Grupo e Parte nenhuma, só escolhas); escolhas = botões grandes neutros; secundárias = botões com borda; raras = menu ⋯; perigosas = vermelho no fim do ⋯ com confirmação escrita.
- **Tablet e celular:** os níveis funcionam igual; botões grandes já cumprem 44 px; Voltar e migalhas ficam no topo (migalhas viram só o nível anterior em telas estreitas).
- **Testes novos no `verificar.mjs`:** navegar Início → Rosto → Olhos → Forma e voltar com o botão, com Esc e com `history.back()`, conferindo a tela e a parte marcada; abrir direto `#/rosto/olhos` recarregando; Sortear corpo não muda o rosto e Sortear rosto não muda o corpo; uma estrela por tela; todos os controles das 7 abas antigas alcançáveis.
- **Ponto de checagem:** prints de cada nível em 1440×900 e no tablet, e um vídeo curto ou sequência de prints do caminho de ida e volta.

### Fase 7: extras → `0.11.0` (só se as anteriores estiverem aprovadas)
- Galeria Céu, paleta de comandos (`Ctrl+K`), painel de atalhos (`?`), histórico de desfazer, travar genes. Detalhes no PDF.

## 6. Teste de cada fase (checklist)

- [ ] Abre sem erro no console (F12).
- [ ] Os 3 DNAs da fase 0 geram o mesmo rosto (comparar prints).
- [ ] Salvar → recarregar → Abrir restaura a espécie.
- [ ] Todas as abas/espaços abrem e os controles mexem no rosto.
- [ ] `grep` de variáveis: nenhuma indefinida. Nenhuma regra CSS duplicada.
- [ ] Navegação só por teclado funciona; foco visível.
- [ ] Testado em 1440 px e 1024 px de largura e, a partir da 0.5.1, em 375 px com toque (sem rolar de lado). Depois da 5b, também nos tamanhos do tablet.

## 7. Versionamento e commits

- **Semver do editor:** cada fase sobe o MINOR (`0.3.0`, `0.4.0`...). Correção dentro de uma fase sobe o PATCH (`0.3.1`).
- **Commits em português, um por fase**, no imperativo: `Fase 1: barra de salvar sempre visível e Ctrl+S`. Corpo do commit diz o que mudou e como foi testado.
- **CHANGELOG.md:** uma entrada por versão no formato Keep a Changelog (Adicionado / Alterado / Corrigido).
- **Tags só locais:** `git tag -a v0.3.0 -m "..."`. Não envie.
- **HANDOFF.md:** atualize "Mapa do código", "Limitações conhecidas" e "Última atualização" no fim.
- `G1` e `Ed1` (sorteio e espécie) **não mudam** nesta tarefa.

## 8. Segurança e boas práticas

- Ao abrir um save `.json`: `JSON.parse` dentro de `try/catch`, validar que tem `formas` e `poses` antes de aplicar, e mostrar erro amigável se não for um save do Nebulosa.
- Nunca usar `innerHTML` com texto vindo do save (nomes de formas): use `textContent`.
- `localStorage` e IndexedDB sempre dentro de `try/catch`.
- Sem `eval`, sem `new Function`, sem scripts externos novos.

## 9. Relatório ao fim de cada fase (modelo)

```
Fase X concluída (versão 0.X.0, commit abc1234, sem push)
O que mudou: ...
Como testei: ...
O que ficou de fora / dúvidas para o Raphael: ...
```

Ao terminar tudo: liste os commits e diga ao Raphael o comando para ele revisar (`git log --oneline main..ux/modernizacao`) e para publicar quando aprovar.

## 10. Modo de trabalho: supervisionado (padrão)

O Raphael acompanha em tempo real. O agente tem **autonomia dentro de cada fase** (decide detalhes de layout, nomes de classes, ordem das tarefas) e **para em pontos de checagem** para ele aprovar.

### Pontos de checagem (pare e espere "ok")

| Depois de | Mostre | Por quê |
|---|---|---|
| **Fase 0** | Resultado do `verificar.mjs`, os 3 DNAs escolhidos e o que aproveitar das tentativas anteriores | Confirma que a rede de segurança funciona antes de mexer no editor |
| **Fase 2** | Prints de todas as abas com o visual novo, lado a lado com os de antes | É a decisão estética principal; errar aqui contamina o resto |
| **Fase 3** | Prints da aba Formas comparados ao wireframe "Formas" do PDF | Primeira mudança grande de layout |
| **Passo 0.5.1** | Prints antes/depois com a identidade do `DESIGN.md` | Decisão estética final |
| **Fase 5** | Prints do modo Foco comparados ao wireframe "Navegação: o rosto é o menu" | Mudança de arquitetura (de 7 abas para 4 espaços) |
| **Fase 5b** | Teste no XPPen com a caneta, mais prints de celular e tablet | O Raphael vai usar no tablet |
| **Fase 6b** | Prints de cada nível e o caminho de ida e volta | Nova navegação |
| **Antes da fase 6** | Plano do save v2 e da migração | Muda o formato dos dados |
| **Fase 6** | Vídeo curto ou sequência de prints de 2 clipes de emoção tocando | O coração expressivo do bicho |

As fases 1, 4 e 7 seguem sem parar, mas mandam o relatório curto (seção 9) ao terminar.

### Em cada checagem
- Mostre os prints (`tests/prints/<versao>/`) e diga em 3 a 5 linhas o que mudou e as decisões que tomou.
- Faça perguntas fechadas ("A ou B?"), nunca abertas.
- Se o Raphael pedir ajuste, faça na mesma fase (versão PATCH, ex.: `0.4.1`), rode o teste e mostre de novo.

### Pare na hora, mesmo fora de checagem, se
- algo exigir mudar o motor ou `SPECIES0`, ou mudar o formato do save fora da fase 6;
- o `verificar.mjs` falhar 3 vezes seguidas na mesma coisa;
- você estiver em dúvida entre seguir o PDF e algo que parece melhor.

As seções 1 a 9 continuam valendo inteiras (regras, testes, versionamento, sem push).

## 11. Modo autônomo (opcional, só se o Raphael pedir rodada sem supervisão)

O Raphael vai estar dormindo. **Ninguém vai responder perguntas.** Objetivo: amanhã de manhã ter uma versão **apresentável** do editor, testada, na branch `ux/modernizacao`, sem nada publicado.

### O que muda em relação às regras acima
- **Pode fazer as fases 1 a 6 sem esperar aprovação.** A fase 6 só se as fases 1 a 5 passarem nos testes automáticos.
- **Não pare para perguntar.** Diante de uma dúvida de design, escolha a opção mais simples que siga o PDF, anote a decisão no relatório e continue.
- **Continuam proibidos:** push, mudar o motor, mudar `SPECIES0` ou o formato do save, apagar arquivos de `docs/`. Se uma melhoria exigir isso, **pule a melhoria**, anote e siga.

### Montar os testes automáticos primeiro (fase 0)
Crie `tools/verificar.mjs` usando Playwright (`npm i -D playwright` e `npx playwright install chromium`; o `package.json` e o `node_modules/` ficam só para ferramentas, e `node_modules/` vai no `.gitignore`). O script deve:

1. Abrir `editor/index.html` num Chromium sem janela (headless), em 1440×900 e 1024×768, e (a partir da 0.5.1) também em **375×812 com toque** (celular). Na fase 5b entram os tamanhos do tablet.
2. **Falhar se houver qualquer erro no console** da página.
3. **Teste de determinismo:** para 3 DNAs fixos (anote quais na fase 0), gerar o rosto e salvar o `toDataURL()` do canvas do rosto em `tests/golden/rostos-v0.2.0.json` **antes de mudar qualquer coisa**. Nas rodadas seguintes, comparar: se algum rosto mudou, o teste falha. Se o canvas tiver animação (piscar, física), congele antes de capturar (pause o loop ou espere um estado fixo) e documente como fez.
4. **Variáveis CSS:** listar todo `var(--x)` usado e falhar se algum não estiver definido no `:root`.
5. **Save:** salvar a espécie, recarregar a página, abrir o save e conferir que `formas` e `poses` voltaram iguais.
6. Clicar em cada aba/espaço e falhar se algum não abrir ou der erro.
7. Tirar print de cada aba/espaço nos dois tamanhos e salvar em `tests/prints/<versao>/` (pasta no `.gitignore`, exceto a versão final).
8. Terminar com um resumo: PASSOU / FALHOU, com o motivo.

Rode `node tools/verificar.mjs` **antes de cada commit**. Commit só com PASSOU.

### Verificação visual
Depois de cada fase, **abra os prints e olhe** (se você consegue ler imagens). Compare com os wireframes do PDF. Procure: texto cortado ou sobreposto, botão sem cor, contraste baixo, coisas desalinhadas, rolagem desnecessária. Corrija antes do commit.

### Se der errado
- Se uma fase não passar nos testes depois de **3 tentativas de correção**, faça `git checkout -- .` para voltar ao último commit bom, anote o problema e pule para a próxima fase que não dependa dela.
- Nunca deixe a branch num estado quebrado: o último commit sempre tem que passar no `verificar.mjs`.
- Se o tempo estiver acabando, pare numa fase completa. É melhor entregar 4 fases boas do que 6 pela metade.

### Entrega da manhã
Ao terminar (ou ao chegar perto do limite de tempo), crie `docs/RELATORIO-RODADA.md` com:

- **Resumo de 5 linhas** para o Raphael: o que está pronto, versão final, se está apresentável.
- Tabela das fases: feita / parcial / pulada, commit, resultado do teste.
- **Decisões de design que você tomou sozinho**, uma por linha, para ele aprovar ou desfazer.
- O que ficou de fora e por quê.
- Prints finais (links para `tests/prints/<versao-final>/`).
- Como testar: `git switch ux/modernizacao` e abrir `editor/index.html`; como voltar: `git switch main`.
- Como publicar quando aprovar (sem executar): `git switch main && git merge ux/modernizacao && git push`.

Atualize também o `HANDOFF.md` e o `CHANGELOG.md`. Faça commit de tudo na branch. **Não faça push.**
