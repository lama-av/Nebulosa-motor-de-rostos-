# Roadmap

## Fase 1 — Congelar a identidade

- [ ] Especificar o sorteio `G1` por escrito (hash, ordem, pesos)
- [ ] Gerador tira todos os genes do código AB + edição
- [ ] Decisões do sorteio só com inteiros
- [ ] Exportar o pacote `Ed1` (`especie.json`) e congelar
- [ ] Criar `tests/golden/` com 1.000 DNAs e resultados esperados

## Fase 2 — Núcleo em C++

- [ ] Portar sorteio e fenótipo para `core/`
- [ ] Exportador `especie.json` -> `especie.bin` em `tools/`
- [ ] Rodar o teste dourado no ESP32 (100% igual)
- [ ] Desenho de formas flat no ESP32 a 30 quadros por segundo

## Fase 3 — Um código só

- [ ] Compilar `core/` para WebAssembly
- [ ] Trocar o núcleo JavaScript do editor pelo WebAssembly
- [ ] Usar o mesmo núcleo no web app do Astral Boy

## Melhorias do editor

- [ ] Formas desenhadas respondendo ao rig da pose
- [ ] Colisões da física com a distância real dos olhos
- [ ] Galeria sem salvar lote automaticamente
