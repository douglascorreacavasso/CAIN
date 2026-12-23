# R6 — Contraprova em motor real do PLAYER (não promovida)

Projeto autoral isolado **Jardim das Relíquias**: NPC em grade, coleta em ordem de duas relíquias e saída. Não usa masmorra, saves ou jogos do usuário. Não é uma publicação de jogo acabado: a prova roda o motor nativo de navegação e objetivos do PLAYER (npc_navigation.path e npc_objectives.stepRuntime), não a interface de jogo, não é navmesh 3D e não mede diversão humana.

Protocolo pré-registrado em R6_PREREG.txt. Modelo R5, pesos/margem, 40 seeds, 2 famílias de obstáculos inéditas, 12 propostas por cenário e gates congelados sem ajuste posterior. Ambos os braços obtêm as mesmas propostas e passam por geometria e certificação de rota nativa. R5 utiliza funções originais via um adaptador que apenas expõe símbolos internos, sem modificar o arquivo fonte congelado. Não treinamos em nenhum resultado R6.

| Métrica | Resultado |
|---|---|
| Cenários | 40 (20 jardim, 20 canal) |
| Propostas | 480 |
| Certificadas | 38 (7,92% do total) |
| Cenários válidos e concluídos | 24/40 em ambos; 16 abstenções |
| Coleta e saída confirmadas | 48/48 execuções selecionadas, 2 eventos cada |
| Tentativa de recolher item novamente | bloqueada em 48/48 execuções selecionadas |
| Mudanças | 3/40, 3 ganhos, 0 perdas |
| Utilidade proxy nativa | .414000 → .419284 (ganho .005284, IC95% [0,.011420]) |
| Diversidade de forma CAIN | .387612 → .435062 |
| Cobertura espacial | .555567 → .554058 (inclui zeros nas abstenções) |
| Jardim | 10/20 válidos; ganho .003068 |
| Canal | 14/20 válidos; ganho .007500 |
| Margem geométrica mínima | .006358 |

O gate de inventário global exige todos os 40 cenários; ficou falso por abstenções, não por duplicação nas seleções. Os 48 testes efetivamente executados de inventário passaram. Falhas: cobertura total, ganho útil e confiança, frequência de mudança, gate global de inventário. Nenhuma promoção, nem sugestões ao PLAYER. Resultados positivos condicionados não substituem a baixa cobertura incondicional.

## Hipótese futura (não executada)
Gerar propostas condicionadas à sala, em vez de projetar cenas CAIN independentes dentro de obstáculos preexistentes. Aprender com rejeições geométricas exclusivamente em treino novo, reservar famílias/seeds futuras completamente diferentes, usar mesmo orçamento de geração e motor nativo em ambos os braços, depois validar uma exportação jogável real e avaliação humana cega.

## Feedback estruturado para futuro avaliador (não respondido)
Para cada cena A/B cega: terminou sem assistência? encontrou os tokens? percebeu a diferença entre as rotas? houve confusão/interrupção? nota de clareza 1–5, interesse 1–5, preferência A/B/indiferente e descrição livre. Sorteio da ordem; nenhum dado humano simulado. Sem edição de produção.

## Reproduzir
Use os arquivos CAIN congelados no candidato R5, modelo original e os dois arquivos nativos PLAYER da árvore de código consultada; verifique SHA-256 abaixo. Execute node r6-native-player.js numa pasta isolada. O código é somente teste, sem API ou escrita para jogo. O relatório integral contém as rotas de NPC por célula.

- PLAYER npc_navigation.js: D6E4507E088B0E4BE680F28AD971AEFB37F6C89C041AB1D278ADEAB89E8CAC30
- PLAYER npc_objectives.js: B35CF702841A2CF55DAF8D43383D8039E306A1955C2225B9263361597BF0436D
- modelo R5: 2322C83D3BF3842D90779025BAA075CB695B0AC9616EDA8005509986F9BAE962
- casos integrais R6: A1618905A12E246E3BFF934BF0F4283593AE0796EE72323CFBF8A9C755ECCF80
- código R6: 2F29A76E8763A65B5FD0CFC0615EF419E69E4208C047411972552B9341D2768D
- resumo R6: 0FA9748A8817C1D243ED5AFD352373F09792F6783A317236066EA1F8BF47E71D
