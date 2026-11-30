# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões do motor em semver.

## [0.2.3] — 2026-11-30

### Revertido
- O editor volta ao estado da 0.2.0. As mudanças de 0.2.1 a 0.3.0 foram feitas por outra IA sem aprovação e pioraram o motor. Continuam no histórico do git (commit aeeef95) e podem ser recuperadas por partes.

### Adicionado
- PDF do plano de UX do editor em `docs/UX-EDITOR.pdf`.
- Tags de versão no git (`v0.1.0`, `v0.2.0`) para voltar a qualquer versão.

## [0.3.0] — 2026-11-30

### Alterado
- Modernização do espaço "Formas": novo layout em duas colunas (biblioteca à esquerda, editor à direita).
- Adicionada busca na biblioteca de formas.
- Otimização do espaço do editor para reduzir rolagem.

## [0.2.2] — 2026-11-30

### Alterado
- Aplicação do sistema visual moderno (tokens de cor, tipografia e refinamento de componentes).
- Ajuste de contraste e alinhamento do design conforme regras de "Sistema Visual".

## [0.2.1] — 2026-11-30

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
