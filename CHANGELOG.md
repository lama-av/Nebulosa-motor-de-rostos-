# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões do motor em semver.

## [0.12.1] — 2026-12-02

### Adicionado
- **App instalável** no tablet e no celular: no Chrome do Android, menu ⋮ → Instalar app. Abre em tela cheia, sem a barra do navegador, com ícone de rostinho (o bicho que abre o editor, na tela redonda com anel branco-ovo).
- Funciona sem internet depois da primeira visita: o editor sempre busca a versão nova quando há rede e guarda uma cópia para quando não houver (`editor/sw.js`).
- Arquivos novos: `editor/manifest.webmanifest`, `editor/sw.js` e `editor/icones/`.
- `verificar.mjs`: checagem "App instalável" (manifesto, ícones de 192 e 512 px e service worker).

## [0.12.0] — 2026-12-02

O que tinha ficado pendente da 0.9 (emoções e animação). Nada no motor (`faceAt`, `applyPose`, `RIG`, efeitos), no sorteio `G1` ou no `SPECIES0` mudou.

### Adicionado
- **Rosto inteiro** na linha do tempo e nos controles da emoção: horizontal, vertical, escala e giro do rosto todo dentro da tela. O fundo é chapado, então a mudança não deixa emenda. Vale também nas prévias da emoção e é modulado pela personalidade, como o resto.
- **Força dos efeitos** (faixa Efeitos): aumenta ou diminui a intensidade de todos os efeitos do rosto no tempo (de 0% a 250%), sem mudar a variação própria de cada bicho.
- **Repouso de cada forma** (editor de formas, Propriedades): Parada, Respirar, Flutuar ou Balançar, com intensidade. O repouso toca sem parar em qualquer emoção (o clipe toca por cima), no ritmo do bicho, com a Vida própria ligada. Olho: respirar, flutuar e balançar; pupila: respirar, flutuar e balançar o olhar; boca: respirar e flutuar; bochecha: respirar.
- **Miniatura animada**: passar o mouse numa forma da biblioteca mostra os efeitos e o repouso dela.
- `verificar.mjs`: checagem "Repouso, rosto inteiro e miniatura animada"; a de Poses agora espera 8 grupos e 27 controles.

### Alterado
- A faixa que guardava a cor do fundo e o terceiro olho aparece como "Terceiro olho" (antes "Rosto"), e a cor dela diz "Cor do fundo". O id no save continua `rosto`.
- O save ganha dados novos opcionais, sem mudar de formato: `repouso` e `repousoAmp` numa forma, e as faixas `rostoT` e `efeitos` nos clipes. Editores antigos ignoram esses campos.

## [0.11.0] — 2026-12-02

Fase 7: extras do PDF. Nada no motor, no sorteio `G1`, no `SPECIES0` ou no formato do save mudou.

### Adicionado
- **Buscar (Ctrl+K)**: botão Buscar na barra de cima abre uma paleta com telas, ações, formas, emoções e genes. Digitar filtra (sem ligar para acento), setas escolhem, Enter abre, Esc fecha. Cada ação mostra a tecla de atalho dela.
- **Painel de atalhos (tecla ?)**: a lista agora sai de uma tabela só no código, a mesma que dá as teclas da paleta, para nunca ficar desatualizada.
- **Histórico de mudanças**: botão Histórico ao lado de Desfazer e Refazer (e no menu ⋯). Mostra as últimas 50 mudanças com nome ("Largura do olho"), tela e há quanto tempo; tocar numa volta até antes dela, e o que foi desfeito fica em cima, apagado, para refazer.
- **Travar no sorteio**: na janela de uma parte (Olhos, Boca...), o botão "Travar no sorteio" faz Sortear rosto procurar um DNA real que já nasça com aquela forma (até 4.000 tentativas). O rosto continua batendo com o código; só se nenhum DNA servir ele usa os genes travados, com aviso. Um botão na doca mostra o que está travado e solta tudo (com Desfazer). As travas da tabela de genes também passaram a procurar um DNA real.
- **Galeria Céu**: o lote vira um céu. Cada estrela é um rosto; o anel mostra a raridade (Lendário no meio, com anel dourado) e o setor mostra um gene. Eixos: raridade e olho, raridade e cor, arquétipo e boca. "Acender" deixa só quem tem um valor. Gerar outro lote faz os rostos saírem do meio (400 ms, desligado com reduzir movimento). Passar o mouse aumenta o rosto e ele pisca; tocar abre o cartão com o código, "Abrir este bicho" e "Fixar nos favoritos". Os favoritos aparecem no céu ligados por linhas finas, na ordem em que foram guardados. Três vistas no mesmo lugar: Céu, Grade e Tabela (com a contagem por setor, inclusive as formas que não saíram).
- `verificar.mjs`: nova checagem "Extras" (paleta, atalhos, histórico, travar Boca em 5 sorteios com DNA real, Céu com cartão, constelação, acender e Tabela).

