# CAIN_Lab — R3 repertório espacial, treino contextual e contraprova

**Resultado:** candidato de pesquisa. **Não promovido ao PLAYER.** Não altera o CAIN Autotelic, a sessão viva, os modelos, a base de dados, a instalação ou o NERAEL.

## Hipótese

R2 falhou no critério de diversidade geométrica. R3 usa os motores nativos `C.geometryPair`, `C.shapeDescriptor`, `M.inspect` e `Brain.commit(..., simulation=true)` para criar 12 propostas por mundo: seis gramáticas geométricas (arco aberto, aglomerado, espinha, dois polos, colunas, casca), cada uma com variante exploratória e conservadora. Todas são reinterpretações de objetos declarativos próprios, não cópias de jogos. A variante conservadora usa o doador estrutural; o ajuste de colisão é limitado a 12 passos. Disposição, tipos, paleta e ritmo são gerados sem rede. A seleção D prioriza propostas viáveis que atinjam utilidade .83 quando disponíveis; mantém o critério anterior de aprovação. Se nenhuma atender ao critério original, abstém-se.

- A/B/C: código exato R2, 12 propostas por braço.
- D0: repertório R3 fixo, 12 propostas.
- D: repertório R3 com escolha de variantes por estatísticas contextuais de família e motivo; 12 propostas. Treino automático de métricas, **não rede neural nova, avaliação humana inventada ou identidade cognitiva treinada**.
- Feedback sintético separado: 36 mundos, 432 propostas (4 variantes amostradas de forma balanceada). Soma/recompensa por família/motivo/variante; persistência do modelo congelado em JSON, não no cérebro ativo. Opinião interativa da bancada só entra no recibo explícito, não em pesos.
- Separação: 36 sementes treinamento, 12 desenvolvimento, 60 reserva; nenhuma pertence a R1/R2 ou é reutilizada entre splits. Dois ajustes de engenharia exclusivamente no desenvolvimento, preservados no resumo, antes de congelar. Holdout consultado uma vez após manifesto SHA256 do motor, teste e política. Não ajustar após a consulta.
- Teste independente adicional: ocupação da projeção x/z por discos com raio do avatar de .10 em grade 25×25, rota entre lados opostos; sem participação na recompensa. É proxy conservador **não** pathfinding 3D, jogabilidade, diversão, física certificada ou criatividade semântica. Tamanhos menores favorecem trânsito na projeção; não equivale a desafio divertido.
- Métricas históricas: melhor retorno, inclusive fallback de A/B/C; abstenção D conta zero. Aprovação por mundo exige proposta válida e viável, utilidade e novidade do protocolo R1. Não rebaixamos gates R2.

## Reserva congelada (60 mundos × 12 propostas por braço)

| Braço | Viáveis | Aprovadas | Mundos aprovados | Escore | Utilidade | Novidade | Diversidade |
|---|---:|---:|---:|---:|---:|---:|---:|
| A procedural | 115/720 | 85 | 43/60 | .61937 | .76469 | .36886 | .44128 |
| B combinatório | 718/720 | 702 | 60/60 | .72568 | .85018 | .49445 | .29490 |
| C nichos R2 | 705/720 | 693 | 60/60 | .73645 | .83054 | .56172 | .35512 |
| D0 repertório fixo | 720/720 | 682 | 60/60 | .72964 | .84397 | .51730 | .44141 |
| D repertório treinado | 720/720 | 688 | 60/60 | .72984 | .84451 | .51689 | .44154 |

Todos os cinco gates históricos R2 passaram. D aumenta diversidade geometricamente medida em 24,33% em relação a C, preservando margem de não inferioridade de escore. No entanto, C ainda tem escore médio superior (-.00661 para D) e a novidade D fica abaixo de C. D0 já tem quase a mesma diversidade: o avanço é do **repertório espacial**, não demonstração de aprendizagem.

D − D0: escore médio +.000202, mínimo pré-fixado +.002; 26 vitórias, 9 empates, 25 derrotas. Bootstrap pareado 3000 reamostragens, IC 95% aprox. [-.001567, .001900]. Ajustes geométricos D 5453 vs D0 2513, portanto custo também maior. **Gate R3 de ganho aprendido FALHOU**, promoção = false. Rota projetada alcançável 60/60 em D/B/C/D0; cobertura média D .93851 vs C .90531. Não é prova de diversão.

## Entrada do usuário e testes

Abra CAIN_Lab candidato pelo servidor/desktop original, Laboratório de imaginação → Treinar repertório R3 e comparar. O botão executa treino 432 + 60 propostas e mostra A/B/C/D0/D, 12 hipóteses D (auto-enquadradas), rejeições, abstenção e recibo explícito. O retorno a MAIS funciona e a memória ativa é preservada. A UI R3 foi testada no Edge isolado com API fixture em memória e rede abortada. Native bridge monta o HTML incluindo o asset; servidor HTTP local retorna R3. O instalador em produção não foi substituído; seu manifesto foi atualizado apenas no candidato.

Reprodução (Node 24 e Python, na cópia candidata):
```
node test_imagination_repertoire.js --dev
node test_imagination_repertoire.js --hold
node test_imagination_repertoire_guards.js
python test_native.py
python test_integration.py
python test_desktop.py
```
Scripts de regressão JS executados: core, brain, curiosity, function, genomes, transfer, combinations, imagination, imagination_niches, repertoire_guards e transport. Python: native, integration, desktop, cognitive_store e save. Duas fixtures antigas exigiam versão v068 embora R2 servisse v0612; falharam também na base exata, corrigimos apenas expectativa de teste, com nova checagem assets R3. Sem mudanças na versão real. Todas essas 16 suítes passaram; não houve validação de instalador novo ou Ollama.

`experimentos/imagination-repertoire-r3/`: manifesto, modelo congelado, resumo, casos por semente, captura de interface e recibo. Relatório completo por tentativa preservado localmente e reprodutível pelo script. Revisões v1/v2 no desenvolvimento não consultaram holdout. Não publicar como versão de produção. Próximo teste: aprendizagem contextual por características reais dos doadores com avaliação independente de desafio navegável ORIGINAL e feedback de playtest, sem reutilizar estas sementes de reserva; só depois integrar sugestões ao PLAYER.
