# V0.6.2 — exploração espacial e capacidade variável

Exploração opcional: esferas físicas recebem impulso de navegação para regiões menos visitadas, em grade 3×3×3 (ou 3×3 em 2D). Apenas chegadas medidas alimentam a memória individual e o grafo. A política é programada, não intenção emergente. Funciona enquanto a criação está ativa e o tempo físico avança; forças externas podem impedir a chegada. A capacidade de criações aumenta com o volume até 720 por entidade; reduzir a sala pode remover objetos antigos na próxima criação. Sessões antigas preservadas. A física completa em alta ocupação e os gestos Windows ainda não foram validados.

# V0.6.1 — sala editável, gravidade alternativa e grafo expansível

Sala: arraste os oito nós ciano para alterar as meias dimensões (3–12 unidades por eixo); Shift ou modo inclinar altera cisalhamento X/Y e X/Z. É um paralelepípedo convexo, não uma malha de vértices independentes; a origem fica fixa. As paredes físicas acompanham as seis faces. O tamanho/forma é salvo; a camada de corpos físicos continua temporária. Receitas criativas mantêm seu espaço original, não são automaticamente expandidas. Gravidades vertical, lateral, profundidade, radial, vórtice, alternada e zero; controles separados para criações e esferas. Esferas livres deixam de seguir a órbita visual programada e passam a integrar forças. Gravidade/forças devem estar ativas nos grupos correspondentes. Ensaios físicos autônomos ficam suspensos fora da sala cúbica e da gravidade vertical para evitar comparar contextos incompatíveis. Grafo: 3.000 nós e 14.000 relações por entidade (antes 220/650), treino agrega associações por modo/receita, novos feedbacks têm nós de evento individuais, filtros, busca e páginas de 50/150/300 nós. Descartes novos são contabilizados; limites ainda existem para controlar RAM e tamanho da sessão. Não reconstrói nós perdidos antes da atualização. A memória v2 é compatível. Não foram validados gestos no Windows.

# V0.6.0 — evolução experimental de mecanismos motorizados

Modo opcional Evoluir mecanismos motorizados: 81 combinações de topologia, padrão de fase, frequência e amplitude. Atua em cópias isoladas, alternando conexões passivas e motores lineares. Fases sincronizadas, alternadas e em onda. Compara o candidato com a mesma estrutura passiva e sincronizada, sob condições idênticas durante dois segundos. Métrica programada combina deslocamento líquido do centro, retenção da forma e penalidade de erro das conexões; não mede locomoção independente das forças externas. Guarda até 24 planos por contexto, muta/reavalia e considera validado após três ensaios, 60% de vitórias e ganho médio >0,01. Os últimos 128 identificadores de lote não contam duas vezes. Não aplica no universo, mesmo com outras opções de aplicação ligadas; tem prioridade sobre ensaios estruturais passivos. Conhecimento herdado por cópia, auditoria completa. Não simula torque, atrito locomotor real, energia ou invenção irrestrita; controles e memória anteriores preservados. Interface Windows ainda não validada.

# V0.5.9 — motores lineares experimentais

Novo tipo de conexão Motor linear: o alvo de distância oscila em torno do comprimento original, com frequência 0,1–2 Hz e amplitude 0–45%. Ativar motores é opcional e desligado por padrão. Pausar congela o alvo e a fase; o congelamento físico interrompe também a integração. O motor injeta energia de modo simplificado; não representa torque, rotação ou consumo de energia real. Linhas rosa distinguem atuadores do observador. Os controles, número de motores e erro em relação ao alvo são visíveis na percepção e no relatório; intervenções ficam registradas. O motor mantém a geometria original e não altera a memória criativa. Conexões e estados físicos são temporários, como antes. Os ensaios autônomos continuam isolados e não usam motores; aplicação automática permanece bloqueada na presença de conexões. A interface Windows ainda requer validação.

# V0.5.8 — experimentação estrutural pelo CAIN

