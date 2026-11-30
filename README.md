# Nebulosa — motor de rostos
<img width="1143" height="986" alt="image" src="https://github.com/user-attachments/assets/83005ad4-8045-428c-9db8-58a200edc226" />

Motor que gera e anima rostos únicos a partir de um DNA. Criado para o **Astral Boy**, um companheiro colecionável com ESP32-S3, mas pensado para qualquer artista criar a própria espécie de bichinho digital.

Cada código de DNA gera sempre o mesmo rosto, as mesmas cores, a mesma raridade e a mesma personalidade. Nenhum desenho é guardado: o rosto é refeito na hora a partir dos números.

## O que tem aqui

| Pasta | O que é |
|---|---|
| `editor/` | Editor e protótipo no navegador: criar rostos, editar a espécie, formas bezier, efeitos, poses, simulador e galeria |

Planejado: `core/` com o núcleo em C++ (o mesmo código para o ESP32 e para o navegador, via WebAssembly) e `tests/` com o teste dourado de DNAs.

## Como abrir

Abra `editor/index.html` no navegador. Não precisa instalar nada.

## Como funciona, em resumo

1. **Identidade:** o número único do chip + a edição viram uma semente e o código `AB-XXXX-XXXX-C`.
2. **Genoma:** cada gene é um byte com sorteio próprio, em distribuição de sino.
3. **Fenótipo:** os genes viram o rosto neutro, a personalidade e a paleta.
4. **Animação:** poses como ajustes sobre o rosto, molas por eixo, piscar e olhar.
5. **Desenho:** formas flat, sem contorno, desenhadas a cada quadro.

## Versionamento

A aparência de um bichinho nunca pode mudar depois que ele nasce. Por isso:

- **Sorteio (`G1`, `G2`…):** a regra que transforma DNA em genes; depois de lançada, nunca muda.
- **Pacote da espécie (`Ed1`…):** formas, pesos e paletas de cada edição; congelado no lançamento.
- **Motor (`v1.0.0`…):** animação e desenho; evolui livremente.

## Licença

- **Código do motor e do editor:** MIT (veja `LICENSE`).
- **Personagem Astral Boy, suas formas, paletas, nome e lore:** todos os direitos reservados. Use o motor para criar a sua própria espécie.

Criado por Raphael Magalhães (LAMA).
