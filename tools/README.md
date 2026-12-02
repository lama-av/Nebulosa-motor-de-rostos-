# tools

Ferramentas do projeto. O editor (`editor/index.html`) não depende de nenhuma delas.

## `verificar.mjs`: rede de segurança do editor

Abre o editor num Chromium sem janela, em 1440×900 e 1024×768, e confere:

1. **Mesmo DNA, mesmo rosto:** os 3 DNAs de `tests/golden/rostos-v0.2.0.json` desenham exatamente o rosto de referência.
2. **Variáveis CSS:** todo `var(--x)` usado está definido.
3. **CSS sem duplicata:** nenhum seletor repetido no mesmo nível.
4. **Save:** salvar → recarregar num navegador limpo → abrir o arquivo traz de volta as mesmas formas e poses.
5. **Abas:** cada aba (ou espaço) abre, sem id repetido e sem rolagem de lado.
6. **Console:** nenhum erro em nenhuma página aberta.

Tira um print de cada aba nos dois tamanhos em `tests/prints/<versão>/` (a versão vem do `CHANGELOG.md`) e termina com `RESULTADO: PASSOU` ou `RESULTADO: FALHOU`, com o motivo. Roda em uns 25 segundos.

Instalar, uma vez só:

```
npm install
npx playwright install chromium
```

Usar, antes de cada commit:

```
node tools/verificar.mjs
```

Opções: `--sem-prints` (mais rápido), `--versao X.Y.Z` (pasta dos prints), `--editor ARQUIVO` (testa outra cópia do editor; serve para testar o próprio teste) e `--gravar-rostos` (só na fase 0; não sobrescreve os rostos de referência sem `--sobrescrever`).

O Playwright fica preso na versão 1.65.1 no `package.json` de propósito: os rostos de referência foram gravados com o Chromium dessa versão.