Modo opcional de ensaios de conexões próprias. O aprendiz escolhe entre não conectar, corrente na ordem dos objetos, árvore de menor distância, rede reforçada e árvore flexível. Compara duas perturbações idênticas em cópias isoladas com e sem conexões (60 passos por simulação). Métrica programada: preservação das distâncias relativas menos pequeno custo por conexão. Aprendizado separado por contexto físico e dimensão; validação após três lotes, 60% de vitórias e ganho médio >0,015. A aplicação opcional exige validação, vitória no lote atual, condições físicas equivalentes, sala sem conexões e ausência de revisão. Só conecta cópias físicas da nova criação procedural; linhas roxas e auditoria identificam autoria CAIN, distinta do observador. A geometria original não muda; as conexões vivas são temporárias, embora o plano e a decisão fiquem na memória. Os ensaios não incluem outros objetos da sala e não garantem estabilidade real. A escolha é entre topologias predefinidas, não projeto irrestrito de mecanismos. Ambos os controles começam desligados.

# V0.5.7 — conexões físicas experimentais

O observador pode conectar dois objetos com cliques ou criar uma rede de conexões de menor distância na criação recente ainda identificável por referência na sala. Dois modos: barra com distância firme aproximada e conexão flexível. O solucionador de restrições usa massa inversa, amortecimento relativo, quatro iterações por subpasso e limites da sala; no máximo 240 conexões. Ao agarrar um corpo, a restrição propaga a movimentação aos vizinhos. Conexões órfãs são removidas quando os objetos saem da sala. As linhas ciano/douradas distinguem os tipos e a percepção registra número e erro médio. Remover conexões mantém posições físicas; Restaurar posições remove a camada inteira. A rede é temporária, não é salva como geometria criativa; após recarregar uma sessão, a criação recente pode não ter referência viva e deve ser criada novamente ou conectada manualmente. Ações são registradas como intervenções do observador. Ensaios autônomos não simulam conexões; aplicação automática bloqueada na presença delas. Restrições aproximadas entre centros, sem articulação angular, malha rígida ou rompimento. Interface Windows ainda não validada.

# V0.5.6 — materiais virtuais e física diferenciada

Controle experimental Materiais virtuais: uniforme mantém a massa e restituição originais; variado atribui propriedades simplificadas por forma, incluindo massa dependente do raio, restituição de colisão, amortecimento e resposta ao vento. Entidades permanecem neutras. A gravidade continua sendo aceleração independente da massa. Colisões usam massas inversas, com corpo agarrado imóvel no cálculo de contato. Os ensaios simples, compostos e sequenciais usam o mesmo modo de materiais das observações e guardam aprendizado em contextos distintos (sufixo |m); não misturam pontuações antigas. Aplicação visual exige que as condições físicas relevantes ainda coincidam com as do ensaio. Os materiais são escolhas do observador e não alteram a geometria criativa original. A restauração desativa o modo variado. Não são materiais reais, nem simulação de deformação, quebra, atrito ou colisão de malhas. A interação na janela Windows precisa de validação.

# V0.5.5 — avaliação geométrica mais rigorosa

A evolução de receitas usa histogramas normalizados de tipos e distâncias entre centros, invariantes à translação e à rotação em 3D, sem bônus explícito pela quantidade de objetos, e penalidade de sobreposição máxima por objeto. Densidade e amostragem ainda influenciam os resultados. Três sementes distintas são avaliadas com a mesma fonte e histórico; adoção exige vitória na semente atual, duas vitórias no mínimo e ganho médio >0,01. Promoção exige seis ensaios, 60% de vitórias e ganho médio >0,01. As últimas 64 sementes por genoma e 128 lotes por entidade são protegidas de repetição, inclusive quando um genoma sai da lista (proteção limitada às janelas). Candidatos promissores são reavaliados. A memória anterior fica nos contextos 2D/3D, separada dos contextos :v2 para não misturar pontuações. Histórico novo auditado guarda descritores; prévias antigas são usadas quando disponíveis (dimensão histórica pode ser desconhecida). Sem histórico, novidade zero. O modo continua opcional, não reorganiza criações antigas, não altera o indicador histórico de novidade da tela e mantém a sessão v2.

# V0.5.4 — evolução de receitas geométricas

Modo opcional Experimentar novas composições de receitas. Combina duas das oito receitas geométricas básicas, com escala, eixo, separação e espelhamento mutáveis. Compara candidato, proposta original e dois componentes com a mesma memória anterior. Métrica programada: 65% novidade estrutural aproximada e 35% separação geométrica média. O candidato só substitui a proposta se superar todas as referências em mais de 0,01. Até 32 genomas por dimensão; validação após três ensaios, 60% de vitórias e ganho médio >0,01. Resultados auditados e herdados por cópia. O aprendizado espacial posterior pode transformar a composição, sem reavaliar a métrica do ensaio. Desligado por padrão; não altera criações antigas. Busca combinatória, não criação irrestrita nem avaliação semântica. Não substitui Ollama.

