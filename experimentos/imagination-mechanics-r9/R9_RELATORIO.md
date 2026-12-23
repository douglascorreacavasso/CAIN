# CAIN Lab — R9/R9B: repertório mecânico autoral (candidato congelado)
**Reprovado em ambas as reservas; NÃO promover, NÃO habilitar sugestões PLAYER.** R8 preservada no commit 4556fa45369c489ead5eefee946906c2433c8780; Autotelic intocado.
Execução Cloud Linux, Node 24.24.0. Nenhum acesso ao PC de Douglas, modelo externo, jogo ou save do usuário.

## Método e fronteiras
Doadores declarativos chave/portão e interruptor/ponte. 12 propostas por briefing original sintético, quatro por família de operador, mesmo conjunto A/B. Usa RNG/hash do núcleo CAIN. Busca em espaço de estados (posição, máscara de aquisição), simulação de movimento discreto, caminho mínimo, cobertura e meta de extensão da rota. Avaliador independente por relaxação exaustiva confirmou todas as 960 propostas R9. Rejeita briefing fora do schema, duplicidade de feedback, rating inválido e orçamento extrapolado. 576 eventos simulados (não avaliações humanas) alteram pesos lineares incrementais; rollback exato por replay do journal. Não representa treino neural ou entendimento semântico.
R9 pré-registro em PREREG.txt, hash antes da execução. Treino 48, reserva 32 disjunta e famílias novas. R9B modifica apenas seleção, preserva fonte e resultados anteriores; treino 48 novo, calibração 24 nova, reserva 32 nova. Seleção usa mesma pool, rank estático, pesos de feedback, bônus de diversidade e penalidade de repetição de operador. Segundo modelo de efeito causal é candidato; a calibração escolheu peso 0 para ele. Checkpoint congelado antes de avaliar a nova reserva. A = rank estático; B = rank com feedback; C = mesma política de B sem peso aprendido. Não há terceira retunagem.
 
| Métrica | R9 A | R9 B | R9B A | R9B B | R9B C |
|---|---:|---:|---:|---:|---:|
| Viáveis/32 | 18 | 19 | 20 | 20 | 18 |
| Utilidade proxy | .630068 | .605815 | .693240 | .586243 | .583989 |
| Diversidade | .797603 | .661165 | .765274 | .821812 | .830747 |
| Assinaturas distintas | 32 | 32 | 32 | 32 | 32 |
| Composição de duas regras | 4 | 0 | 2 | 11 | 11 |
| Interação causal de ambas | 0 | 0 | 0 | 5 | 2 |
R9 mudanças 30/32, 20 ganhos 8 perdas 4 empates; qualidade e diversidade reprovadas. R9B 13 ganhos 15 perdas 4 empates; qualidade, vitórias pareadas, feedback específico reprovam. Diferença vs C +.002254 abaixo do limiar .015. Não atribuir ganhos de diversidade/causalidade integralmente ao aprendizado. Em R9B, qualidade cai .106997 vs A apesar da maior diversidade. O critério causal é que relaxar separadamente cada portão reduz a rota mínima; isso demonstra necessidade de desvios de dois mecanismos, não inovação semântica nem preferência humana.
 
## Prova executável
Arquivo HTML self-contained R9B_PLAYABLE.html, seed 5909433: 26 passos, relaxar portão de chave reduz 26→16, relaxar ponte reduz 26→24. Abra no browser e use setas (C chave, S interruptor, G portão, P ponte, E saída). Reiniciar limpa estado. Teste Node VM efetivamente executou os scripts HTML, handlers de setas, 81 células, tentativa bloqueada, 26 passos, vitória e reset. **DOM simulado**, não navegador real: Chromium wrapper sem binário (exit127), Playwright cache também sem binário, cloud browser localhost ERR_CONNECTION_REFUSED. Não há screenshot real. Não instalar browser nem modificar rede. Prova de navegador automatizada permanece test_browser.py para execução futura. Não é exportador nativo PLAYER. R8 original continua a referência.
 
## Reproduzir
Na pasta experimentos/imagination-mechanics-r9: node test.cjs; node R9B_test.cjs; node render.cjs; node test_entrypoint.cjs. Arquivos JSON são próprios e sintéticos. Teste Chromium opcional python test_browser.py quando disponível. 
Regressões executadas, exit0: test_core.js (10.000 ciclos), test_brain.js (10.000, 4.907ms), test_combinations.js (60 experiências/10.800 passos), test_curiosity.js (500 ciclos/3.992 hipóteses), test_imagination.js (reprodução do gate antigo reprovado em diversidade, não apresentar como progresso), test_imagination_repertoire_guards.js (cinco guardas). Nenhuma mudança no módulo principal ou instalação.

