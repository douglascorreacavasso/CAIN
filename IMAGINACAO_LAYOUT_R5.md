# CAIN_Lab R5 — aprendizagem comparativa com certificado de alcance

**Gates técnicos aprovados no proxy 2D sintético, não promovido.** Não altera R3/R4, CAIN_Lab instalado, CAIN Autotelic, PLAYER, Dungeon Tycoon, NERAEL ou dados pessoais.

## Hipótese e banco novo

R4 demonstrou duas mudanças que destruíram uma rota válida, mesmo com guarda estatística. R5 exige certificação rígida compartilhada **antes da escolha**, para ambos os braços com as mesmas 12 propostas nativas R3 D0 por mundo. Certificado:
1. Motor CAIN geométrico aprova a proposta original.
2. Discos projetados x/z não cruzam quadrados das células de parede nem limites do ambiente, margem > .001.
3. Na grade finita 31×31, avatar raio .14 deve atingir início, objetivos na ordem e saída sem colisão. BFS com quatro vizinhos.
4. Somente candidatos certificados são elegíveis. Se nenhum, abstenção. Não editar paredes ou objetos para maquiar desempenho.

É certificado **na projeção e na grade**, não navmesh contínua 3D, física ou diversão. Ambos braços pagam os mesmos cálculos de certificado; a política de escolha não usa a utilidade do juiz na reserva, apenas característica geométrica e margem da parede. O baseline escolhe por métrica declarativa entre certificados; o aprendiz prevê vantagem comparativa por regressão ridge de feedback sintético. Alternativa só muda se vantagem prevista supera margem calibrada. Sem pares/calibração suficientes ou alternativa, mantém baseline. Brain.commit apenas em sandbox novo.

Treino 96 novos mundos (74 certificados, 63 com alternativa), 205 pares efetivos; calibração 48 novos mundos (45 certificados, 32 com alternativa, 21 mudanças previstas acima margem .015). Reserva 80 mundos inéditos em famílias nunca vistas islands e doublegate (40 cada). Sementes sem interseções com R3/R4/treino/calibração; código/teste/base nativos e modelo hash congelado antes da reserva. Nenhum dado de R4 holdout para ajuste. Gates pré-fixados: cobertura mundos certificados ≥70% e ≥65% cada família, zero regressão validade, ganho de utilidade ≥.02 e IC bootstrap inferior >0, mudanças ≥15%, diversidade ≥95% baseline, cobertura espacial não inferior em .03, todas famílias com ganho positivo. Não usar como avaliação humana.

## Resultado congelado — 80 mundos × 12

960 propostas e 960 chamadas de certificado **compartilhadas** por ambos; 465 certificadas (48,44%). Recusadas: 414 sobreposição parede/limite, 33 objetivo inalcançável na grade, 48 critério geométrico nativo. Nenhuma cena não certificada escolhida. 160 cenas escolhidas revalidadas na geração do relatório, precisamente mesmo certificado, margem, comprimento de percurso e utilidade.

| Métrica | Baseline | Aprendiz |
|---|---:|---:|
| Mundos certificados | 80/80 | 80/80 |
| Utilidade média (abstenção = 0) | .670886 | .711442 |
| Cobertura espacial | .910601 | .895786 |
| Tipos próximos à rota | 1.5000 | 2.2375 |
| Diversidade geométrica de seleção | .418944 | .465265 |
| Menor margem em parede | .010777 | .010777 |

Ganho pareado .040555 (+6,05%) IC95% bootstrap [.030284,.051405], 45 vitórias, 1 derrota de utilidade sem perder validade, 34 empates. 52 mudanças, 28 abstenções de mudança. ZERO regressões de alcance. Islands 40/40 rotas e utilidade .647394→.695532; doublegate 40/40 e .694379→.727352. Diversidade +11,06%; perda cobertura de 1,48 pp dentro tolerância explícita. **7/7 gates passaram**. Não retunar esta reserva nem confundir com capacidade de criação de jogo real.

Amostras visuais posteriores (não representativas): ganho 851119, perda utilidade mantendo rota 858204, abstenção 851555. Prova Edge isolada com 6 mapas SVG gerados por dados próprios, sem rede. Sem humano no feedback, sem sugestões de jogos de terceiros nem execução de jogo real.

## Reprodução

```
node test_imagination_layout_certified.js --train
node test_imagination_layout_certified.js --hold
node render_imagination_certified_proof.js
```
Treino antes do holdout; manifesto e pesos verificados pelo script. `experimentos/imagination-layout-r5/` preserva manifesto, modelo, resumo, métricas por semente, HTML e screenshot. `promotion:false` permanece sempre até integrar, validar e avaliar jogo próprio independente com interação/objetivos e feedback legítimo. O primeiro resultado de ganho aprendido com certificado é de um proxy técnico, não prova de criatividade humana ou de que as sugestões ao PLAYER já sejam úteis.