# V0.5.3 — evolução de sequências físicas e objetivos distintos

O modo opcional Evoluir sequências de ferramentas testa dois impulsos ordenados, intervalos de 10/20/30 passos e intensidades de 0,5/1/1,5. A busca varia um parâmetro de um plano anterior ou explora novos planos; reutiliza candidatos com histórico favorável. Cada ensaio compara cinco cenários idênticos: nenhuma intervenção, primeiro impulso, segundo no instante programado, ambos simultâneos e execução sequencial. O observador escolhe entre preservar forma, forma+repouso e forma+deslocamento. Resultados são separados por objetivo/contexto; até 24 planos retidos por contexto. Validação exige 3 ensaios, 60% de vitórias e ganho médio >0,005. Este modo tem prioridade sobre combinações simultâneas, mas é exclusivamente simulado: não executa na sala, mesmo se aplicação automática estiver marcada. Nenhum código livre é gerado; são parâmetros finitos e pontuações programadas, não intenções ou avaliações humanas. Descendentes herdam a memória. A interface Windows ainda requer validação.

# V0.5.2 — descoberta experimental de ferramentas compostas

Modo opcional Descobrir ferramentas compostas: explora dez pares de operações primitivas, combina os vetores de impulso e compara cada candidato com a ausência de intervenção e os dois componentes individuais, nas mesmas condições. Uma descoberta é validada após pelo menos dois ensaios, 60% de vitórias e ganho médio superior a 0,005 na métrica de preservação relativa. Preferências e resultados são armazenados separadamente, por contexto, herdados por cópia e registrados no relatório. O modo de aplicação exige autorização, descoberta validada e ganho no ensaio atual; somente a cópia visual da criação nova é afetada. A busca é limitada a pares de primitivas fixas, não geração livre de código nem invenção irrestrita. As ferramentas anteriores continuam disponíveis quando o modo composto está desligado.

# V0.5.1 — ensaios físicos autônomos e aprendizado por resultados

O modo experimental opcional permite ao motor procedural escolher entre seis ferramentas (observar, três impulsos, dispersar e aproximar), simular uma cópia da nova criação por 45 passos e comparar a preservação das distâncias relativas com a referência sem impulso. O resultado mecânico atualiza uma memória de ferramentas separada das avaliações humanas, por condições de forças e contatos. A aplicação na sala é uma segunda opção, desligada por padrão: só atua na cópia física da criação nova se o ensaio melhorar a métrica. Os dados e decisões ficam no relatório; nenhum objeto criativo antigo é deslocado. O contexto é simplificado por sinais das forças, o ensaio não inclui outras criações da sala e não demonstra criatividade semântica nem aquisição espontânea de novas ferramentas. Descendentes herdam as médias por cópia independente. O treino acelerado anterior não inventa ensaios físicos.

# V0.5.0 — gravidade variável e campos de força

Experimente gravidade vertical de -20 a +20 (negativa direciona os corpos ao teto) e campo central de -8 a +8 (repulsão ou atração). O campo é uma força radial simplificada, não simulação eletromagnética; afeta criações e, opcionalmente, esferas. Corrigido o limiar de velocidade que anulava forças fracas. Intensidades e intervenções são registradas nas observações e no relatório. O padrão mantém as forças novas desligadas ou na intensidade de gravidade anterior. A física continua reversível, sem alterar as coordenadas criativas originais ou atribuir as intervenções ao CAIN. Não há aprendizagem autônoma das forças nesta versão.

# V0.4.9 — forças, contatos e controle temporal

Experimentos opcionais com colisões aproximadas por volumes esféricos, vento lateral e escala do tempo físico (congelado, 0,25×, 1×, 2×). Avançar 1 passo executa 1/60 s em pausa física. Corpos são cópias visuais; a esfera sem gravidade ou manipulação não participa das colisões, e as criações originais não são alteradas. A grade espacial reduz comparações e subpassos limitam a integração. Contatos não equivalem a colisão de malhas, empilhamento estável ou conservação física exata. A percepção e o relatório passam a mostrar forças e contatos no último passo. As intervenções são registradas, mas os estados físicos temporários não persistem ao fechar. A visualização de galeria não avança a simulação.

