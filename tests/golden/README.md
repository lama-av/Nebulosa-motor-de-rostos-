# tests/golden

DNAs de referência e resultados esperados (teste dourado).

## Rostos de referência da interface (`rostos-v0.2.0.json`)

Gravados uma vez, na fase 0 da modernização da interface, com o editor ainda igual à v0.2.0 (commit `8452816`). Toda versão nova do editor tem que desenhar exatamente estes rostos. Quem confere é o `tools/verificar.mjs`, que roda antes de cada commit.

| # | Código | Arquétipo · edição | Nível | O que cobre |
|---|---|---|---|---|
| 1 | AB-3F9C-21E7-P | equilibrado · PETG | Incomum | rosto que abre o editor; fundo escuro; pupila desenhada com efeito |
| 2 | AB-86B0-7A17-K | ranzinza · Resina | Épico | ciclope; fundo claro; efeito no olho e na boca |
| 3 | AB-B072-B51C-4 | curioso · Resina | Lendário | terceiro olho; efeito na boca e na bochecha |

Os PNGs `rosto-1/2/3-*.png` ao lado são os mesmos rostos, para ver com os olhos.

Como cada rosto é desenhado: o rosto neutro, pelo próprio motor (`drawFace`, o mesmo caminho da Galeria e dos Favoritos), numa tela de 412×412 px (o display do toy), com o tempo parado (t = 0, sem piscar, sem física e `performance.now()` congelado), usando a espécie que o editor carrega numa aba limpa (`SPECIES0` mais as migrações). O arquivo guarda o PNG e uma impressão digital (SHA-256) do fenótipo: se o fenótipo for igual e só os pixels mudarem, a causa provável é uma troca da versão do navegador do Playwright, não do motor.

Não regrave estes rostos para fazer um teste passar. Rosto diferente quer dizer que o motor mudou, e isso é proibido nesta tarefa.

## Teste dourado do sorteio (ainda por fazer)

1.000 DNAs com os resultados esperados, para o ESP32 bater 100% com o navegador: ver `docs/ROADMAP.md`, fase 1.
