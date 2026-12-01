# Nebulosa — guia de design da interface

Fonte da verdade para **cor, tipo, forma, movimento e texto** do editor. Quando este guia e outro documento discordarem sobre aparência, este guia vence. Para estrutura e fluxo (espaços, módulos, telas), vale o `docs/UX-EDITOR.pdf`.

## 1. A ideia em uma frase

O editor é **o céu onde os bichinhos nascem**: um fundo de noite índigo, calmo, onde a única luz forte é a **estrela** (o amarelo da ação) e o próprio rosto do bicho. Tudo o mais fica quieto.

- **Para quem:** o Raphael e artistas de toy art que vão abrir o projeto (open source). Pessoas visuais, que passam horas ajustando detalhe.
- **O trabalho da tela:** deixar o rosto vivo no centro e as ferramentas a um gesto de distância, sem nunca competir com ele.
- **De onde vem a identidade:** a lore (um ser interdimensional que veio de uma forma brilhante), o nome Nebulosa, o ovo de TPU branco do produto e o rosto chapado, sem degradê.

## 2. O que deixa a tela bonita aqui (e o que não fazemos)

**Gastamos a ousadia em um lugar só: o palco.** O rosto aparece dentro da tela redonda do toy, no tamanho real, cercada por um anel branco-ovo (a cor do case). É a única peça "de produto" da interface. O resto é ferramenta discreta.

Não fazemos, porque são as marcas de interface genérica feita por IA:

- Fundo quase-preto neutro (`#0E0E12`, `#111`) com um único acento neon. Nosso fundo é **índigo de verdade**, uma cor com nome.
- Rótulos em CAIXA ALTA espaçada em cima de cada bloco ("BIBLIOTECA", "EFEITOS"). Títulos de módulo vão em **frase normal**, em Fredoka.
- Metadados colados com ponto do meio ("Arqueado 2 · olho · raro"). Cada informação é um elemento próprio (nome em texto, nível em chip).
- Fonte monoespaçada para números de slider e rótulos pequenos. Mono só no **código do DNA** (que é de fato um código).
- Seta "→" no fim de botão e link.
- Cartões idênticos com o mesmo raio e a mesma sombra cinza em tudo. Raios variam pela hierarquia e não usamos sombra (seção 5).
- Degradê, vidro fosco (glassmorphism), brilho neon, emoji em botão.
- Animação de entrada em cada painel ao carregar a página.

## 3. Cores

| Nome | Token | Hex | Uso |
|---|---|---|---|
| Céu | `--bg` | `#120F2E` | Fundo do app (60%) |
| Poeira | `--surface` | `#1C1842` | Módulos, trilho, doca (30%) |
| Poeira clara | `--surface-2` | `#262156` | Hover, campos, linha selecionada |
| Órbita | `--border` | `#3A3478` | Divisórias decorativas |
| Órbita forte | `--border-strong` | `#7069C4` | Borda de campo, pílula, botão secundário (contraste ≥ 3:1) |
| Luz | `--text` | `#F1EEFF` | Texto principal |
| Bruma | `--text-muted` | `#A9A3D6` | Rótulos, ajuda, valores secundários |
| **Estrela** | `--accent` | `#FFD36E` | A cor da ação: botão primário, seleção, foco, quadro-chave (10%) |
| Texto na estrela | `--on-accent` | `#1A1533` | Texto e ícone sobre `--accent` |
| Alerta | `--danger` | `#FF6B7A` | Apagar, erro |
| Ok | `--success` | `#6EE7A8` | Salvo |
| Ovo | `--egg` | `#F4F4F8` | Anel do palco (cor do case) |

Raridade (sempre chip com cor **e** nome): comum `#B4B0CF` · incomum `#6EE7A8` · raro `#6FB7FF` · épico `#D59CFF` · lendário `#FFD36E` (o mesmo amarelo da estrela: o terceiro olho é a coisa mais rara que existe).

Contraste medido: Luz sobre Céu 16:1; Bruma sobre Poeira 7:1; texto sobre Estrela 12:1; Órbita forte sobre Poeira 3,6:1. Nada abaixo de 4,5:1 para texto.

**Regra da estrela:** no máximo **um** elemento amarelo cheio por área visível (o botão principal *ou* a seleção ativa). Se tudo é estrela, nada é.

## 4. Tipografia

Duas famílias, cada uma com um papel claro (as duas já carregadas no editor; nenhuma fonte nova):

- **Fredoka** (redonda, de brinquedo, a voz da marca): nome das partes e grupos, título dos módulos, nome do bicho, botões primários, chips de emoção.
- **Inter** (precisa, para controle denso): rótulos, valores, listas, campos. Números com `font-variant-numeric: tabular-nums` para não pularem ao mudar.
- **Mono** só no código do DNA (`AB-XXXX-XXXX-C`).

| Papel | Família | Tamanho / peso | Entrelinha |
|---|---|---|---|
| Nome do bicho no palco | Fredoka | 22 / 600 | 1.2 |
| Grupo de partes e "Editar / Céu" | Fredoka | 17 / 600 | 1.25 |
| Título de módulo | Fredoka | 14 / 600 | 1.3 |
| Corpo e rótulos | Inter | 13 / 400 e 500 | 1.45 |
| Ajuda e meta | Inter | 11.5 / 400 | 1.4 |

