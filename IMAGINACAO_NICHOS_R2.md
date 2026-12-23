# CAIN_Lab Studio — R2 nichos e fronte Pareto (experimento reprovado)
Base cumulativa R1 `e5f47258c37ccd70e03bd50bea302d9821c0c21e`. O Lab não é Autotelic: nenhum componente deste foi modificado. O diálogo de imaginação conserva A/B original e acrescenta botão explícito A/B/C · nichos Pareto, terceira prévia, métricas e arquivo de nichos. Fechado no início. Sem aplicação automática ao universo, memória viva ou instalador.
## Hipótese e método
R1 melhorou utilidade/novidade mas diversidade entre candidatas caiu. C distribui 12 ensaios sobre seis nichos distintos (radial, pilares, trama, organismo, hélice, estrela), primeira passagem seis pares de receitas e papéis de tipos/transformações espaciais, segunda seis revisões usando apenas resultados anteriores; repulsão quando descritores muito próximos ou novidade baixa, reparo com limite de seis passagens. Arquivo retém uma representante por nicho, reporta fronteira não dominada viabilidade/utilidade/novidade e mantém contraprovas. Core.geometryPair, Core.validate, Core.shapeDistance e Brain.commit simulation=true nativos. A e B são exatamente estratégias R1 executadas no mesmo caso. 12 propostas/arm, mais reparo adicional C; custo contabilizado objetos e ajustes, não tempo igual. 12 desenvolvimento, 36 holdout novos, três famílias iguais em especificação e sem retunar após resultado.
Gate fixado: C vence A em score +.03 e >=60% casos, não inferior B em mundos (máximo uma perda), score -.02 e utilidade -.03, novidade >=.12 e não inferior A/B -.03, diversidade >=85%A e >=B+.04, assinaturas >=85%A; famílias não perdem mais de um mundo frente a melhor. Igual/mais forte que R1, sem baixar para obter sucesso.
## Resultado holdout
| Medida | A procedural | B R1 | C nichos |
|---|---:|---:|---:|
| Tentativas / válidas |432/432|432/432|432/432|
| Viáveis |66|430|430|
| Passes combinados |50|418|419|
| Mundos aprovados |26/36|36/36|36/36|
| Score médio |0,622889|0,725514|0,737541|
| Utilidade média |0,767706|0,851203|0,827033|
| Novidade média |0,372399|0,492093|0,571342|
| Diversidade média |0,441940|0,293452|0,356088|
| Descritores únicos |422|431|432|
C 36/36 vitórias A, 32/36 contra B; seis nichos retidos por caso, 54 revisões repelidas. Diversidade melhora 21,3% ante B, mas 80,6% de A ainda abaixo de 85% (0,375649). Qualidade A/B, novidade e famílias passaram; **gate diversidade reprovado, não promover**. Comparar no mesmo holdout, não com médias R1 em outras sementes. C usa 7200 objetos e 6612 ajustes, B6300/5394; não atribuir benefício exclusivamente à fronteira/repulsão sem ablação. Não confundir diversidade geométrica de descritores com criatividade geral, autoria, descoberta de função real ou autonomia. 
## Testes
48 tarefas novas ×3 braços×12 = 1728 propostas. Determinismo, seeds disjuntas, orçamento, seis nichos, fronteira válida, sandbox e contador simulado. UI Edge real com fixture in-memory e perfil E: isolado: A/B 24, A/B/C 36, três prévias, oito métricas, arquivo nichos e crítica, export JSON, estado vivo intacto, MAIS funciona após fechar e zero JS errors. build_html embutido passou. Não houve instalador, WebView2 manual nem modelo externo. Provas textuais e hashes de capturas em ui-proof.json; screenshots reais em área QA E:. 
Reproduzir `node test_imagination_niches.js`; CAIN_PROOF em pasta de teste. `test_imagination_niches_ui.py` usa Playwright/Edge já disponíveis, EDGE_PATH, TEMP/TMP/CAIN_PROOF isolados. Arquivos cases-0…11 tabulares preservam todos ensaios, parâmetros, recusas, nichos e métricas. 