## [0.10.1] — 2026-12-01

Ajuste da 6b pedido pelo Raphael: o layout vira o "modo Foco" do PDF, com o bicho no meio, ferramentas num trilho flutuante à esquerda e as opções numa janela flutuante à direita.

### Alterado
- **Sortear rosto** e **Sortear corpo** ficam sempre logo abaixo do bicho, em todas as telas (inclusive no editor de formas). Sortear rosto é a única estrela da tela; Pronto passou a ser botão com borda.
- **Trilho flutuante à esquerda:** Início, Rosto, Corpo, Jeito de ser, Céu e Testar, cada um com ícone e nome. Quando uma parte do rosto está escolhida, aparecem embaixo as ferramentas dela: Forma, Cor, Efeitos e Animar.
- **Janela flutuante à direita** com as opções da tela, título e botão Recolher; ela rola sozinha e o bicho continua parado no meio.
- O Início mostra na janela a ficha do bicho (DNA, favoritos, genoma); o endereço `#/ficha` deixou de existir.
- No celular e no tablet em pé, o trilho vira uma barra no topo e a janela fica abaixo do bicho.

## [0.10.0] — 2026-12-01

Fase 6b: hierarquia e navegação. Substitui a navegação da 0.7.0: o editor abre no Início e vai aprofundando em Grupo, Parte e Ferramenta, sempre com Voltar.

### Adicionado
- **Início** ("O que você quer mexer?"): o bicho no palco, 4 botões grandes (Rosto, Corpo, Jeito de ser, Céu) e **Sortear rosto** (estrela) com **Sortear corpo** (com borda) lado a lado. Sortear rosto troca só o rosto; Sortear corpo troca só material e cores do case (usa o sorteio de corpo que já existia; o sorteio `G1` não mudou).
- **Grupo** ("Qual parte?"): Rosto = Olhos, Pupilas, Boca, Bochechas, Contorno, Terceiro olho (com miniatura do próprio bicho aproximada na parte); Corpo = Case e cor, Material; Jeito de ser = Personalidade, Emoções.
- **Parte** ("O que fazer com ela?"): o palco aproxima na parte; botões Forma, Cor, Efeitos e Animar; "Este bicho tem" e "Na espécie"; "Trocar forma" mostra outra forma no bicho só para ver.
- **Ferramenta** ("Como fica?"): editor de formas, efeitos, cor ou linha do tempo, com Desfazer, Refazer e **Pronto** (estrela, volta um nível). Animar e Cor abrem a linha do tempo com a faixa da parte em destaque.
- **Voltar** no canto de cima à esquerda (44 px) e **migalhas** ("Início / Rosto / Olhos / Forma"), cada nome tocável. No celular e no tablet em pé, a migalha mostra só o nível anterior.
- **Endereço por tela** (`#/`, `#/rosto`, `#/rosto/olhos`, `#/rosto/olhos/forma`, `#/corpo/case`, `#/jeito/emocoes`, `#/ceu`…): o voltar do navegador e o gesto de voltar do Android sobem um nível, e recarregar mantém o lugar. **Esc** também volta.
- Ao voltar, a tela de cima reaparece na mesma rolagem.
- Entrar aproxima o palco na parte e voltar afasta (240 ms, só `transform`; instantâneo com reduzir movimento).
- Menu ⋯ no topo: Abrir save, Salvar save, Regras e exportar espécie, Atalhos e, por último em vermelho, Restaurar espécie padrão, que pede para escrever "restaurar".
- `verificar.mjs`: ida Início → Rosto → Olhos → Forma pelos botões e volta com Voltar, Esc e voltar do navegador; migalha e Pronto; atalho pelo rosto; recarregar em `#/rosto/olhos`; Sortear corpo não muda o rosto e Sortear rosto não muda o corpo; uma estrela por tela; todo controle aparece em alguma tela.