# V0.4.8 — percepção e aprendizado espacial experimental

A interface mede a quantidade de objetos, ocupação central, objetos no piso, deslocamentos físicos, gravidade e dimensão. Cada criação nova registra a observação disponível antes da decisão. O modo opcional Aprender a posicionar oferece ações espaciais discretas (incluindo conservar a receita original), escolhidas por exploração e médias de avaliações humanas anteriores em contextos distintos. Só transforma a nova criação procedural com translação comum limitada; não movimenta criações existentes. A primeira avaliação espacial de cada criação atualiza a memória individual e o grafo; treino acelerado não fabrica avaliações. O recurso fica desativado por padrão, e os dados persistem no formato de sessão v2. Ollama recebe o resumo observado, mas não participa do aprendiz espacial procedural. A percepção não equivale a visão semântica, consciência ou física de colisão completa.

# V0.4.7 — auditoria e laboratório físico reversível

O relatório registra a proposta da política, sorteios, estratégia, estímulo, ação do motor, preservação escolhida pelo observador, ação final, remoções por capacidade/substituição, distribuição espacial antes/depois e semente. Dados antigos são marcados como não auditados. As posições procedurais vêm de receitas programadas, não de planejamento espacial aprendido. A gravidade em criações e esferas é independente; marque Agarrar para arrastar e arremessar com o mouse. Restaurar posições descarta somente a camada física visual. A simulação tem gravidade, limites e amortecimento, sem colisões entre corpos. Não altera a memória criativa nem ensina o CAIN; intervenções são registradas à parte no relatório. A camada física reinicia ao reabrir, e a galeria mostra a geometria original.

# V0.4.6 — inicialização e memória desktop mais estáveis

O carregamento aguarda a ponte WebView2 antes de iniciar o prazo da leitura da sessão. O botão Reconectar permite recuperar uma falha de comunicação, sem substituir automaticamente a memória do disco. Gravações nativas não são abandonadas por um prazo artificial de dez segundos, evitando iniciar outra gravação enquanto a anterior ainda está pendente. Após 15 segundos, a interface sinaliza que a gravação continua. A exportação permanece disponível. A execução padrão continua sem servidor HTTP. O modo HTTP opcional mantém os prazos de requisição anteriores. Nenhuma alteração no formato da memória.

# V0.4.5 — abertura nativa sem servidor HTTP

A execução padrão (`INICIAR_WINDOWS.bat`) usa HTML/CSS/JS incorporados em uma janela WebView2 e uma ponte Python para memória e Ollama. Nenhuma porta HTTP é necessária para iniciar o laboratório. O modo HTTP anterior permanece em `python desktop.py --http` e o navegador em seu BAT separado. A memória continua no mesmo diretório. `DIAGNOSTICO_WINDOWS.bat` testa a interface e gravação temporária sem tocar na sessão real; falhas do lançador registram `startup.log` em `%LOCALAPPDATA%/CAIN_Lab`. Treino continua no worker local e arquivos permanecem no computador. A janela WebView2 ainda requer validação no Windows.

# V0.4.4 — correção HTTP 404 na inicialização

O lançador não usa mais a porta 8765 fixa. O sistema operacional escolhe uma porta livre no endereço local 127.0.0.1; a janela usa exatamente esse endereço e verifica a identidade exclusiva do servidor iniciado. O servidor aceita apenas a origem local da própria porta. Uma trava de sessão impede gravações concorrentes entre instâncias atualizadas. A memória continua no mesmo local. Feche versões antigas antes de atualizar e execute `INICIAR_WINDOWS.bat`.

# V0.4.3 — correção de inicialização

Execute `INICIAR_WINDOWS.bat` na pasta extraída. Na primeira execução ele instala as dependências automaticamente e abre o laboratório em janela própria, diretamente em `/lab.html?v=043`. O lançador verifica a identidade do servidor e a presença da interface antes de abrir a janela. A página pública `index.html` continua sendo apenas uma vitrine, mas não oferece download quando aberta localmente. Não há alteração no formato ou local da memória.

# V0.4.2 — memória cognitiva e novidade estrutural

O grafo prioriza estratégias, estímulos, receitas e avaliações sobre criações temporárias. Treinos preservam o nó da última criação observada para manter o vínculo da avaliação humana. A métrica de novidade compara a geometria com as 12 criações recentes, sem considerar apenas a cor; ainda não mede criatividade semântica. O treino permanece local em CPU. Não altera o formato de sessão v2.

