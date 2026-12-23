# R8 — Exportação jogável autoral no PLAYER real

**Teste funcional aprovado; nenhuma promoção.** Projeto Jardim das Relíquias, claustro original, não usa jogos, saves ou masmorras do usuário. R7 congelada, seleção por primeiro cenário aceito dentre seeds pré-registradas, não pela avaliação de jogo. Duas alternativas abstiveram-se (1408013 e 1408183); cenário 1408353 aceito por vantagem prevista .0692346 acima da margem .0568415. Utilidade projetada NPC A .690 → B .740, mesma rota de 82 células no NPC.

O exportador real PLAYER game_export.build gerou os HTMLs A/B independentes com os motores locais originais texturas_core, hud, blocos_run e motor.js. Não é mockup. O arquivo aberto no Edge offline possui botões do exportador real e jogo labirinto 2D. Executou eventos de teclado reais, oito passos nativos por célula com relógio determinístico. Não editou posição ou inventário. CSP do exportador preservada; duas primeiras tentativas da interface de teste falharam por espera via RAF suprimido e avaliação de string proibida pela CSP. Corrigimos somente o mecanismo de espera do teste, não o jogo.

| Teste | A | B |
|---|---|---|
| Abrir e iniciar | ok | ok |
| Colisão com parede, sem penetrar | ok | ok |
| Pausa sem movimento | ok | ok |
| Coletou 2 moedas, eventos únicos | ok | ok |
| Vitória por chegada | ok | ok |
| Tempo real de simulação (passo fixo) | 10.85 s | 10.85 s |
| Pontuação | 20 | 20 |
| Reiniciar limpa moedas e estado de vitória | ok | ok |
| Parar libera jogo | ok | ok |
| Exceções JS | 0 | 0 |

A exigência de recolher duas moedas antes da chegada foi verificada pelo tester; o próprio jogo atual vence por chegada, não impõe as duas moedas. A simulação de passo fixo não demonstra fluidez em FPS real, experiência física em dispositivo móvel ou diversão humana. Os dois braços empataram em tempo, pontuação e objetivo. O ganho R7 é técnico sob seu proxy; **não é prova de preferência, criatividade geral ou vantagem percebida no jogo**.

R8_AVALIACAO_OPCIONAL.html oferece ordem aleatória dos dois jogos, avaliação sem respostas pré-preenchidas, nota de clareza e diversão, escolha, comentários e exportação JSON local. Nenhuma resposta humana foi recebida ou simulada. As quatro capturas são do browser real, não renderizações de mockup. Não foram feitas sugestões ao jogo principal nem alterações no Dungeon.

## Reproduzir
Na pasta isolada, use arquivos CAIN das provas R5–R7 e os módulos PLAYER originais do exportador. Execute node r8-export-native.js para construir A/B e python test-r8-export.py com Edge e Playwright. Abra os HTMLs diretamente para jogabilidade real; a avaliação opcional deve estar na mesma pasta dos dois HTMLs. O arquivo r8-browser-proof.json contém resultados e traços de cada teste.
4734F79029D716C6ED227646751B1C2EC5C1203BA9F2AED81959F66B2B241CDF  motor.js
477902CDCEA5E021ED09C33ED530EB444AA552AE9988201CB3A5C92104A0ABE6  game_export.js
E1852120F8C66A4B802994893E287FCB2C1659B709E58F9C155F23FB71077FB2  gameplay_audit.js
543A73A73F569148BAFEFFEB031022A9709984943795D81BF92EB703D0F9DA85  hud.js
5C22DDC09F713B6021FB253602399C6A4E9C6798552EBFB9A5B74F60F86406F0  blocos_run.js
1CBACECFA441B619709921D3D401FFBCB36B13898E0142ACECC655587F4F088A  texturas_core.js