### Alterado
- Saíram a lista de partes à esquerda e o seletor Editar e Céu. A Ficha do bicho (DNA, favoritos, genoma) fica num botão do Início; Regras da espécie, no menu ⋯; Testar, na doca embaixo do palco.
- Teclas: 1 a 4 abrem Olhos, Pupilas, Boca e Bochechas; G abre o Céu (de novo, volta ao Início); B sorteia o corpo sem sair da tela.
- Abrir save e Salvar save foram para o menu ⋯ (Ctrl+O e Ctrl+S continuam).
- "Restaurar padrão" saiu de Regras da espécie (agora só no menu, com confirmação escrita).
- A gaveta de emoção aparece só nas telas de emoção; as opções de comportamento (seguir mouse, vida própria, física) ficam em Testar.

### Pendente (da 0.9)
- Animação de repouso de cada forma e efeito, miniatura animada no hover, faixa de parâmetros de efeito e posição, escala e giro do rosto inteiro.

## [0.9.0] — 2026-12-01

Fase 6: emoções viram clipes com linha do tempo. **Save v2.**

### Adicionado
- Save v2: campos `formatoSave: 2` e `emocoes` (um clipe por emoção: duração, espera e repetir, em ms inteiros, e faixas Olhos, Pupilas, Boca, Contorno, Bochechas e Rosto). Cada quadro-chave guarda o tempo, os ajustes do rig (os mesmos números das poses), a curva até o próximo (linear, suave, elástica ou degrau), a cor (hex) e a forma.
- Migração automática: um save sem `emocoes` ganha um clipe de 1 quadro por pose, com os mesmos números. Nada some. O campo `poses` continua no save, sempre igual ao primeiro quadro de cada clipe, e editores antigos continuam abrindo o save novo.
- Linha do tempo em "Ajustar emoção": Tocar e Parar, duração, espera, repetir, barra de tempo e uma pista por faixa com os quadros-chave. Mexer num controle grava o quadro no tempo marcado (a gaveta mostra "Gravando em Bravo").
- Quadro escolhido: tempo, curva, cor chapada (a cor muda no tempo, nunca vira degradê) e forma da biblioteca (o rosto faz o morph entre as formas). Apagar quadro.
- A emoção toca no palco e na prévia de 4 rostos; a personalidade continua modulando por cima (exagero, mola e ritmo de cada bicho).
- Máquina de emoções: os estímulos de Testar (carinho, chacoalhar, mão perto, luz, tempo parado) disparam o clipe da emoção, e a reação dura o tempo do clipe.
- Contador de faixas animadas, efeitos ativos e quadros por segundo; fica amarelo abaixo de 30 quadros por segundo.
- `verificar.mjs` abre o save antigo `saves/especie-padrao-2026-11-30.json` e confere que as 9 emoções viram clipe igual, que as formas não mudam e que um clipe de 1000 ms passa pela metade no meio.

### Alterado
- O título do editor de emoção mudou de "Pose:" para "Emoção:".
- "Zerar pose" zera os quadros do tempo marcado.
- Sair de Case e cor devolve o palco à vista de antes (antes ficava preso no chaveiro).

### Não muda
- DNA, sorteio `G1`, `versaoEspecie` (3) e `SPECIES0`. Os 3 rostos de referência continuam idênticos.

### Pendente
- Animação de repouso de cada forma e efeito (respirar, piscar, zZz), miniatura animada no hover, faixa de parâmetros de efeito e posição, escala e giro do rosto inteiro.

## [0.8.0] — 2026-12-01

Fase 5b: tablet e celular. Aparelho alvo: XPPen Magic Drawing Pad no Chrome.

### Adicionado
- `tools/medir-tela.html`: mostra largura, altura, densidade, deitado ou em pé, se o toque é grosso, se tem hover e a pressão da caneta. Para abrir no tablet e anotar os números.
- Caneta e dedo na tela de desenho: caneta e mouse editam; dois dedos dão zoom e pan; um toque rápido com dois dedos desfaz. Depois que a caneta aparece, o dedo sozinho não edita (rejeição da palma). Sem caneta (celular), um dedo edita como o mouse. A pressão da caneta é lida e guardada.
- Segurar o dedo num controle com dica mostra a dica.
- Celular e tablet em pé: uma coluna, com as partes em chips entre o palco e a gaveta de emoção.
- Com caneta ou dedo: todo controle tem 44×44 px, a bolinha do slider tem 18 px e nenhum texto fica abaixo de 12 px.
- Desfazer e Refazer aparecem na doca só sem teclado (caneta ou dedo).
- `verificar.mjs` abre também em 768×1024 e no tablet (1440×960, 1080×720, deitado e em pé) com toque, e reprova controle menor que 44×44, texto abaixo de 12 px, palco coberto e o que sair da tela de lado.

