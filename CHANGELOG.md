# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões do motor em semver.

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
