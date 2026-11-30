# Arquitetura

Versão completa no doc ADR-001/ADR-002 (link no `HANDOFF.md`). Aqui fica o essencial para quem programa.

## Camadas

```
Identidade  ->  Genoma  ->  Fenótipo  ->  Comportamento  ->  Pose  ->  Animador  ->  Desenho
(semente)      (bytes)     (rosto neutro,   (estado e        (ajustes   (molas,      (formas flat
                            personalidade,   estímulos)       sobre o    piscar,      a cada quadro)
                            paleta)                           rosto)     olhar)
```

- **Uma vez por bichinho:** identidade, genoma e fenótipo (função pura: mesma entrada, mesmo resultado).
- **A cada quadro:** comportamento, pose, animador e desenho.

## Versões

| Versão | Exemplo | Regra |
|---|---|---|
| Sorteio | `G1` | Nunca muda depois de lançada; mudança vira `G2` |
| Pacote da espécie | `Ed1` | Congela no lançamento da edição |
| Motor | `v1.0.0` | Evolui livremente (semver) |
| Cartão estelar | `C1` | Toy antigo mostra silhueta para cartão mais novo |

Cada bichinho guarda ao nascer: `DNA + G1 + Ed1`.

## Determinismo

- Decisões (forma, cor, raridade) só com inteiros e um hash definido por escrito; sem `Math.random`.
- Teste dourado: 1.000 DNAs geram um arquivo de resultados; o ESP32 precisa bater 100%.

## Alvo no ESP32-S3

- Quadro de ~340 KB na PSRAM (8 MB); alvo de 30 quadros por segundo; redesenhar só a área que mudou.
- Dois núcleos: um para sensores, física e rádio; outro só para desenho.
- Formas já reamostradas no pacote binário (`especie.bin`); o toy só preenche polígonos.

## Estrutura planejada do repo

```
editor/        protótipo e editor no navegador (hoje)
core/          núcleo em C++ (sorteio, fenótipo, formas, desenho)
core/wasm/     build para o navegador
tests/golden/  DNAs de referência e resultados esperados
tools/         exportador especie.json -> especie.bin
docs/          processo, arquitetura, roadmap
```