### Alterado
- Só três larguras: `--vp-narrow` 375, `--vp-medium` 768 e `--vp-wide` 1280; deitado ou em pé pelo `orientation`.
- A página usa a largura toda (sem largura máxima), `viewport-fit=cover`, e não "estica" ao rolar além do fim.
- O efeito de passar o mouse só existe onde há mouse ou caneta pairando.
- `touch-action: none` só na tela de desenho.
- Travas do genoma ficam dentro de um rótulo (alvo maior); as chaves "na geração" ganham borda transparente no toque.

### Pendente
- Números reais do tablet (deitado e em pé) e o teste de salvar e abrir save no Android: precisam do Raphael com o aparelho.

## [0.7.0] — 2026-12-01

Fase 5 da modernização da interface: o rosto é o menu. Não existem mais abas.

### Adicionado
- Topo com o seletor Editar e Céu (tecla G).
- Lista de partes à esquerda: Rosto (Olhos, Pupilas, Boca, Bochechas, teclas 1 a 4), Corpo (Case e cor), Jeito de ser (Personalidade) e Espécie (Resumo do bicho, Regras da espécie).
- Palco clicável: tocar num olho, pupila, boca, bochecha ou no anel do case escolhe a parte; tocar no fundo volta ao resumo do bicho. Contorno tracejado em amarelo ao passar o mouse e contorno cheio na parte escolhida, sem mudar a cor do rosto. As regiões vêm das posições que o rosto já tem (o motor não mudou).
- Módulo da parte: "Este bicho tem" (a forma sorteada, com o nível) e "Na espécie" (as formas que podem sair, com nível e chance), com os botões Editar desenho, Trocar forma e Efeitos.
- Personalidade: as barras do bicho e a tabela de arquétipos da espécie.
- Gaveta de emoção embaixo do palco, com a emoção atual e "Ajustar emoção" (o antigo editor de poses).
- Doca com Sortear rosto (tecla N), Testar (o antigo Simulador), Chacoalhar, Desfazer e Refazer.
- Editar desenho abre o editor de formas na categoria da parte, com "Voltar ao rosto"; Esc volta para a mesma parte.
- Céu troca o palco pela galeria; abrir um rosto de lá volta ao Editar com aquele bicho.
- F esconde tudo menos o palco (o Tab continua navegando; Esc mostra de novo).
- O editor lembra a parte, a emoção e Editar ou Céu ao reabrir.
- Botão 1:1 no palco alterna entre o tamanho real e ampliado.
- `verificar.mjs` percorre toda a navegação, toca nas partes do palco, testa os atalhos, confere que o rosto nunca fica coberto e que reabrir lembra onde você parou.

### Alterado
- Gerar DNA virou "Sortear rosto" na doca, e a tecla dele passou de G para N.
- As teclas 1 a 9 não escolhem mais emoção; 1 a 4 escolhem a parte.
- Clicar no rosto não faz mais carinho no modo de edição (agora escolhe a parte); o carinho continua em Testar.
- O Céu só gera o lote de rostos quando você clica em Gerar 50, 100 ou 1.000 (antes gerava 48 sozinho ao abrir).
- Textos que falavam em abas ("no Criar", "na aba Formas") agora apontam para os lugares novos.
- O bloco Corpo repetido no Criar saiu; cor, material e bochechas do case ficam só em Case e cor.

## [0.6.0] — 2026-12-01

Fase 4 da modernização da interface: Poses em grupos.

