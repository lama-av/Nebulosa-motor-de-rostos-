# Processo — como a Nebulosa foi construída

Registro das decisões, na ordem em que aconteceram. Serve para entender por que o motor é como é.

## 1. Origem

O Astral Boy começou como um Tamagotchi com assistente de voz (v1, projeto XiaoZhi). Virou um companheiro **offline** (v2), inspirado no Starboy, com a placa Waveshare ESP32-S3-Touch-LCD-1.46C. Faltava um jeito de cada unidade ter um rosto único, vivo e reativo, sem guardar vídeos.

## 2. Decisão central: semente + espécie (ADR-001)

Três opções foram comparadas: rosto gravado por unidade, animações prontas (Lottie/GIF) e semente + espécie. Venceu a terceira: cada toy guarda só a semente; um arquivo da espécie transforma a semente em rosto, personalidade e cores, sempre do mesmo jeito.

## 3. O gerador de DNA

- Um byte por gene, cada gene com seu próprio sorteio (`rng(semente + nome do gene)`): gene novo nunca muda os bichinhos antigos.
- Distribuição em sino (média de 3 sorteios): a maioria sai perto do típico.
- Arquétipo pela cor do case (7 temperamentos), com o DNA variando em volta da média.
- Código legível `AB-XXXX-XXXX-C` com dígito verificador.

## 4. Visual

Iterações com o criador definiram: formas flat sem contorno e sem degradê; bochechas redondas que transbordam a tela, separadas das bochechas do case; rostos brancos comuns; moldura preta do LCD + aro na cor do case; corpo em gota com base redonda e argola atrás. O nariz foi removido de vez.

## 5. Editor de formas e efeitos

Editor bezier com zoom, pan, adicionar pontos, caixa de transformação, rotação, quina/curva no clique e alças simétricas com Ctrl. Formas de olho, pupila e bochecha; olhos espelhados pelo centro do rosto. Pilha de 15 efeitos com variação pelo DNA, incluindo pixelado animado.

## 6. Raridade unificada

Todas as formas ativas de um tipo disputam um sorteio só, com pesos por nível (Comum a Épico). O nível do bichinho combina a forma mais rara com os traços: dois raros = Épico; terceiro olho = Lendário.

## 7. Física e vida

Corpos soltos para olhos, pupilas e bochechas, presos à borda da tela; chacoalhar, arrastar e gravidade. Base para o comportamento no toy (acelerômetro).

## 8. Versionamento e port para o ESP32

Ver `docs/ARQUITETURA.md`. Resumo: o sorteio e a espécie congelam por versão; o motor evolui; teste dourado garante que navegador e ESP32 desenham igual; o ideal é um núcleo em C++ compilado para os dois.

## 9. Em volta do motor

Decididos no mesmo período, documentados nos links do `HANDOFF.md`: um bichinho por aparelho, encontros e Constelação, código de dono calculado pelo toy (carimbo com chave no eFuse), adesivo NFC NTAG213 igual em todos, web app na Cloudflare, espelho por QR, atualização por USB, viagem pelo espaço com passos e medalhas.