# CAIN Lab v0.4.1 — aplicativo local

**Windows:** execute `INSTALAR_WINDOWS.bat` uma vez (Python 3.10+ e WebView2; internet somente para baixar dependências). Depois execute `INICIAR_WINDOWS.bat`: abre uma janela própria, sem navegador externo. O modo antigo é opcional em `INICIAR_NAVEGADOR_WINDOWS.bat`.

Linux/macOS: crie `.venv`, instale `requirements-desktop.txt` e use `./iniciar.sh`; o backend gráfico nativo pode exigir dependências do sistema. Execução desktop nestes sistemas ainda não validada.

Memória: `%LOCALAPPDATA%/CAIN_Lab/data` no Windows; `~/Library/Application Support/CAIN_Lab/data` no macOS; `$XDG_DATA_HOME/CAIN_Lab/data` (padrão `~/.local/share`) no Linux. Pode definir `CAIN_DATA_DIR`. Na primeira execução, `data/session.json` e `data/previous.json` antigos são copiados se o destino estiver vazio. Coloque a pasta antiga `data` junto do programa antes da primeira abertura; nunca substitua uma memória existente sem backup. Fechar a janela pausa a exploração e tenta confirmar o salvamento; se não conseguir, pede confirmação. Apenas código no GitHub; sessões não devem ser publicadas. `index.html` é vitrine e `lab.html` é a interface local.

O aprendizado acelerado continua em CPU. Ollama é opcional. Não é um executável empacotado: usa Python e WebView2 localmente.

---

# CAIN Lab v0.2 — laboratório de criatividade artificial

Experimento local inspirado na ideia de uma entidade criativa dentro de uma sala virtual. Não é uma reprodução oficial do personagem e não demonstra consciência artificial.

## Iniciar

Extraia o ZIP em uma pasta gravável. No Windows, execute `INICIAR_WINDOWS.bat` (Python 3 necessário). Em outros sistemas: `python3 server.py`. O navegador local abre na porta livre informada pelo servidor. Ollama é opcional; não é necessário para o motor procedural ou para o treinamento acelerado. Use uma única aba de controle por instância para evitar gravações concorrentes de sessões divergentes.

## Experimento

- Arraste arquivos para a sala ou use a caixa de texto. Todas as entidades recebem o estímulo, mas cada uma pode usá-lo ou não. Imagens têm paleta e miniatura, textos têm trecho textual, demais arquivos têm metadados e hash; não são interpretados semanticamente em todos os formatos. Arquivos até 32 MB. Os originais não são duplicados no banco de memória.
- Ative CAIN para exploração espontânea; MAIS exige outro ciclo da entidade selecionada. Gostei/Não gostei ajustam a política dessa entidade. A impulsividade altera o intervalo de criação e a exploração; a pressão modifica a geração e as escolhas.
- Alterne 2D/3D, arraste a sala ou o cubo, use as faces e o zoom. O renderizador usa projeção tridimensional em Canvas, não um motor de colisões de malhas.
- O grafo registra estímulos, estratégias, criações, formas e avaliações. Relações têm pesos; associações estímulo/estratégia influenciam escolhas futuras. O desenho mostra até 50 nós recentes; o cérebro mantém até 220 nós e 650 relações por entidade, com descarte por recência.
- Escolha 1.000, 10.000 ou 50.000 ciclos e pressione Treinar. Um Web Worker simula criações procedurais em CPU sem encher a sala. Usa recompensa intrínseca de novidade geométrica contra as últimas 12 criações e penalidade de repetição de estratégias, não simula avaliações humanas. A cada 1.000 ciclos transfere um checkpoint do cérebro para a sessão; o último lote completo também é aplicado. Parar conserva o último checkpoint recebido; trabalho ainda não transferido pode ser perdido. Não retreina pesos do Ollama.
- Criar descendente aprendido copia grafo, pesos, associações e histórico da entidade selecionada, mas inicia nova contagem de ciclos visíveis e novos objetos. Criar do zero inicia política sem treinamento, com acesso aos estímulos já presentes. Até 6 esferas convivem na mesma sala. Cada uma tem cérebro independente, cor e turno de criação; pode usar paleta de uma criação de outra esfera como estímulo. MAIS e feedback são direcionados à selecionada. Não há absorção/fusão de cérebros ou física entre agentes nesta versão.
- O salvamento automático em disco registra o estado da sala e dos cérebros. `data/session.json` é substituído atomicamente; `data/previous.json` guarda a gravação anterior. A sessão é restaurada em pausa ao abrir. Use Salvar agora e aguarde a confirmação no painel antes de fechar. Exportar JSON gera backup portátil; Importar sessão aceita v0.2 e sessões exportadas da v0.1. O limite da requisição de save é 48 MB. Se houver erro de gravação, exporte o JSON. Não apague a pasta `data` ao atualizar.

