# HANDOFF — Nebulosa

Arquivo de passagem de contexto. Leia antes de mexer no código, seja você, um colaborador ou um assistente de IA no VS Code. Atualize ao fim de cada sessão de trabalho.

**Última atualização:** 02/12/2026 · **Versão do editor:** 0.12.1 (publicada na `main` em 02/12/2026 a pedido do Raphael, com as tags v0.3.0 a v0.12.1; instalável como app no Android pelo Chrome: `editor/manifest.webmanifest`, `editor/sw.js`, ícones em `editor/icones/`; site no ar em https://lama-av.github.io/Nebulosa-motor-de-rostos-/editor/index.html; layout modo Foco: trilho `#trilho` à esquerda, palco no meio com a doca Sortear rosto/corpo sempre junto, janela `.panel` flutuante à direita) · **Tarefa em andamento:** modernização da UI, ver `docs/TAREFA-UX-AGENTE.md`. Fases 0 a 7 feitas, mais o pendente da 0.9 na 0.12.0 (rosto inteiro, força dos efeitos, repouso da forma, miniatura animada); **save v2** (`formatoSave: 2`, `emocoes`; `poses` continua espelhando o primeiro quadro). Modernização da UI fechada e publicada. Próximo passo, com o ok do Raphael: limpar as formas "(cópia)" do `SPECIES0` e começar a Fase 1 do `docs/ROADMAP.md` (congelar o `G1`). (Tentativa anterior guardada na branch local `ux/tentativa-1`.)

## Regra de ouro para IAs (desde 0.2.3)

- **Nunca dar push direto na `main` sem o Raphael aprovar.** Trabalhe numa branch (ex.: `ux/modernizacao`), só local; o Raphael revisa e publica.
- Antes de mudar o editor, leia `docs/TAREFA-UX-AGENTE.md` (briefing passo a passo) e o plano em `docs/UX-EDITOR.pdf`, uma fase por vez.
- Cada versão aprovada vira um Release no GitHub (`v0.2.0`, `v0.3.0`...). Para voltar o editor: `git checkout 8452816 -- editor/index.html` (0.2.0) ou pelo nome do release, quando existir.
- Em 30/11 uma IA publicou 0.2.1 a 0.3.0 sem aprovação; foi revertido na 0.2.3. O código dela está no commit `aeeef95`.

## O projeto em 30 segundos

- **O que é:** motor que gera e anima rostos únicos a partir de um DNA, para o Astral Boy (toy colecionável com ESP32-S3, tela redonda 412×412).
- **Estado:** protótipo funcional no navegador (`editor/index.html`, um arquivo só, JavaScript puro, sem dependências).
- **Dono:** Raphael Magalhães (LAMA). Artista 2D/3D, pouca experiência com código: explicar em português, simples e passo a passo.

## Documentos de referência (fora do repo)

| Doc | Link |
|---|---|
| Bíblia do Produto | https://claude.ai/artifact/5tTppkA7oX84gx5czZ8Cjq |
| Arquitetura e DNA (ADR-001 e ADR-002) | https://claude.ai/artifact/M76XWwdjbPJG9VSeup7UG2 |
| Web App: arquitetura e sistema | https://claude.ai/artifact/JuoXzWhZCPr11mx47wFi7C |
| Web App: UX, fluxo e wireframes | https://claude.ai/artifact/UXkQ82UqmCDAuh1nbuHCyR |
| UX do toy | https://claude.ai/artifact/ASBAKG9FcDbnTfzJdiJyPV |
| Precificação e marketing | https://claude.ai/artifact/1puoNR3BtfuBNqTWEmjt9W |
| UX do editor (fonte do `docs/UX-EDITOR.pdf`) | https://claude.ai/artifact/EoNqvDFfxbnak5XznTNrDJ |

Repo do firmware do toy (v1): https://github.com/lama-av/astral-boy

## Documentos de referência no repo (`docs/`)

Estes arquivos são fonte da verdade. **Nunca apague, renomeie ou mova** sem o Raphael pedir; ao mudar algo que eles descrevem, siga o que está neles.

| Arquivo | O que é |
|---|---|
| `docs/UX-EDITOR.pdf` | Plano de UX do editor **com os wireframes** (modo Foco minimalista, Galeria Céu, Formas com barra de ferramentas, Emoções com linha do tempo, máquina de emoções). Referência visual obrigatória para qualquer mudança de interface |
| `docs/DESIGN.md` | Identidade visual do editor ("o céu onde os bichinhos nascem"): cores, tipo, palco, movimento, texto e o que não fazer. Vence outros docs em aparência |
| `docs/TAREFA-UX-AGENTE.md` | Roteiro passo a passo da modernização da UI (fases, tokens, testes) |
| `docs/ARQUITETURA.md` | Camadas do motor, versões (`G1`, `Ed1`, semver) e determinismo |
| `docs/PROCESSO.md` | Como o trabalho é feito e revisado |
| `docs/ROADMAP.md` | O que vem depois |

PDFs, wireframes e imagens de referência novos entram em `docs/` (imagens em `docs/img/`) e ganham uma linha nesta tabela.

## Regras que não podem ser quebradas

1. **O rosto de um bichinho nunca muda depois que nasce.** Mesmo DNA + mesma edição = mesmo rosto, no navegador, no ESP32 e em qualquer versão futura.
2. **Decisões do sorteio só com números inteiros** (forma, cor, raridade). Decimais só para valores contínuos (tamanho, posição).
3. **Sorteio (`G1`) e pacote da espécie (`Ed1`) congelam no lançamento.** Mudança vira `G2` / `Ed2`, nunca edição da antiga.
4. **Nenhuma chave secreta no repo.** A chave do código de dono vive no eFuse do chip e nos Segredos da Cloudflare.
5. **Estética:** só formas 2D flat, sem contorno, sem degradê. Sem nariz. Raridade das formas vai de Comum a Épico; Lendário é só o terceiro olho.

## Mapa do código (`editor/index.html`)

| Parte | Funções principais |
|---|---|
| DNA e genes | `genome()`, `genePool()`, `TIER_I`, `GENE_SLOT` |
| Fenótipo | `phenotype(g, archKey, ed, sp, luck)` |
| Desenho | `faceAt()`, `eye()` (modos `eye` e `pupil`), `mouth()`, `cheeks()`, `drawDevice()`, `bodyPath()` |
| Formas | `shapeFrom()`, cache `SHAPES`, 96 pontos por forma, morph em `morphStep` |
| Efeitos | `FX_DEFS`, `fxPts()`, `fxVarFor()` |
| Física | `stepPhysics()`, gravidade `GRAV_ON` |
| Editor de formas | `edDraw`, `edPos`, `toggleAnchor`, `splitSeg`, `rotA` |
| Arquivo de rostos | IndexedDB `nebulosa` (`dnas`, `especies`): `arqSave`, `arqLoad`, `arqRender` |
| Persistência | `localStorage` chave `nebulosaSP` (espécie); fora do save: `nebulosaSalvo`, `nebulosaFormasFav`, `nebulosaFormasRecentes`, `nebulosaEditorPrefs`, `nebulosaNav` (parte, emoção, Editar/Céu) |
| Navegação (0.10.0) | rotas no endereço: `irRota(r, trocar)`, `aplicarRota()` (rota → nível e módulo), `voltar()`, `renderMigalhas()`, `renderGrupo(g)`, `zoomPalco(parte)`; tabelas `NOMES`, `GRUPOS`, `ROTA_PARTE`; `setMode(m)` só troca o módulo; palco clicável: `partesNoPalco()` (só lê posições do rosto), `parteEm(e)`, `drawAlvo()` |
| Módulo da parte | `renderParte()`, `formasDaParte(slot)`, `formaDoBicho(slot)`, `abrirFormas(este, foco)`; Contorno e Terceiro olho não têm forma desenhada (só Animar) |
| Poses (0.6.0) | `POSE_GRUPOS`, `setPoseVal(k, v)`, segurar `\` = antes/depois (`poseAntes`) |
| Emoções (0.9.0) | `SP.emocoes` (clipes); `migrarEmocoes(sp)`, `espelharPose(id)`, `avaliarClipe(id, ms)`, `phComCor(ph, cor)`, `gravarQuadro(id, k, v)`, `renderTL()`, estado `TL`; ganchos só de leitura em `Face.target` (`clipD`) e `morphTarget` (`clipFormas`) |
| Animação extra (0.12.0) | `RIG_EXTRA` + `rigDe(k)` (faceX, faceY, faceS, faceR, fxForca: fora do `RIG`, o motor ignora); `ROSTO` (suavizado no `frame`), `extrasDoClipe(d, ex)`, `moverRosto(c, X, ph)` em `drawDevice`/`drawFace`, `morphComFx(M, k)`; repouso: `REPOUSO`, `REPOUSO_MAPA`, `repousoDeltas(f, ph, t)` somado ao `clipD` com `somarD`; miniatura: `animarMini(row)`, `pararMini()`, `repousoForma(F, t)`; `rostoAtual()` só para testes |
| Extras (0.11.0) | travas: `TRAVA_GENE` (parte → gene), `assinaturaGene(ph, k)`, `travaMuda()`, `renderTravas()`; `roll()` procura um DNA real com as travas (`TRAVA_TENTATIVAS`); histórico: `hist`/`fut` guardam `{sp, rot, tela, t}`, `rotuloAcao()`, `renderHist()`; atalhos: tabela `ATALHOS` gera `#atalhosLista` e as teclas da paleta; paleta: `comandos()`, `abrirPaleta()`, `renderPaleta()`; Céu: `renderCeu(novo)`, `eixosCeu()`, `acender()`, `cartaoCeu(x)`, estado `CEU` |
| Toque (0.8.0) | ouvintes de captura em `#fEd`: caneta edita, dois dedos zoom/pan, toque com dois dedos desfaz; `pressaoCaneta` |
| Testes | `node tools/verificar.mjs` (rostos de referência, save, Formas, Poses, navegação, emoções, extras, 8 tamanhos com toque); `tools/medir-tela.html` para o tablet. A pasta de prints sai da versão no topo do `CHANGELOG.md`: escreva a entrada nova antes de rodar, senão ela grava por cima dos prints da versão anterior |

Navegação em quatro níveis (desde 0.10.0): **Início** `#/` (Rosto, Corpo, Jeito de ser, Céu; Sortear rosto e Sortear corpo) → **Grupo** `#/rosto` → **Parte** `#/rosto/olhos` (Forma, Cor, Efeitos, Animar) → **Ferramenta** `#/rosto/olhos/forma` (Pronto volta um nível). Também `#/corpo/case`, `#/corpo/material`, `#/jeito/personalidade`, `#/jeito/emocoes`, `#/ceu`, `#/especie`, `#/testar` (a ficha do bicho fica no Início desde 0.10.1). Voltar, Esc e o voltar do navegador sobem um nível. Barra de cima: Buscar (Ctrl+K, paleta de telas, ações, formas, emoções e genes); nas ferramentas, Desfazer, Refazer, Histórico e Pronto. Menu ⋯: Abrir e Salvar save, Regras e exportar espécie, Histórico de mudanças, Atalhos (tecla ?), Restaurar espécie padrão (confirmação escrita). Os módulos antigos continuam como `[data-mode]`: `inicio`, `grupo`, `criar` (ficha), `parte`, `pers`, `especie`, `poses`, `formas`, `sim`, `galeria`, `corpo`.

## Onde fica o trabalho salvo

- **Padrão do código:** a espécie (formas, raridades, poses/emoções, efeitos, arquétipos) está embutida em `SPECIES0` no `editor/index.html`. Abre igual em qualquer navegador.
- **Cópia de segurança:** `saves/especie-padrao-2026-11-30.json`.
- **Edições do dia a dia** ficam na memória do navegador (`localStorage`), que é diferente em cada navegador e app. Para não perder: aba Espécie → **Baixar save** (ou Copiar especie.json) ao fim de cada sessão, e guardar em `saves/`.
- **Não entram no save:** cores do corpo, favoritos e o arquivo de rostos da Galeria (este tem seu próprio Copiar/Importar).

## Limitações conhecidas

- Formas desenhadas à mão não respondem ao rig da pose (sorriso e abertura).
- Colisões da física usam a distância original entre os olhos.
- Clicar no rosto leva à parte; o carinho por clique só existe em Testar.
- "Cor" de uma parte é a cor dela na emoção (quadro da linha do tempo). A cor de nascença vem do DNA e não é editável por parte.
- "Trocar forma" só mostra outra forma no bicho para ver; o DNA continua decidindo a forma.
- Rosto inteiro: as bochechas da tela continuam recortadas pelo círculo original, então com o rosto muito deslocado a borda delas aparece reta; as regiões de toque do palco não acompanham o rosto movido.
- Força dos efeitos multiplica só a intensidade (`amp`) de todos os efeitos do rosto juntos; velocidade e os outros parâmetros não animam (mudar a velocidade no tempo faria a fase pular).
- Repouso só existe em forma desenhada (as formas do sistema não têm onde guardar) e vira um vai e vem no rig (tamanho, posição, inclinação), não um transform da forma em si; o firmware ainda não lê `repouso`.
- Miniaturas da biblioteca usam o desenho cru da forma: formas desenhadas fora do centro aparecem cortadas (já era assim; a animada segue a parada).
- Contorno da boca no palco é aproximado (a boca autoral não expõe a caixa dos pontos como o olho).
- Números reais do tablet XPPen ainda não medidos (abrir `tools/medir-tela.html` deitado e em pé); salvar e abrir save no Android não testado.
- Clique duplo longe do meio de um slider de pose gera dois passos de desfazer.
- Mudanças em Personalidade (médias dos arquétipos) não entram no desfazer nem no histórico (já era assim antes da 0.11).
- Travar no sorteio procura até 4.000 DNAs reais; com várias travas raras pode não achar, e aí o rosto usa os genes travados (fica "modificado", com aviso).
- O Céu mostra os primeiros 300 rostos de um lote (a Tabela conta todos). Com muitas formas na espécie, os nomes dos setores encurtam; a espécie padrão tem várias formas "(cópia)" que poluem o Céu e a paleta, vale limpar.
- Da lista do PDF para a Fase 7 ficaram de fora: "variar só isto" separado (o "Trocar forma" cobre ver outra forma) e exportar GIF.
- O gerador ainda usa só parte da semente; precisa tirar todos os genes do código AB + edição (ver `docs/ROADMAP.md`).

## Próximos passos

1. **Agora:** modernizar a UI do editor em 6 fases (`docs/TAREFA-UX-AGENTE.md`), sem mexer no motor.
2. Depois (`docs/ROADMAP.md`): congelar o sorteio `G1` com decisões só em inteiros e criar o teste dourado.

## Como trabalhar neste repo

- Abrir a pasta no VS Code; instalar as extensões recomendadas quando ele perguntar.
- Testar: abrir `editor/index.html` no navegador (ou Live Server).
- Commits pequenos, em português, dizendo o que mudou ("Corrige pupila cortada no olho estrela").
- Ao terminar uma sessão: atualizar a seção "Última atualização", as limitações e o `CHANGELOG.md`.
