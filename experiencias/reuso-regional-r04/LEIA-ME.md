# CAIN Lab — Reuso regional contextual (R04)
Candidato opt-in, desligado por padrão. Não altera CAIN Autotelic, o instalador nem a branch principal.

Na bancada **Geometria do universo**, habilite **Escolher regiões para construir** e **Reuso contextual de regiões (experimental)**. A política usa o próprio feedback da entidade, com contexto por dimensão, formato e tamanho de sala. Só aprende feedback se a região foi aplicada. A memória tem quantidade de regiões/contextos limitada; a média dá peso mínimo de 12% ao feedback novo, para se adaptar às preferências em vez de congelar a primeira escolha. A distribuição nativa de exploração continua a mesma. Sem evidência suficiente para a célula nativa e a candidata, conserva a decisão original. A função geométrica nativa veta uma célula que não caiba ou comprima mais a composição do que a escolha nativa válida. Não modifica objetos antigos.

O grafo registra arestas contexto→região atribuíveis à avaliação. O parâmetro de cada região e o opt-in persistem no salvamento existente. Relatos de visitas de outras entidades não alimentam esse modelo. O histórico global de preferências continua como base; avaliações antigas sem contexto não são reclassificadas como se tivessem contexto conhecido. Desmarque **Reuso contextual** para voltar à política original sem apagar o aprendizado.

## Evidência
- `node test_context_region.js`: 576 avaliações sintéticas via receitas e feedback próprios do motor; 192 verificações A/B reservadas, quatro receitas e sementes exclusivas da reserva. Resultados em `ab.json`. Total de pontos de preferência programada 0 → 93, com 67 mudanças de região. Nas mudanças, nenhum encaixe violou as paredes ou piorou a escala. Sem generalização estabelecida para preferências humanas, novas famílias de salas ou qualidade artística.
- Controle de preferência invertida dentro dos mesmos contextos: a diferença muda de +93 para −93 na métrica sintética de preferência invertida (mesmas decisões). O modelo pode demorar a acompanhar mudanças ainda não avaliadas. Não promover como padrão.
- `PYTHONDONTWRITEBYTECODE=1 python3 test_context_region_http.py`: API HTTP real, arquivo temporário, verificação do ponto de entrada do desktop, persistência, recarga e retorno à política original com backup.
- `node test_regions_memory.js`, `node test_room_graph.js` e `python3 test_save.py` passaram.
- Régua Python original: 15/17 passaram tanto no commit-base intacto como na candidata. Os dois casos preexistentes esperam a URL/asset antigo `v=068`, em vez do `v=0612` que o executável usa. Nenhum teste foi alterado para mascarar esse resultado.
- `test_context_region_ui.py` fornece o roteiro Chromium opcional. A execução visual ficou bloqueada: binário do sistema ausente e download Playwright recusado com HTTP 403. Não houve homologação visual nem validação no instalador Windows.

## Regressão JavaScript original
25/26 baterias passaram, incluindo o worker para 50.000 ciclos e 49 checkpoints. A falha de forças na linha 12 compara -0 com 0 em Node 24, reproduzida no commit-base intacto.