Frase normal em tudo (nada de CAIXA ALTA). Linhas de ajuda com no máximo ~60 caracteres.

## 5. Forma, espaço e profundidade

- **Grade de 4 px.** Padding de módulo 16; entre controles 12; entre grupos 20.
- **Raios por hierarquia:** campo 6 · módulo 12 · pílula, chip e doca totalmente redondos · palco = círculo.
- **Profundidade por borda, não por sombra.** Módulo = `--surface` + 1 px `--border`. Ativo = 1 px `--accent`.
- **Alvos de clique:** 28 px no mouse, 32 px em chips, **44×44 px com caneta ou toque** (`@media (pointer: coarse)`). Texto nunca abaixo de 12 px para caber.
- **Larguras:** só três tokens, `--vp-narrow` 375, `--vp-medium` 768, `--vp-wide` 1280. Tablet alvo: XPPen Magic Drawing Pad no Chrome (ver PDF, seção "Tablet e celular").
- **Hover é extra:** dica, prévia e ações secundárias também funcionam por toque longo ou botão visível; o que só aparece no hover fica dentro de `@media (hover: hover)`.

## 6. O palco (a peça memorável)

- Círculo do tamanho real da tela de 1,46″ (412 px a 100%), fundo preto puro da tela (`#000`, é a tela física), anel de 10 px em `--egg` em volta, como o case visto de frente.
- Botão "1:1" alterna entre tamanho real e ampliado.
- Opcional, desligado por padrão: poucas estrelas paradas e fracas (opacidade ≤ 0,2) no céu ao redor do palco. Nunca animadas.
- Nada encosta no palco: os módulos ficam na faixa reservada da direita.
- **O palco é o menu:** cada parte do rosto e o anel do case são tocáveis. Contorno tracejado em `--accent` ao pairar (só com hover) e contorno cheio quando selecionada. Nunca muda a cor do rosto para indicar seleção.

## 7. Movimento

- **Um único momento coreografado: o nascimento.** Ao sortear um rosto, ele surge do centro do palco (escala 0,85→1 e opacidade 0→1, 320 ms, `cubic-bezier(.2,.8,.2,1)`). É o "uau" da ferramenta.
- O resto só se mexe em resposta a uma ação: hover 120 ms, abrir/fechar módulo 200 ms, só `opacity` e `transform`.
- Nada anima sozinho ao carregar a página. Nada pisca para chamar atenção.
- `prefers-reduced-motion: reduce` → tudo instantâneo, inclusive o nascimento.

## 7b. Navegação e hierarquia

- **Quatro níveis:** Início, Grupo, Parte, Ferramenta. Cada tela responde uma pergunta só. Detalhe no PDF, seção "Navegação: hierarquia de telas".
- **Voltar** em Fredoka 14/600 com seta, canto de cima à esquerda, 44 px de alvo; **migalhas** em Inter 11.5 `--text-muted`, o nível atual em `--text`.
- **Botões de escolha** (Rosto, Olhos, Forma): grandes, `--surface` com `--border-strong`, nome em Fredoka; nunca amarelos. O amarelo é só da ação principal da tela.
- **Títulos de nível** em Fredoka 17/600 (o nome da parte ou grupo), sem rótulo em cima.
- **Transição de nível:** aproxima ao entrar, afasta ao voltar, 240 ms, só `transform`.

## 8. Ícones

- Um conjunto só, traço de 1,5 px, cantos arredondados, 20 px dentro de botões de 28–36 px. Desenhados em SVG inline no próprio arquivo (sem biblioteca externa).
- Todo botão só-ícone tem `aria-label` e dica com nome + atalho ("Caneta (P)").

## 9. Texto da interface

- Verbo primeiro, dizendo o que acontece: "Sortear rosto", "Duplicar forma", "Salvar save". Nunca "OK" ou "Enviar".
- O mesmo nome do começo ao fim: o botão "Apagar forma" gera o aviso "Forma apagada. Desfazer".
- Erro diz o que houve e como resolver, sem pedir desculpas: "Este arquivo não é um save do Nebulosa. Escolha um .json salvo pelo editor."
- Vazio convida a agir: "Nenhuma forma com esse nome. Limpar busca".
- Palavras do mundo do bicho onde ajudam, sem enfeite: espécie, forma, pose, emoção, nascer.

## 10. Checklist antes de cada commit visual

- [ ] Só os tokens deste guia; nenhum hex solto no CSS fora do `:root`.
- [ ] No máximo um amarelo cheio por área.
- [ ] Nenhum rótulo em caixa alta, nenhum "·" juntando metadados, nenhum "→" em botão, mono só no DNA.
- [ ] Texto ≥ 4,5:1, bordas de controle ≥ 3:1, foco visível.
- [ ] Print em 1440×900 e 1024×768 comparado com o wireframe do PDF. Pergunta final: "se eu tirar um enfeite, fica melhor?" Se sim, tire.