## Arquitetura

- `core.js`: regras fundamentais, primitivas e geração procedural.
- `brain.js`: grafo associativo limitado e aprendizado por reforço de recompensa contextual (regressão linear incremental por estratégia, exploração epsilon-greedy e bônus de exploração).
- `train.js`: simulação acelerada em worker, checkpoints e progresso.
- `app.js`: sala compartilhada, controle de entidades, renderização, feedback, persistência e cliente Ollama.
- `server.py`: servidor loopback, endpoints de gravação e integração opcional com Ollama. Não executa código gerado.
- `test_core.js`, `test_brain.js`, `test_save.py`: testes automatizados.

## Validação da entrega

`node test_core.js`, `node test_brain.js`, `python test_save.py`. Foram executados 10.000 ciclos de regressão do motor original, 10.000 ciclos de teste do cérebro e uma bateria adicional de 50.000 ciclos do cérebro (~10,1 s no ambiente de teste; não é previsão do desempenho no seu PC). Persistência e backup foram testados. O Chromium bloqueou a navegação local por política administrativa, por isso a interface completa e a integração Ollama não foram validadas de ponta a ponta. O aprendizado é computacional, limitado e não garante criatividade crescente ou inteligência geral. A aceleração é CPU, não GPU. Não houve publicação no GitHub.

## Pacote completo v0.2.1

Mantém o formato de sessão v2. Inclui scripts de inicialização Windows/Linux/macOS (nestes últimos, `sh iniciar.sh`), scripts de teste e testes HTTP locais. O inicializador Windows não reinicia o servidor automaticamente quando o processo termina com erro. Node.js é necessário somente para os testes JS. A versão utiliza apenas a biblioteca padrão Python e APIs nativas do navegador; nenhuma CDN é necessária. Não é um instalador EXE.

Validação desta revisão: 10.000 ciclos do núcleo, 10.000 ciclos do cérebro e 50.000 ciclos do script de treinamento em contexto JS isolado (49 checkpoints intermediários e um resultado final), testes de persistência, três testes de integração HTTP local e verificação de sintaxe JS. A interface em navegador real e o modelo Ollama não foram validados nesta revisão. Para preservar aprendizados anteriores, copie a pasta `data/` da instalação antiga para a nova com o servidor encerrado.

## V0.3.1 — revisão de interação, recuperação e visibilidade

- Conversa independente de estímulos: diga “oi” no primeiro painel, inclusive em pausa. Respostas procedurais limitadas e identificadas; diálogo livre exige modelo Ollama local. Se o modelo estiver ocupado ou falhar, aparece o motivo e há resposta local.
- Envie uma ideia ou um arquivo separadamente. Cada arquivo recebe comprovante individual com miniatura quando decodificado, animação de entrada, estado na fila, processamento e decisão UTILIZADO/IGNORADO. Envio não equivale a uma ordem. O experimento imediato é ativado por padrão; desligue para armazenar sem exigir uma criação. O processamento procedural de imagens usa a paleta, não reconhecimento semântico geral.
- A esfera emite pulso visual ao terminar uma criação. O painel apresenta o resultado, origem, quantidade criada e quantidade removida. Por padrão, não há substituição deliberada de criações; objetos mais antigos saem ao atingir o limite de 180 por entidade. A galeria preserva as geometrias das 30 últimas criações (as mais antigas continuam no histórico até o limite). Desligue a preservação para permitir substituições impulsivas.
- O grafo registra também a relação com um estímulo explicitamente ignorado. O histórico de comprovantes, conversa e atividade é salvo junto da sessão. Na restauração, pedidos interrompidos são marcados como material preservado, sem executar automaticamente.
- A sala abre maior, com ajuste para caber no painel, e controles de pausa, zoom, orientação e criação visíveis. Parar / desbloquear limpa a fila, cancela solicitações pendentes no cliente, interrompe treinamento e libera controles. Se a memória não carregar, entra em modo de recuperação sem sobrescrever automaticamente a sessão antiga. Consultas ao servidor têm limites de espera; erros de criação são informados. Não se garante interrupção imediata do processamento interno do Ollama no servidor.
- A sessão continua no formato v2. Feche a versão anterior, preserve `data/`, faça uma cópia de segurança e copie essa pasta para a nova instalação antes de abrir. Não use duas instâncias na mesma porta.