### Adicionado
- Controles da pose em grupos recolhíveis: Olhos, Pupilas, Boca, Contorno, Bochechas e Terceiro olho. Cada grupo mostra quantas mudanças tem, e um grupo recolhido continua recolhido ao trocar de pose.
- Número editável ao lado de cada controle (tamanhos em %). Enter ou sair do campo aplica.
- Clique duplo num controle volta ao zero (Ctrl+Z desfaz).
- Segurar `\` mostra o rosto neutro (antes) no palco e na prévia; soltar volta para a pose (depois). Não mexe no save.
- `verificar.mjs` confere os grupos, o número, o clique duplo e o antes/depois.

### Mantido
- A prévia em 4 rostos.

## [0.5.1] — 2026-11-30

Passo de design: aplica o `docs/DESIGN.md` ("o céu onde os bichinhos nascem") em tudo que já existe.

### Alterado
- Cores novas: céu índigo, poeira nas superfícies e a estrela amarela só na ação principal, na seleção e no foco. Tokens novos `--border-strong`, `--on-accent` e `--egg`; os nomes antigos continuam como apelidos.
- CSS organizado em camadas (`@layer base, tokens, layout, componentes, estados, utilidades`), sem `!important` e sem nenhuma cor hex fora do `:root`. Tons de hover e seleção são misturas dos tokens (`color-mix`).
- Tipografia: Fredoka em títulos, chips de pose e botão principal; Inter 13 px com números tabulares no resto; fonte mono só no código do DNA.
- Raios por hierarquia: campo 6, módulo 12, pílulas e chips redondos.
- Nenhum "·" juntando informação: título da tela de Formas com nome, tipo e nível em chip separados; linhas da biblioteca, ficha, arquivo e dicas reescritos ("Selecionar (V)").
- Botões "Rosto anterior" e "Próximo rosto" sem setas.
- Cores da tela de desenho de formas e das miniaturas vêm dos tokens.

### Adicionado
- O palco: na vista "Só o rosto" (agora a vista inicial), a tela redonda do toy com a moldura preta e anel de 10 px branco-ovo.
- O nascimento: ao sortear um DNA, o rosto surge do centro (320 ms); desligado quando o sistema pede menos movimento.
- `verificar.mjs`: reprova cor hex fora do `:root`, caixa alta, "·" juntando informação, seta em botão, mais de um botão amarelo por área e mono fora do DNA; abre também em 375×812 com toque e reprova o que sair da tela de lado; prints nos três tamanhos.

## [0.5.0] — 2026-11-30

Fase 3 da modernização da interface: Formas vira um editor de verdade (wireframe "Formas" do PDF).

### Adicionado
- Espaço Formas em 3 colunas que cabem na tela sem rolar: biblioteca à esquerda, tela de desenho no centro e, à direita, o rosto ao vivo com os módulos Propriedades, Efeitos e No rosto.
- Barra de ferramentas vertical com atalhos: Selecionar (V), Caneta (P), Adicionar ponto (+), Remover ponto (−), Converter quina/curva (C), Girar e escalar (R). Espaço + arrastar move a tela.
- Barra de contexto: Simetria (S), grade 4/8/16, encaixar na grade, número de pontos e zoom.
- Selecionar vários pontos arrastando um retângulo (Shift soma) e mover todos juntos.
- Caneta: clica para pôr pontos, arrasta para fazer curva, fecha clicando no primeiro ponto ou com Enter.
- Biblioteca em lista compacta: busca com rótulo e contagem (tecla /), categorias, filtros Favoritas, Recentes, Minhas e Na geração, chave "na geração" em cada linha, renomear com duplo clique no próprio nome.
- Formas com o mesmo desenho aparecem agrupadas como versões (nenhuma é apagada do save).
- Miniaturas desenhadas uma vez, guardadas, e só quando a linha aparece.
- Efeitos em camadas: liga/desliga, subir/descer, 3 controles à vista e o resto em "+ avançado", presets Nervoso, Frio e Raiva.
- Apagar forma ou efeito mostra "Desfazer" por 5 segundos.
- Forma do sistema pode ser vista sem virar cópia; "Criar cópia editável" só quando você pede.

### Alterado
- A caixa de girar e escalar só aparece na ferramenta R; clicar num ponto não troca mais quina/curva por engano (isso é a ferramenta C).
- Favoritas, recentes e a grade escolhida ficam guardadas no navegador, fora do save.

## [0.4.0] — 2026-11-30

Fase 2 da modernização da interface: cores, tipografia e botões novos, sem mudar a estrutura das abas.

### Alterado
- Cores da seção 4 do briefing (fundo #0E0E12, superfícies, acento roxo #8B7CFF só em ação principal, seleção e foco). Os nomes antigos das variáveis continuam como apelidos.
- Botões: primário cheio no máximo um por área; secundário só com borda; botões liga/desliga com estado próprio; apagar e restaurar em vermelho, afastados à direita. Ações de teste (Chacoalhar, estímulos do Simulador) viraram secundárias.
- Estados em todo controle: hover, foco com anel roxo de 2 px (também no teclado), desabilitado a 40%. Transições curtas (120 ms), desligadas quando o sistema pede menos movimento.
- Tipografia: Fredoka nos títulos, abas e chips; Inter na interface (corpo de 14 px); fonte mono no código do DNA e nos números dos sliders. Nenhum botão abaixo de 28 px de altura.
- Raridade em chips com cor e nome (Comum, Incomum, Raro, Épico, Lendário).

### Adicionado
- `verificar.mjs` mede o contraste de todo texto visível em todas as abas e confere o anel de foco navegando com Tab.

## [0.3.0] — 2026-11-30

Fase 1 da modernização da interface: não perder nada. (Não confundir com a 0.3.0 descartada mais abaixo.)

### Adicionado
- Barra fina fixa no topo com o estado de salvo ("Sem mudanças", "Salvo há X min" ou "Mudanças não salvas") e os botões **Abrir save** e **Salvar save**, sempre visíveis. Os botões saíram da aba Espécie (mesmos ids, sem duplicar).
- `Ctrl+S` salva o save, `Ctrl+O` abre um save, inclusive com o cursor dentro de um campo.
- Aviso ao fechar a página só quando a espécie difere do último save baixado ou aberto (desfazer até voltar ao igual também conta como salvo).
- Versão do editor ao lado do nome Nebulosa.
- `tools/verificar.mjs`: rede de segurança da modernização da interface (fase 0). Abre o editor num Chromium sem janela em 1440×900 e 1024×768 e confere os rostos de referência, as variáveis CSS, regras CSS duplicadas, salvar → recarregar → abrir, todas as abas e erros no console. Tira um print de cada aba em `tests/prints/<versão>/`.
- Rostos de referência de 3 DNAs em `tests/golden/rostos-v0.2.0.json`, com os PNGs ao lado, gravados com o editor ainda igual à v0.2.0.
- `package.json` só para as ferramentas de teste (Playwright 1.65.1). O editor continua sem dependências.

### Alterado
- Cópia de forma ganha nome limpo: "Arqueado 2" em vez de "Arqueado (cópia) (cópia)", e cópia de forma do sistema sem "(editável)". Formas já salvas não são renomeadas.
- Erro ao abrir um arquivo que não é save agora aparece na barra do topo, em qualquer aba.

### Corrigido
- O exemplo de código na mensagem de erro do campo DNA era inválido (`AB-3F9C-21E7-K`); agora é `AB-3F9C-21E7-P`.

## [0.2.3] — 2026-11-30

### Revertido
- O editor volta ao estado da 0.2.0. As mudanças de 0.2.1 a 0.3.0 foram feitas por outra IA sem aprovação e pioraram o motor. Continuam no histórico do git (commit aeeef95) e podem ser recuperadas por partes.

### Adicionado
- PDF do plano de UX do editor em `docs/UX-EDITOR.pdf`.
- Tags de versão no git (`v0.1.0`, `v0.2.0`) para voltar a qualquer versão.

## [0.3.0 · descartada] — 2026-11-30

### Alterado
- Modernização do espaço "Formas": novo layout em duas colunas (biblioteca à esquerda, editor à direita).
- Adicionada busca na biblioteca de formas.
- Otimização do espaço do editor para reduzir rolagem.

## [0.2.2 · descartada] — 2026-11-30

### Alterado
- Aplicação do sistema visual moderno (tokens de cor, tipografia e refinamento de componentes).
- Ajuste de contraste e alinhamento do design conforme regras de "Sistema Visual".

## [0.2.1 · descartada] — 2026-11-30

### Adicionado
- Barra de estado superior com indicador de "salvo há X min".
- Aviso de `beforeunload` para evitar perda de trabalho.
- Limpeza automática de nomes de cópias de formas.

## [0.2.0] — 2026-11-30

### Adicionado
- Espécie do criador (formas customizadas, raridades, poses e efeitos) como padrão do editor.
- Botões Baixar save e Abrir save na aba Espécie.
- Cópia de segurança em `saves/`.

### Corrigido
- As formas padrão do sistema e as formas das poses não sobrescrevem mais uma espécie salva no código.

## [0.1.0] — 2026-11-30

### Adicionado
- Editor e protótipo no navegador (`editor/index.html`): abas Criar, Espécie, Poses, Formas, Simulador, Galeria e Corpo.
- Gerador de DNA com um byte por gene, sorteio por gene e distribuição em sino.
- Raridade unificada de Comum a Épico; Lendário só para o terceiro olho.
- Editor de formas bezier com morph, zoom, pan, rotação e espelhamento dos olhos.
- Pilha de 15 efeitos com variação pelo DNA.
- Física com chacoalhar, arrastar e gravidade.
- Arquivo de rostos em IndexedDB.
- Documentação: `README.md`, `HANDOFF.md`, `docs/`.
