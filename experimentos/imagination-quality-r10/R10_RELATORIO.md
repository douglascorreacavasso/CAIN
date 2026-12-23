# CAIN Lab R10 — candidato NÃO promovido
Ambiente Cloud Linux, Node; sem acesso ao PC, modelos externos, GPU, navegador ou instalações. R8 default e Autotelic preservados. O módulo é experimental isolado, não integrado ao app. Não é treinamento neural, não demonstra criatividade humana.
 
## Reaproveitamento sem reexecução
Índice versionado experience-index.json preserva os resultados R9 e R9B por SHA-256 e estado rejeitado. Nenhum dos dois conjuntos antigos foi reexecutado nem usado para calibrar. A experiência R9B de perda de utilidade motivou aceitar apenas propostas viáveis com utilidade de execução >= proposta estática A na mesma pool. Se não há proposta admissível, A é exibida apenas como prévia não aprovada. Entre admitidas, preferência por composição causal de duas regras, depois ranking. A interação significa que relaxar separadamente ambas portas diminui o percurso mínimo. O teste mede causalidade de desvio, não qualidade semântica. N é rank por novidade sem restrição; C aplica gate sem feedback; B gate com feedback.
 
## Prova
Pré-registro e fonte congelados antes do treino. 48 treinos, 24 desenvolvimento, 32 reserva (famílias inéditas perpendicular e ring), 12 propostas por caso. Todas 1248 propostas verificadas quanto a caminhos e ablações por BFS independente. Treinamento linear incremental de robustez à perda de quatro células aleatórias livres (um obstáculo por simulação); treino escolhido em dev, peso 2 congelado antes da única execução hold. Seleção da reserva nunca observa robustez real; usa estimativa estrutural treinada. Hold independente de treino/dev em seeds e estruturas. Robustez medida na reserva por BFS independente. Comparação de B e C separa efeito do gate do efeito de feedback. 
|Métrica|A estática|N novidade|C sem feedback|B aprendida|
|---|---:|---:|---:|---:|
|Qualidade proxy|.811920|.731012|.915400|.910437|
|Viáveis de 32|27|24|31|31|
|Compostos|9|17|19|22|
|Causalidade dupla|3|3|17|17|
|Robustez|.78125|.72656|.87500|.84375|
|Diversidade|.78707|.82007|.82043|.80622|
|Abstenções|0|0|1|1|
B > A em qualidade e causalidade; N repete falha de novidade sem qualidade. B não supera C, robustez -0.03125; comparação pareada 1 vitória e 5 derrotas com 11 alterações. 6/8 gates; REPROVADO por falta de contribuição independente do feedback. Não promover C sem nova validação; incorporar apenas lição e candidato de guardas. A utilidade não é independente do filtro; a robustez mede um benefício distinto, não preferência humana. A reserva foi executada uma única vez. Nenhuma retunagem. 
## Reproduzir com autorização específica
Código em r10.cjs, prereg-sha256.txt e frozen-sha256.txt. policy-summary.json contém pesos, parâmetros e métricas agregadas de calibração; checkpoint local completo conserva 576 eventos sintéticos. hold-report.json contém métricas agregadas. hold-cases.json completo local; o índice guarda o hash. A estrutura gerada e evidências sintéticas não contêm dados privados. O código bloqueia repetição acidental em diretório com relatório de reserva; não apagar relatório para retunar. R8 continua rollback prático por não ter sido alterada. A política não é operacional e nenhum arquivo principal mudou. Sem screenshot e sem prova de integração PLAYER.