### Validação V0.3.1

Executados: 10.000 ciclos de núcleo, 10.000 ciclos de cérebro e 50.000 ciclos de treinamento (49 checkpoints intermediários), testes HTTP locais, persistência e backup. `test_ui.py` também executa teste de interface em Chromium com HTML/CSS/JS reais e endpoints simulados em memória: inicialização, conversa, decodificação e miniatura PNG, envio de ideia, decisão, MAIS, feedback, descendência, pausa, navegação e envio de salvamento. A navegação direta do Chromium está bloqueada por política do ambiente de teste; por isso não foi realizado teste visual de ponta a ponta com servidor real. O modelo Ollama real também não foi testado. Para executar o teste opcional de interface, instale Playwright Python e Chromium, e adapte o caminho do navegador em `test_ui.py` se necessário. A GPU ainda não é utilizada para aprendizado neural.

## V0.4.0 — composição adaptativa e observação das criações

- Nove receitas procedurais reutilizáveis: espiral, rede, simetria, ondas, torres, anéis, órgão, portal e mosaico. O cérebro escolhe receitas por estratégia, diversidade recente, desempenho anterior e aleatoriedade. As receitas são implementadas no código, não inventadas autonomamente pela entidade. Há associações textuais simples para flor, árvore, oceano e cidade. A pressão altera a quantidade e a variação espacial; não há garantia de criatividade crescente.
- Imagens decodificadas fornecem miniatura, paleta e matriz cromática de 6 × 6. A receita mosaico usa a posição e a luminosidade das células para criar um relevo, não reconhece pessoas nem objetos. O arquivo continua podendo ser ignorado. A visão semântica depende de um modelo visual local compatível, não validado nesta revisão. Imagens de sessões antigas continuam válidas, mas precisam ser reenviadas para obter a matriz espacial.
- O grafo associa estratégia, receita e criação. A média incremental de recompensa de cada receita recebe tanto o sinal de novidade aproximada quanto o feedback humano explícito. Os descendentes herdam estatísticas e evoluem independentemente. O worker também atualiza as receitas durante o treinamento simulado. Não há avaliação humana fictícia.
- A sala abre com enquadramento mais amplo. Um painel de resultado identifica entidade, título, motor, estímulo e número de objetos; o botão Isolar última criação mostra a composição sem modificar o mundo. Os objetos recém-criados podem ser destacados. O intervalo mínimo automático é ajustável entre 0,5 e 10 segundos; a impulsividade continua podendo impor intervalo maior. MAIS tem sua própria fila. Comprovantes registram histórico de estados e oferecem acesso ao resultado enquanto a geometria ainda estiver na galeria. Clique nos nós do grafo para ver relações e pesos.
- Mantido o formato de sessão v2 e o limite de seis entidades. Novas propriedades são opcionais para leitura de gravações antigas. Faça backup da pasta data antes de substituir o programa. Ainda não há física 3D real, aprendizado neural GPU, criação autônoma de código/ferramentas nem interpretação universal de arquivos.

### Testes V0.4.0

10.000 ciclos do núcleo, 10.000 ciclos do cérebro, 50.000 ciclos do worker (49 checkpoints intermediários) e 2.000 ciclos adicionais de receitas (todas as nove utilizadas, 392 mosaicos e 688 decisões de ignorar a entrada nesta semente). O teste verifica a correspondência espacial das cores, a aprendizagem por feedback, a herança e independência das estatísticas. Testes HTTP, persistência e backup aprovados. Chromium com endpoints simulados verificou chat, arquivo PNG, ideia, histórico e abertura do resultado pelo comprovante, isolamento da última criação, MAIS, feedback, descendência, pausa, câmera e conteúdo do salvamento. O teste de navegador com servidor real foi tentado e bloqueado por ERR_BLOCKED_BY_ADMINISTRATOR; Ollama real e Windows não foram validados. Aceleração por CPU.
