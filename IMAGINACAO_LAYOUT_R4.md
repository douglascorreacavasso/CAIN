# CAIN_Lab R4 — aprendizagem comparativa com contraprova de percurso

**Congelado como experimento. Não promovido ao PLAYER.** R3 permanece intocado. Nenhuma sugestão de jogo comercial, modificações do jogo, Autotelic, NERAEL, memória viva, instalador ou dados privados.

## Hipótese independente

R3 mostrou repertório diversificado, mas não ganho de treino. O R4 usa exatamente as mesmas 12 propostas (6 gramáticas × variantes 0 e 3 do motor R3) em dois braços. Cada proposta deriva de `geometryPair`, validação e descritor nativos. O baseline escolhe a melhor proposta declarativa com prioridade utilidade >= .83, quando disponível, pré-condição de marcador livre e critério geométrico R3. A política aprende vantagem relativa ao baseline por regressão ridge sobre diferenças de características geométricas (16 valores), com feedback comparativo **de simulador**, não avaliação humana nem rede neural nova. Não recebe os rótulos da reserva para escolher.

O mundo sintético é uma grade 31×31 com paredes e aberturas, quatro marcadores (início, dois objetivos ordenados, saída), obstáculos projetados conservadoramente em x/z com disco/radius do avatar .14. BFS quatro vizinhos valida percurso e mede comprimento versus percurso sem objetos, cobertura acessível e variedade de tipos próximos ao caminho. Utilidade composta explicitamente: .45 aderência ao desvio alvo 1.22, .25 espaço acessível normalizado, .30 tipos próximos. Sem rota, utilidade zero. Essa métrica é proxy técnico, não prova de diversão, integração com jogo, navmesh contínua ou fidelidade física; objeto pode se sobrepor a parede estática. Nenhuma extração de jogos de terceiros.

## Separação e igualdade

- Treinamento 72 mundos (famílias passage, pockets, courtyard), 624 pares de feedback comparativo.
- Calibração 36 mundos disjuntos nas mesmas três famílias. Conservador: margem = max(.015, quantil .90 do erro de predição da melhor alternativa), .0496195. 23/36 alternativas venceram a margem prevista.
- Reserva inédita 60 mundos com famílias completamente novas: crossgate e switchback (30 cada). Sementes também disjuntas de R3; congelamento do código, hashes dos módulos/teste, modelo, critérios e coortes antes da consulta.
- Igualdade de orçamento: 12 cenas/arm por mundo, geração de propostas compartilhada, características iguais. O simulador detalhado só rotula propostas de treino/calibração e, no holdout, os dois selecionados. Sem seleção por rótulos de reserva.
- Se não há alternativa com vantagem prevista estritamente maior que a margem, mantém baseline (abstém de mudança). Se não há cena elegível, abstém de propor. Ambos os selecionados são comprometidos apenas em sandbox novo pelo Brain.commit; nunca sessão viva.
- Gates independentes pré-fixados: validade não inferior; zero regressões de validade; ganho utilidade >= .02 e IC bootstrap inferior >0; disponibilidade de mudanças >= .15; diversidade de seleção >= 95% baseline; cobertura não inferior a -.03; cada família deve manter validade e melhorar utilidade.

## Contraprova reserva (60 mundos × 12)

| Métrica | Baseline | Aprendiz |
|---|---:|---:|
| Propostas por braço | 720 | 720 |
| Rotas válidas | 56/60 | 54/60 |
| Utilidade média (inválidas = 0) | .630460 | .649297 |
| Cobertura | .889091 | .862886 |
| Tipos próximos à rota | 1.41667 | 2.16667 |
| Diversidade geométrica entre seleções | .446150 | .432105 |
| Stretch entre rotas válidas | 1.01920 | 1.02214 |

Ganho .018837, menor que .02. Bootstrap pareado (3.000): IC 95% [-.020087, .048137]. 27 vitórias, 2 derrotas, 31 empates; mudanças 30/60 e 30 abstenções de mudança. **Duas derrotas eram rotas válidas antes e se tornaram impossíveis**, logo não aceitar apesar do ganho médio. Crossgate: 30/30 mantidos e utilidade .652536→.716594. Switchback: 26→24 rotas, utilidade .608385→.582000. Falharam validade, zero regressões, ganho e gate por família. Diversidade, cobertura e cobertura de mudança passaram. Resultado sem ganho comprovado e sem promoção.

Exemplo visual pós-selecionado (não representatividade estatística): seed 512349 ganho; 512462 contraprova de validade; 512123 abstenção de mudança. A reconstrução da prova repete BFS e confirma validade e número de passos registrados para cada cena mostrada. HTML e captura real Edge offline, 3 exemplos / 6 mapas, zero JS errors. As imagens são sintéticas autorais, não jogos.

## Reproduzir

Na branch candidata, Node:
```
node test_imagination_game_layout.js --train
node test_imagination_game_layout.js --hold
node render_imagination_layout_proof.js
```
A reserva deve ser executada depois de manifesto congelado. O diretório proof-r4 guarda arquivos completos por mundo, pesos e resumo; relatório pode ser aberto em R4_PROVA_NAVEGACAO.html. Nenhuma necessidade de aprovação manual do usuário nesta prova. R3 continua como interface opt-in e R4 é apenas ensaio CLI/relatório.

### Próxima hipótese R5

Obrigatório certificado de navegabilidade e segurança de geometria **antes** de aceitar mudança, para ambos os braços com orçamento igual. Se não houver candidato certificado, abstenção; não relaxar validade para obter diversidade. Banco de treino, calibração e famílias de reserva novas; não retunar crossgate/switchback expostas. Mesmo com gate técnico aprovado, pedir prova de jogabilidade em projeto autoral independente e feedback real antes de sugestões do PLAYER.
