# CAIN_Lab Studio — piloto de Imaginação / Experimentação / Crítica (R1)
Base real V0.6.12, commit `98346ff39b085ac3a330559a832c376478271951`; checkout Windows HEAD e hashes conferidos, sem alterações. Este repositório **não** é CAIN Autotelic; nenhum código Autotelic transplantado. Mantém núcleo/Brain, modos de curiosidade, causalidade e transferência, versão principal, estado vivo e instalador anteriores. 
## Interface primeiro
Novo botão no Lab abre diálogo fechado por padrão, com três abas: **Imaginação** (visual 6×6 nativa, PCM procedural 12 janelas RMS, doador estrutura por receita nativa), **Experimentação** (A/B com 12 propostas cada, prévias 2D das coordenadas reais, métricas) e **Crítica de originalidade** (viabilidade, distância geométrica de referência, diversidade e contraprovas, exportar recibo JSON). Não há leitura de arquivos pessoais, chamadas de rede/Ollama, persistência automática ou aplicação à entidade ativa. Usa Core.validate, Core.geometryPair, Core.shapeDescriptor, Core.shapeDistance, Core.geometryClearance e Brain.commit em estado novo com simulation=true; nunca altera ciclos/pesos da entidade viva. Transportes HTTP local e HTML embutido incluem scripts novos, manifesto os inclui sem build/instalação.
## Experiência A/B
12 desenvolvimento, 30 holdout disjuntos, três famílias (compacta, profundidade alternada, equilíbrio), dados autorais. A: execução nativa procedural com visual; B: dois genomas/receitas nativos unidos e transformados, contribuição do terceiro doador estrutura e áudio (RMS→movimento/escala), reparo geométrico limitado a seis passagens, seleção entre propostas. Mesmas 12 propostas/arm. B também usa mais processamento construtivo, contabilizamos objetos e ajustes (não afirmar custo igual). Crítica calcula: correspondência de paleta/ritmo, distância de layout e utilidade composta; aproximação esférica de maior sobreposição, dimensões, centro, tipos, alternância; novidade mínima aos três descritores nativos dos doadores e diversidade pareada entre candidatas. Score=0,65 utilidade+0,35 novidade, penalizado por restrições. Gate fixado antes holdout: score B>=A+.03, >=60% vitórias, mundos aprovados não inferiores, novidade>=.12 e não >.03 abaixo A, diversidade e assinaturas>=85% A, famílias não perder mais de um mundo. Não confundir descritor geométrico com originalidade semântica, autoria, consciência ou inteligência geral.
## Resultados reais (holdout)
| Medida | A procedural | B combinatória |
|---|---:|---:|
| Propostas / válidas |360 / 360|360 / 360|
| Viáveis |65|360|
| Critério combinado |53|354|
| Mundos aprovados |23/30|30/30|
| Score médio melhor |0,621579|0,724555|
| Utilidade média |0,768059|0,853143|
| Novidade média |0,366028|0,485747|
| Diversidade média |0,445421|0,288799|
| Descritores distintos |347|360|
30/30 vitórias pareadas. Qualidade, novidade, famílias passaram; **diversidade reprovada**, resultado global negativo. Não promover. B melhora novidade perante doadores, mas as soluções entre si tornam-se menos diversas. 4033 ajustes de reparo vs A zero; 5250 objetos testados vs 5787 A. Não alegar custo equivalente, melhoria geral ou superioridade causal do feedback. Próxima hipótese: manter nichos estruturais e repulsão a propostas redundantes com mesmo orçamento/novo holdout, sem relaxar gate. 
## Homologação nesta rodada
Windows Node 24.17.0: cinco baterias base (core, brain, curiosity, transfer, function) 5/5, ensaio novo 1008 propostas (42 tarefas × 2×12) e checks de geometria, determinismo, entradas inválidas, seeds disjuntas, sandbox native/contadores. Edge headless real, perfil E: isolado, nenhum HTTP externo, fixture API in-memory: painel fechado padrão, abertura/3 abas, canvas de doadores, 24 propostas, 8 métricas, recusas, export JSON, ciclos/objetos vivos sem alteração, MAIS normal após fechar, zero exceções. Capturas reais e SHA em ui-proof.json; build_html embutido passou sem scripts externos. Não é homologação do instalador/janela WebView2 nativa ou Ollama. 
Reproduzir `node test_imagination.js` com CAIN_PROOF em pasta de teste; `test_imagination_ui.py` requer Playwright já disponível e EDGE_PATH, CAIN_PROOF, TEMP/TMP isolados, não instalar. Arquivos cases-0…6 preservam métricas/recusas por proposta em colunas. 
