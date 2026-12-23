# R7 — Condicionamento geométrico e feedback do motor NPC PLAYER

**Gate técnico aprovado; promoção negada.** Experimento autoral em grade, Jardim das Relíquias, não jogo exportado ou humano avaliando diversão. R6 permanece contraprova congelada.

Treino/calibração foram executados no próprio PLAYER npc_navigation e npc_objectives, com 96/96 e 48/48 cenários cobertos, 689 pares comparativos, 48 exemplos de calibração, margem .05684149. Reserva 60 cenários (observatory/quays) e seeds R7 inéditos; nenhum cenário R6 ou antigo usado como treino. Ver R7_PREREG.txt e modelo congelado.

| Medida | Sem condição | Condicionado | Condicionado + aprendido |
|---|---:|---:|---:|
| Validade + conclusão | 53/60 | 60/60 | 60/60 |
| Utilidade proxy | .565489 | .630833 | .677500 |
| Cobertura | .830819 | .937027 | .922130 |
| Diversidade forma | .471804 | .400802 | .429821 |
| Inventário sem duplicação | 53/53 | 60/60 | 60/60 |

124/720 → 656/720 propostas certificadas. Ganho de cobertura +7. Aprendizado vs condicionado: +.046667, IC95 [.031667,.062500], 25 ganhos/0 perdas/35 empates; vs não condicionado +.112011, IC95 [.062813,.169876], 32 ganhos/5 perdas/23 empates. 173/173 execuções selecionadas registraram dois eventos de coleta e bloquearam duplicação. Margem mínima geométrica .00172533, estreita e só válida no modelo; sem colisão discreta na grade. As duas famílias de reserva não tiveram regressão de validade; ganham respectivamente +.026667 e +.066667 sobre o condicionado sem feedback.

Todos os dez gates pré-registrados passaram. **Limitações:** diversidade aprendida maior que condicionada, mas menor que não condicionada (redução de 8,9%); cinco contraprovas de utilidade versus sem condição. 12 propostas e 8 passagens de condicionamento/sham por gerador, sem reamostragem. O custo total de execução não é exatamente igual pois mais propostas condicionadas passam o certificado e chegam ao runtime NPC; ambos os seletores condicionados reutilizam o mesmo conjunto e as mesmas avaliações. O código não mede tempo humano, estética, 3D/navmesh nem desempenho em jogo exportado. A utilidade ainda é proxy explícito de trajeto/acessibilidade/variedade, e não diversão ou criatividade geral.

A prova visual Edge offline tem um cenário recuperado da abstenção, um ganho e uma perda vs base original. O JSON integral compactado contém movimentos, layout e eventos. Nenhum save, jogo do usuário, Autotelic normal ou Nerael foi alterado.

## Reproduzir
R7 usa módulos CAIN do candidato R5, funções de prova R6 (r6-native-player.js copiado ao lado do teste), as duas dependências PLAYER identificadas por SHA-256 no relatório R6 e modelo R5 original. Coloque os arquivos em pasta isolada; execute node r7-native-feedback.js. Para prova, node render-r7-native.js e python test-r7-proof.py (Edge e Playwright local). Não altere pesos ou reserva.

Código SHA256 098551E268E5AEEA4E3F118CEE668FA073FCDF5BB27D30887C5CF24438BAF5F7
Protocolo SHA256 DEF94F59863862C78FA7BEF9AF2BF81C4D414F435947CF8C2E8F4BA26FF72D9D
Modelo SHA256 0F710B96B78BE6D6EC420E2CE83130C9E37F9E98BD27C30C65A66953E8647B46
Registros íntegros descompactados SHA256 9618DC1AA4DD243BFEE3F0B43DE170748C82477056AC857829FF37931881A0E3
Resumo SHA256 E304618D0F7DFD265F00FE08AE997F64B4A415CBF1F494E3F9F28CD4E2BA5E1C

## Próxima exigência antes de sugestões PLAYER
Exportação real de um jogo 2D pequeno autoral, cenário inédito, abrir interface PLAYER e testar interação, colisão, objetivo, persistência, movimento e comparar A/B. Formulário de feedback humano opcional e cego, sem inventar respostas. Até lá não habilitar sugestões na produção.
