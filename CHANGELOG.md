# Histórico de versões

## 3.2.0 — 12/12/2026

**Aba Manual:** a barra de menus ganhou a aba **Manual**, entre **Jogo** e **Ajuda**, que abre o manual técnico (`Manual-Crivo.pdf`) por cima do editor, sem sair da página. Também abre com **F1** e com **Ajuda → Manual técnico (PDF)**; Esc ou o × fecham, e o PDF continua na página em que estava quando a aba abre de novo. O cabeçalho segue o visual do Crivo (ícone de livro em pixel art na cor de destaque, nome e versão) e o PDF fica numa folha com borda e sombra sobre o fundo da área de desenho, nas quatro paletas e nos dois temas. Miniaturas, busca, zoom, baixar e imprimir vêm do leitor de PDF do navegador.

**Em todos os modos, sem internet:** o `Crivo.exe` traz o manual embutido e o grava ao lado do `Crivo.html` na pasta do Crivo em AppData; o servidor Django entrega o PDF em `/Manual-Crivo.pdf` (com `Last-Modified` e resposta 304); o `npm run serve` faz o mesmo; o GitHub Pages publica o PDF junto com o editor; e o `Crivo.html` aberto do disco lê o `Manual-Crivo.pdf` da mesma pasta.

**Cópia online de reserva:** quando o PDF não está ao lado do editor, o Crivo abre a cópia do GitHub Pages no mesmo lugar, com o selo **Versão online**; se nenhuma das duas abrir, aparece um aviso com **Tentar de novo**. Num navegador sem leitor de PDF, um aviso explica e oferece **Abrir o manual**.

**Segurança:** a CSP passa a liberar `object-src` e `frame-src` só para a própria origem (mais `file:` no `Crivo.html`) e para `https://ravelroot.github.io`. No servidor, o PDF sai com `X-Frame-Options: SAMEORIGIN`, `frame-ancestors 'self'` e `Content-Disposition: inline`; o resto do site continua com `DENY` e `frame-ancestors 'none'`.

**App desktop:** o `Crivo.exe` passa de 4,4 MB para 17,4 MB por causa do manual embutido. Se o PDF não puder ser gravado na pasta do Crivo, o app abre normalmente e o manual usa a cópia online.

**Testes:** 205 testes do núcleo (3 novos: fontes do manual em cada modo), 76 da API (4 novos: PDF, cabeçalhos, 304, 405, 404 e CSP) e 74 de interface (4 novos: a aba, F1, o menu Ajuda, a troca para a cópia online, o aviso sem leitor de PDF e a CSP do `Crivo.html`).

**Documentação:** README com a seção "Manual dentro do Crivo (3.2.0)", a captura nova e o atalho F1.

**Compatibilidade:** nada muda no formato `.crivo`, no `.crivojogo`, na API nem no banco de dados; não há migração nova.

## 3.1.1 — 12/12/2026

**Barras de rolagem:** todas as barras do editor, do Estúdio de jogo e das janelas ganharam um visual próprio do Crivo, no navegador, no `Crivo.html` e no app desktop. São finas e arredondadas, sem as setas do Windows, com fundo transparente e cores tiradas da paleta ativa: o tom de borda da paleta em repouso, um tom mais marcado ao passar o mouse e a cor de destaque enquanto a barra é arrastada. Seguem automaticamente as paletas Crivo, Bento, Sonda e Nexo, no tema claro e no escuro. No Firefox, as barras usam as mesmas cores no modo fino.

**Publicação:** o GitHub Pages agora publica o `Crivo.html` sempre que o CI termina com sucesso no `main`, sem depender da lista de arquivos alterados no push.

**Compatibilidade:** nada muda no formato `.crivo`, no `.crivojogo`, na API nem no banco de dados; não há migração nova.

## 3.1.0 — 03/12/2026

**Exemplos refeitos:** os três jogos de exemplo do Estúdio de jogo foram refeitos do zero com o máximo de detalhe em gráfico e em mecânica, com arte e música originais desenhadas por código; só o gênero, as mecânicas, as proporções e o clima lembram os clássicos de referência.

**A Noite do Castelo (novo):** substitui *Gotinha e as moedas* como exemplo de plataforma. Ação gótica em três fases (os portões na chuva, o salão das velas e a cripta) com a caçadora Elisa (16 × 32 px, 13 quadros), **chicote de corrente** de longo alcance, **machado em arco** que gasta almas, velas que soltam almas, corações e gemas, esqueletos, morcegos, fantasmas que caçam com A\*, armaduras vivas, **gárgula de pedra alada** (36 × 32 px, três quadros) que voa em ondas, plataformas móveis, espinhos, escadas, água animada em três quadros, altares de prata, cronômetro de 300 segundos e o chefe **Cavaleiro de pedra** com padrão de ataques em Crivo Script. Fundo de blocos escuros granulados em quatro tiles (padrão de 32 px) e colunas de arenito em dois tiles; scripts em Crivo Script, Lua e C++. Arquivo `examples/castelo.crivojogo` (o `gotinha.crivojogo` saiu).

**Lendas de Aurora (refeito):** personagens de 16 × 32 px (dois tiles de altura) em 15 quadros e cinco penteados, com capas, cachecóis, capuzes, chapéus, armaduras, escudos, cajados e arcos; tileset novo com 39 tiles, inclusive copas de árvore de outono com **autotile** (miolo em quatro variações e oito bordas recortadas com sombra), penhascos, trilhas, grama com sombra, chão e paredes de caverna, cerca e fonte; a vila com guarda e menina; os Campos do Leste como uma clareira na floresta de outono; **diabretes** (inimigo novo) que atacam em bando no próprio mapa; fundos de batalha desenhados; três técnicas novas (**Corte cruzado**, **Flecha flamejante** e a técnica em trio **Delta estelar**); músicas de vila, campo, caverna, batalha e vitória.

**Crônicas da Colina (refeito):** a **Clériga** como quarta unidade, o chefe goblin Gruk, terrenos com paleta terrosa, unidades de 32 px com silhuetas por classe, o bloco surpresa mais alto e músicas de exploração e de batalha.

**Gráfico por geração:** na aba Jogo, o campo **Gráfico das cenas isométricas e de RPG** escolhe **8 bits** (54 cores do NES em blocos de 2 × 2), **16 bits** (5 bits por canal, como o SNES), **32 bits** (5 bits por canal com pontilhado de Bayer 4 × 4, como o PlayStation) ou **64 bits** (mistura com os vizinhos e tela suavizada, como o Nintendo 64); cada cena isométrica ou de RPG pode escolher outro no painel.

**Polígonos tremidos (estilo PS1):** na aba Jogo e no painel de qualquer cena, três intensidades que transformam a tela numa malha de triângulos presa ao mundo, com vértices arredondados para a grade de pixels e tremor que muda de 10 a 15 vezes por segundo, mapeamento afim (texturas tortas nas emendas, sem correção de perspectiva), nitidez sem suavização e uma câmera que gira e aproxima de leve; o tremor cresce quando a câmera anda. Roda a 60 quadros por segundo no nível Forte.

**Estúdio:** o GIF gravado com F6 amplia por arredondamento até perto de 480 px (um jogo de 256 px sai com 512 px).

**Exportação:** a página `.html` leva o filtro (`retroFilter`) quando alguma cena é isométrica ou de RPG ou quando os polígonos tremidos estão ligados; jogos de plataforma sem efeito continuam do mesmo tamanho.

**Arquivos:** o `.crivojogo` continua na versão 3 e ganha `bits` e `wobble` no jogo, `bits` em `iso` e `rpg` e `wobble` em qualquer cena; valores inválidos voltam ao padrão ao abrir.

**Testes:** 202 testes do núcleo (5 novos: paleta do NES, 16, 32 e 64 bits, escolha por cena, malha dos polígonos tremidos, formato e exportação) e 70 de interface (2 novos: os polígonos tremidos escolhidos na aba Jogo e rodando sem suavização), com os testes do exemplo atualizados para o castelo.

**Documentação:** README com a seção nova "Exemplos refeitos e gráfico retrô (3.1.0)" e oito capturas novas ou refeitas; os quatro PDFs: o manual ganhou o capítulo 24, as Ferramentas ganharam os cartões do gráfico retrô e dos exemplos, o Banco de dados ganhou a seção dos campos novos e os Desafios ganharam os desafios 21 a 24.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 3.0.0 — 03/12/2026

**Três motores num estúdio só:** cada cena do Estúdio de jogo agora tem um **tipo**: **lateral ou de cima** (o motor de plataforma e ação da 2.5.0), **isométrica** (tática por turnos no estilo Final Fantasy Tactics ou exploração com pulo e alturas no estilo Super Mario RPG) ou **RPG em terceira pessoa** (visão 3/4 no estilo Final Fantasy I, II e III e Chrono Trigger). Um mesmo jogo mistura os três: a vila em RPG, a ponte em batalha tática e a fase de plataforma, com o grupo, os itens e o ouro passando de uma cena para outra. Dois jogos de exemplo novos mostram tudo: *Crônicas da Colina* (exploração isométrica e batalha tática) e *Lendas de Aurora* (vila, campo, caverna, loja, pousada, baús e batalhas no estilo FF e Chrono Trigger), também em `examples/colina.crivojogo` e `examples/aurora.crivojogo`.

**Mapas isométricos:** projeção 2:1 com o tamanho do losango e a altura do nível configuráveis, alturas de 0 a 31 por célula, **rampas** nas quatro direções, 12 **terrenos** prontos (grama, terra, pedra, areia, água, lava, neve, madeira, telhado, caminho, muro e flores) com custo de movimento, bônus de esquiva, água e dano por turno, desenhos em pixel art gerados para cada terreno (água e lava animadas), **câmera que gira de 90 em 90°** (Q e E), contorno das células, **raio X** para quem fica atrás das paredes, céu e escuridão, mapas de até 64 × 64.

**Editor isométrico:** 12 ferramentas (elevar, rebaixar, nivelar, suavizar, pintar terreno, balde, rampa, conta-gotas, colocar ator, mover ator, célula de chegada e zona de largada), pincel de 1 a 7 células, três **visualizações** (isométrica, mapa de altura e planta de cima), números de altura, **corte acima de uma altura** para editar por dentro, **perfil de altura** da linha sob o mouse, minimapa, alcance da unidade escolhida desenhado no mapa, giro da câmera no editor, **Gerar terreno** com oito modelos (colinas, ilha, planalto com escadas, vale com rio, arena, escadaria, cânion e plano) e semente, **Rampas automáticas** e desfazer em cada traço.

**Batalha tática:** ordem dos turnos por velocidade (**CT**, como no Final Fantasy Tactics) mostrada no topo, menu **Mover, Agir, Esperar e Estado**, movimento com custo de terreno e **salto** por níveis de altura, alcance com tolerância de altura, **linha de visão**, áreas em losango, quadrado, cruz, linha ou todos, **bônus de altura, de costas (50%) e de lado (25%)**, prévia do dano e da chance de acerto, escolha da direção no fim do turno, críticos, esquiva, fraquezas e resistências a oito elementos, dez **estados** (veneno, regeneração, sono, pressa, lentidão, proteção, escudo mágico, parada, cegueira e curar), **fase de largada** para posicionar o grupo, condições de vitória (derrotar todos, o líder, sobreviver N turnos ou chegar à célula marcada) e de derrota (perder todos ou o líder), cinco **IAs** (agressiva, defensiva, suporte, parada e fujona), experiência, subida de nível, ouro e itens deixados pelos inimigos.

**Exploração isométrica:** o **Herói isométrico** anda em oito direções (relativas à tela ou às diagonais da grade), pula de nível em nível, sobe rampas, cai, nada e toma dano na lava; **blocos** que dão pontos e soltam um ator em cima quando o herói bate neles pulando por baixo; inimigos no mapa que começam uma batalha tática ou de RPG e somem depois de derrotados, voltando o jogador ao mesmo ponto.

**RPG em terceira pessoa:** movimento **passo a passo na grade** (FF I, II e III) ou **livre em oito direções** (Chrono Trigger), por cena e por ator, corrida com Shift, **o grupo seguindo o líder** em fila, **encontros aleatórios** por região (nove regiões pintadas na cena, até oito tropas cada uma, com a frequência em passos), **inimigos visíveis** que perseguem e vagueiam, **baús** que lembram que foram abertos, **lojas** (comprar e vender), **pousadas**, **pontos de salvar**, personagens que falam, **menu de campo** (Tab ou I: itens, técnicas, estado, salvar e fechar) e cenas de vídeo.

**Batalhas de RPG:** dois estilos, **tela de batalha lateral** (FF, com fundo de sprite ou cor) ou **no próprio mapa, sem troca de tela** (Chrono Trigger); dois sistemas, **barra de tempo ativa (ATB)** em modo espera ou ativo, ou **por turnos** com ordem por velocidade; comandos Atacar, Técnicas, Itens, Defender e Fugir, **técnicas em dupla e em trio** (como as do Chrono Trigger, quando todos os participantes estão prontos), números de dano, recompensas, subida de nível e, na derrota, a tela de fim de jogo (ou o que a regra Quando perder a batalha mandar).

**Aba RPG:** uma aba nova no estúdio, com **Grupo** (quem luta, ouro e itens iniciais), **Habilidades** (15 prontas, editáveis: tipo, elemento, poder, custo de MP, alvo, alcance, área com desenho do alcance, estado, efeito, som e participantes da técnica em grupo), **Itens** (sete tipos), **Tropas**, **Terrenos** (cores, padrão, custo, bônus de esquiva, água, dano e desenho próprio) e **Batalha** (sistema, velocidade, multiplicadores de experiência e ouro, nível máximo, bônus de altura e de posição, crítico, variação, prévia do dano e músicas).

**Atores e lógica:** nove comportamentos novos (**unidade de RPG** com classe, nível, HP, MP, ataque, defesa, magia, resistência, velocidade, movimento, salto, esquiva, crítico, habilidades, IA, líder, experiência, ouro, item deixado, fraqueza e resistência; **herói isométrico**; **bloco isométrico**; **herói de RPG**; **inimigo de mapa**; **baú**; **loja**; **pousada**; **ponto de salvar**), equipe e direção por ator colocado e altura extra nos mapas isométricos; eventos Começo e Fim do turno; sete gatilhos novos nas regras (batalha começou, venceu, perdeu, começo do turno, unidade caiu, subiu de nível e encontro); 11 ações novas (começar e encerrar batalha, girar a câmera, mudar a altura de uma célula, dar item, somar ouro, entrar e sair do grupo, recuperar o grupo, dar experiência e tocar vídeo ou animação em tela cheia); e 36 funções novas no código (`iso_height`, `iso_set_height`, `iso_terrain`, `iso_set_terrain`, `iso_cell_x`, `iso_cell_y`, `iso_z`, `iso_rotation`, `iso_rotate`, `iso_jump`, `iso_path_length`, `iso_line_of_sight`, `battle_active_unit`, `battle_round`, `battle_end`, `unit_get`, `unit_set`, `unit_status`, `unit_team`, `gold`, `gold_add`, `item_add`, `item_remove`, `item_count`, `party_size`, `party_add`, `party_remove`, `party_heal`, `member_get`, `member_set`, `exp_add`, `battle_start`, `battle_active`, `encounter_rate`, `menu_open` e `steps`), nas três linguagens e listadas no `ajuda` do terminal.

**Importar mídia:** o estúdio reconhece o arquivo **pelo conteúdo**, não pela extensão: PNG, PNG animado (APNG), GIF animado (decodificador próprio, com transparência e tempos de cada quadro), JPEG, WebP (também animado), BMP, ICO, AVIF, SVG, vídeos MP4, MOV, WebM, MKV e OGG, arquivos do Aseprite e do próprio Crivo (um `.crivojogo` solto no estúdio pergunta antes de trocar o jogo). Formatos que o navegador não decodifica, como AVI e HEIC, são reconhecidos e o Crivo diz para que formato converter. Depois **adapta** para o uso escolhido: sprite, folha de sprites fatiada, sprite e ator pronto, tileset, terrenos isométricos, paisagem de fundo, fundo de batalha ou **cena em vídeo (cutscene)**, com tamanho máximo, redimensionar como pixel art ou suave, reduzir para 256, 64, 32, 16, 8 ou 4 cores, fundo transparente automático (cor dos cantos) ou por cor escolhida, tolerância, cortar bordas vazias, usar um a cada N quadros, trecho e quadros por segundo do vídeo e velocidade, com prévia animada e o tamanho estimado. Dá para arrastar o arquivo para cima do estúdio. Limites: lado até 2048 px, 360 quadros e 48 milhões de pixels, conferidos já na leitura, para um arquivo hostil não esgotar a memória do navegador.

**Exportação:** o jogo exportado em `.html` leva os motores isométrico e de RPG só quando alguma cena usa esses tipos; jogos só de plataforma continuam do mesmo tamanho. O controle por toque ganhou os botões de menu e de girar a câmera.

**Estúdio:** o foco vai para o próprio estúdio ao abrir (antes ia para o nome do jogo, e um atalho digitado logo depois virava texto no nome), e o nome do jogo acompanha o exemplo ou arquivo aberto.

**Arquivos:** o `.crivojogo` passa para a versão 3, com o tipo da cena (`view`), os dados isométricos (`iso`) e de RPG (`rpg`) das cenas, a direção, a equipe e a altura dos atores colocados (`face`, `team`, `lift`) e os dados do RPG no jogo (`rpg`: habilidades, itens, terrenos, tropas, grupo, ouro, inventário e regras da batalha). Jogos da versão 2 abrem normalmente; um Crivo 2.5.0 recusa os da versão 3 com uma mensagem, em vez de abrir pela metade. A CSP do editor ganhou `media-src blob:`, só para ler os vídeos escolhidos pelo usuário. O `Crivo.html` foi gerado de novo.

**Testes:** 197 testes do núcleo (27 novos: mapas isométricos, projeção e escolha da célula sob o mouse, alcance com salto e custo, linha de visão, áreas, bônus de posição, ordem dos turnos, IA, largada, exploração com pulo, blocos e baús, movimento na grade, grupo que segue, menu de campo, loja, pousada, encontros, ATB, turnos, técnicas em grupo, fuga, derrota, salvar e carregar o grupo, regras e funções do RPG, cutscenes, detecção de mídia, GIF, redução de cores, chave de cor, fatiar folhas, formato versão 3 e os exemplos novos), 72 da API, 36 da ferramenta Java e 68 ponta a ponta (três novos em cada maneira: o editor isométrico com batalha tática, a aba RPG com batalha e a importação de um GIF animado como ator).

**Documentação:** README com a seção nova "Isométrico, RPG e mídia (3.0.0)" e nove capturas novas; os quatro PDFs: o manual ganhou o capítulo da 3.0.0 com o passo a passo dos três tipos de cena, as Ferramentas ganharam os cartões do editor isométrico, das batalhas, da aba RPG e da importação de mídia, os Desafios ganharam quatro desafios (17 a 20) e o Banco de dados ganhou a seção do `.crivojogo` versão 3.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.5.0 — 05/11/2026

**Motor de jogo profissional:** o Estúdio de jogo ganhou o que se espera de um motor completo, sem perder o jeito sem código. O jogo de exemplo ganhou a **Fase 3: a mina escura**, com escuridão, tochas, água animada, escada, plataforma móvel, mola, lampião (ponto de controle), mineiro que fala, um morcego que acha o caminho e uma área de gatilho que avisa da saída.

**Física e tiles:** quatro tipos novos de tile: **escada** (sobe e desce, o topo vira chão), **água** (gravidade e queda reduzidas, braçadas e respingos), **gelo** (sólido e escorregadio) e **mola** (sólido que quica alto). O jogador de plataforma ganhou **pulo na parede**, **investida** (Shift ou L, também no controle), subir escadas e nadar, com animações próprias; o jogador visto de cima ganhou a investida em oito direções.

**Comportamentos novos:** **plataforma móvel** (horizontal ou vertical, pausa nas pontas, leva quem está em cima, de mão única ou sólida), **mola**, **ponto de controle** (o jogador volta para o último aceso ao morrer, e ele pode recuperar a vida), **personagem que fala** (NPC com páginas, nome e evento Fim do diálogo), **inimigo que acha o caminho** (A* sobre os tiles sólidos), **torre que atira** (mira e linha de visão), **área de gatilho** (invisível, envia um sinal quando o jogador entra, uma vez ou sempre), **emissor de partículas** (solta um dos oito efeitos num intervalo, com alcance opcional) e **gerador de atores** (cria um ator num intervalo, até um máximo vivos, para ondas de inimigos e itens que reaparecem). São 21 comportamentos.

**Câmera, luz e tela:** câmera suave, com zona morta, presa ao jogador ou fixa, **zoom** com transição e seguir qualquer ator; **escuridão** por cena com cor própria e **luz** por ator (raio, cor e tremulação), em anéis no estilo da pixel art, com o brilho das explosões, do fogo e da magia; **clima** (chuva, neve, folhas e brasas); oito efeitos de partículas prontos; piscar a tela, **câmera lenta**, **hitstop**, texto flutuante; transições entre cenas (esmaecer e íris) e filtros de tela (linhas de varredura, CRT, LCD e vinheta).

**Lógica:** eventos novos (Tocou o chão, Levou dano, Recebeu um sinal, Clique do mouse, Desenhar, Desenhar na tela e Fim do diálogo), 12 alarmes, condições novas (botão segurado, jogador perto, linha de visão e **expressão em código**), 17 ações novas (tween, sinal, diálogo, texto flutuante, efeito, piscar, zoom, câmera segue, câmera lenta, congelar, luz, escuridão, tamanho, ponto de controle, salvar, carregar e **esperar**, que continua o resto da lista depois de alguns segundos, para cenas de corte em sequência) e três gatilhos novos nas regras (sinal, ponto de controle e tocar o chão). **Sinais** ligam atores e regras sem depender de colisão; **diálogos** pausam o jogo e digitam o texto letra por letra; **tweens** animam posição, opacidade, escala, rotação e luz com nove curvas.

**Código:** mais de 50 funções novas no motor (câmera, efeitos, luz, clima, tween, sinais, diálogos, A* com `path_find` e `move_path_towards`, `raycast`, `line_of_sight`, `collision_line`, `instance_list`, salvar com `game_save`, `game_load`, `save_set` e `save_get`, pontos de controle, mouse e desenho com `draw_self`, `draw_sprite`, `draw_rect`, `draw_circle`, `draw_line`, `draw_text` e `draw_bar`), propriedades novas (`xscale`, `yscale`, `angle`, `image_index`, `image_speed`, `light`, `climbing`, `in_water`, `dashing`, `on_wall`, `active`, `mouse_x`, `mouse_y`) e **mapas e tabelas** nas três linguagens: `{ vida: 3 }` e `for (var chave, valor in mapa)` no Crivo Script, tabelas com chaves e `pairs` no Lua e `std::map` no C++. O `ajuda` do terminal lista tudo por assunto.

**Estúdio:** campos novos na cena (profundidade da paisagem, escuridão, cor da escuridão, clima, câmera e zoom), no ator (luz e fala em várias linhas), no tileset (**tiles animados** com sequência e velocidade) e na aba Jogo (filtro de tela, transição e velocidade do texto). **Testar daqui** (Shift+F5 ou o botão na barra da cena) começa o teste no ponto onde o mouse passou. A **Depuração** mostra o tempo do passo, os pares de colisão, as partículas, o zoom, o estado do jogador, as setas de velocidade, o caminho do A*, a zona morta e as variáveis globais. O terminal do teste agora abre e fecha com F4 (antes ficava sempre visível) e o jogo usa o espaço todo quando ele está fechado. **Gravar GIF (F6)** grava o teste a 25 quadros por segundo, por até 15 s, e salva um GIF ampliado sem borrar os pixels. Com o jogo pausado, a tecla `.` avança **quadro a quadro**.

**Barras de vida e dano:** opções novas na aba Jogo mostram uma barra de vida em cima dos inimigos feridos e números de dano subindo sobre quem levou o golpe.

**Controle:** o gamepad vibra quando o jogador leva dano (mais forte quando ele morre) e `gamepad_rumble(força, segundos)` vibra pelo código, no estúdio e no jogo exportado.

**Cenas persistentes:** com a opção nova na aba Cenas, uma cena lembra os itens pegos, os inimigos derrotados, as posições, a vida e as variáveis dos atores colocados quando o jogador volta, sem rodar o evento Criar de novo; recomeçar a cena ou o jogo volta tudo ao início.

**Desempenho:** com mais de 32 atores, as colisões usam uma grade espacial e só testam quem está perto (com 121 atores espalhados, cerca de 270 pares em vez de 7.260).

**Pixel art:** o menu Imagem ganhou **contorno interno**, **contorno seletivo (sel-out)**, **sombra projetada**, **sombrear automaticamente** (luz e sombra com desvio de matiz no OKLCH), **limpar pixels soltos**, **reduzir cores…** (corte mediano e k-médias no OKLab), **mapa de degradê** (pela paleta atual) e **ampliar 2×, 3× e 4×** com **Scale2x**, **Scale3x** e Scale4x, que suavizam as diagonais sem criar cores. Todos respeitam a seleção e são um passo no histórico. O menu Cor ganhou a **rampa com desvio de matiz**, que cria de 3 a 16 cores a partir da cor principal no OKLCH (sombras para o azul, luzes para o amarelo) e acrescenta à paleta. O núcleo fica em `js/core/pixelart.js` e o menu em `js/features/pixelart.js`.

**Arquivos:** o `.crivojogo` passa para a versão 2, com os campos novos de cenas, atores, tilesets e do jogo; os jogos da 2.4.0 abrem com os valores padrão e tudo continua validado. `examples/gotinha.crivojogo` foi gerado de novo com as três fases. O `Crivo.html` e o `Crivo.exe` foram gerados de novo (o `.exe` continua reproduzível byte a byte).

**Código limpo:** os comentários que ainda existiam no código (JavaScript, CSS, Python, Go, Java, Dockerfile e configurações) e o cabeçalho de comentário do `Crivo.html` gerado saíram; as diretivas `//go:build` continuam, porque o compilador do Go depende delas.

**Testes:** 170 testes do núcleo (35 novos: 26 do motor e das linguagens e 9 de pixel art), 72 da API, 36 da ferramenta Java e 62 ponta a ponta (dois novos em cada maneira: o menu Imagem e a Fase 3 no estúdio).

**Documentação:** README com a seção nova "Motor profissional e pixel art (2.5.0)", sete capturas novas e a do menu Imagem atualizada; os quatro PDFs: o manual ganhou a página de novidades da 2.5.0 e o capítulo 22, as Ferramentas ganharam os cartões dos tiles, comportamentos e comandos novos, os Desafios ganharam quatro desafios (13 a 16) e o Banco de dados ganhou a seção do `.crivojogo` versão 2.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.4.0 — 02/11/2026

**Estúdio de jogo:** um menu novo na barra, **Jogo** (entre Caderno e Ajuda), abre por cima do editor o **Estúdio de jogo** (**Abrir o estúdio de jogo…**, F9), um motor completo para criar jogos de pixel art sem código, com sete abas: **Cenas**, **Atores**, **Sprites**, **Tiles**, **Regras**, **Sons** e **Jogo**. Na primeira vez, ele abre com um jogo de exemplo de duas fases, *Gotinha e as moedas* (também em `examples/gotinha.crivojogo`).

**Cenas:** fases montadas com tiles (até 512 × 512), com as ferramentas Pintar tile, Apagar tile, Balde, Retângulo, Colocar ator e Mover ator, zoom, grade, camada de colisão, moldura do tamanho da tela, cor de fundo, paisagem ao fundo com parallax e música escrita em notas (`140: C5 E5 G5 C6*2 - G5`).

**Atores e física:** 12 comportamentos prontos (jogador de plataforma com aceleração, pulo variável, *coyote time*, pulo guardado, pulos no ar, descer de plataformas e tiro; jogador com visão de cima; inimigos que patrulham, perseguem e voam; item, perigo, saída, projétil, bloco sólido, decoração e objeto livre), animações ligadas às tags do sprite, sons por evento e área de colisão automática ou manual. Física com passo fixo de 1/60 s, tiles sólidos, plataformas de mão única e tiles de perigo, câmera que segue o jogador, vidas, pontos, pisão nos inimigos, buracos, troca de fase, vitória e fim de jogo.

**Objetos com eventos:** cada ator funciona como um objeto, com eventos próprios (Criar, Passo, Destruir, Alarme 0 a 3, Colisão com, Tecla apertada, segurada e solta, Saiu da cena, Fim da animação e Início da cena), condição opcional (variável global ou do ator, quantidade de atores, sorte em %, no chão ou no ar) e ações sobre "este ator" e "o outro". Pai com herança de eventos, colisões e regras, profundidade de desenho, variáveis por ator e o comportamento **Objeto livre (só eventos)**, com atrito, gravidade e colisão opcionais. Ações novas: ligar alarme, somar e mudar variável do ator, mover numa direção, ir em direção ao jogador, inverter o movimento, parar, gravidade, trocar a animação, voltar ao ponto de partida, tocar e parar a música e cena anterior. O jogo de exemplo ganhou o **Morcego guardião**, feito só de eventos.

**Código e terminal:** uma linguagem de código própria, interpretada pelo Crivo sem `eval` (vale com a CSP do editor e do jogo exportado): variáveis, `if`, laços, `repeat`, funções com recursão, listas, textos, `self`, `other`, `global` e mais de 100 funções do motor e de matemática, com erros na linha certa e parada de laços sem fim. Dá para codar na aba nova **Código** (scripts com funções e iniciação global), na ação **Executar código** de eventos e regras e no **código da instância** de cada ator na cena (o inspetor da cena também mostra posição e espelho). O **terminal** roda código num sandbox da cena (`step`, `reset`, `inspect`, `vars`) e, no teste, **Terminal (F4)** mexe no jogo rodando e mostra os `print` e os erros. **Depuração (F3)** mostra colisões, FPS e posições.

**C++ e Lua:** além do Crivo Script, os scripts, a ação Executar código, o código da instância e os terminais aceitam **C++ adaptado** (tipos, `std::vector`, `std::string`, `std::cout`, `printf`, `switch`, conversões, `->`, `global::`) e **Lua** (`local`, `then`/`end`, `for` numérico e `ipairs`, tabelas a partir de 1, `..`, `#`, `~=`, métodos com `:`). As três viram a mesma árvore e rodam no mesmo interpretador, então uma função de uma linguagem é chamada pelas outras. O jogo de exemplo traz um script em C++ e outro em Lua.

**Editor de código profissional:** cores por linguagem, números de linha, Ln/Col, seletor de linguagem, recuo automático, Ctrl+/ para comentar, Ctrl+S e a linha com erro destacada; o terminal ganhou o seletor de linguagem.

**Tamanhos de 8 a 1024 px:** a aba Jogo ganhou o **tamanho base** de 8, 16, 32, 64, 128, 256, 512 ou 1024 px por tile, que ajusta a resolução (até 3840 × 2160), a física e as velocidades na mesma proporção; tiles de 2 a 1024 px com tamanhos prontos e sprites novos com os mesmos tamanhos.

**Ferramentas a mais:** camada de tiles de fundo (sem colisão), partículas (ação e função `particles`), alfa e visibilidade por ator e profundidade no desenho.

**Regras e sons:** variáveis com placar na tela e regras "quando… então…" com 11 gatilhos e 18 ações, para todas as cenas ou uma só. Sons de 8 bits sintetizados na hora (cinco ondas, sete modelos, botão Aleatório e desenho da onda), sem arquivos de áudio.

**Sprites:** o desenho atual, um projeto de outra aba, um `.crivo` ou uma imagem viram sprites; **Editar no Crivo** abre o sprite numa aba e o estúdio atualiza o sprite ao voltar.

**Testar e exportar:** **Testar** (F5 no estúdio, Shift+F9 no editor) roda o jogo na hora a partir da cena aberta. **Exportar jogo (HTML)…** gera uma página única que roda o jogo em qualquer navegador, sem servidor nem internet, com tela de título, pausa, som, gamepad e botões de toque no celular, protegida por uma Content-Security-Policy própria com hash SHA-256 e sem acesso à rede. **Exportar dados do jogo (JSON)** entrega cenas, atores e sprites em RLE para outros motores. O jogo é salvo e aberto como `.crivojogo` (JSON validado na leitura), fica guardado no navegador enquanto se edita e tem desfazer e refazer de até 120 passos.

**Arquivos:** `js/core/game/` (`engine.js`, `script.js`, `audio.js`, `project.js`, `compile.js`, `bundle.js` e `sample.js`, sem DOM), `js/ui/game-player.js` (a tela do jogo, a mesma no estúdio e no `.html` exportado), `js/ui/game-studio.js` (o estúdio), `js/ui/game-terminal.js` (o terminal), `js/ui/code-editor.js` (o editor de código) e `js/features/game.js` (menu e atalhos), ligado pelo `install(app)`; o CSS fica em `crivo.css`. O `Crivo.html` e o `Crivo.exe` foram gerados de novo.

**Testes:** 135 testes do núcleo (22 novos do motor de jogo e das linguagens) e 58 testes ponta a ponta (três novos em cada maneira: servidor e `Crivo.html`, inclusive jogar a página exportada sem erros nem violação de CSP).

**Documentação:** README (seção nova "Estúdio de jogo (2.4.0)" com o passo a passo "Como fazer seu primeiro jogo", menus, atalhos, arquitetura, testes e estrutura) com nove capturas novas, e os quatro PDFs: o manual ganhou a página de novidades e o capítulo 21, "Estúdio de jogo" (passo a passo, referência das linguagens e das funções, com nove capturas); as Ferramentas ganharam os cartões das ferramentas da cena, do terminal e da depuração; os Desafios ganharam seis desafios de jogos (07 a 12); e o Banco de dados ganhou o capítulo 11, sobre o formato `.crivojogo`.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.3.0 — 31/10/2026

**Caderno:** um menu novo na barra, **Caderno** (entre Quadro e Ajuda), abre por cima do editor uma estante com três cadernos (**Abrir a estante…**, F8) ou abre um deles direto, já com a animação: **Projetos abertos** (as abas, inclusive o que não foi salvo), **Projetos salvos** (até 36 projetos do navegador, do app desktop ou do servidor) e **Caderno em branco** (páginas quadriculadas). As capas usam a paleta Crivo, com lombada, elástico e degradê pontilhado de Bayer, e o fundo é a ardósia da área de desenho, que escurece quando um caderno abre.

**Animações:** ao abrir, o caderno se ergue, gira até mostrar a lombada, cresce até o centro e volta de frente já aberto, com a capa virada e as folhas em leque (as viradas empilhadas à esquerda e as próximas à direita, em perspectiva). Cada folha vira em 3D em torno da lombada; o fim mostra "tchau :p" em letras de pixel nas duas páginas; ao fechar, o caderno se dobra, gira até a borda das folhas e volta para a estante. Com `prefers-reduced-motion`, as páginas trocam sem giro.

**Páginas:** cada página mostra uma pixel art em tamanho inteiro, com pixels nítidos sobre o xadrez de transparência, nome, tamanho e número de quadros; os projetos animados tocam a animação na própria página, com a duração de cada quadro. O olho mostra ou oculta as pixel arts (a escolha fica guardada no navegador), e **Editar esta página** volta ao editor na aba do projeto ou abre o projeto salvo numa aba nova. Setas, arrastar, clique, Enter, Espaço, Home, End e Esc funcionam na estante e no caderno.

**Nome e foto de capa:** **Personalizar caderno…** (no menu ou no botão da foto na estante) dá nome (até 40 letras) e foto de capa a cada caderno, com prévia, **Remover foto** e **Restaurar padrão**. A foto é recortada na proporção da capa e reduzida para 360 × 500; o nome aparece na capa, no título, na folha de guarda e no menu. Fica guardado no navegador, separado para cada caderno.

**Código:** `js/core/sketchbook.js` (paginação e geometria das folhas, sem DOM), `js/ui/sketchbook.js` (janela, estante e caderno) e `js/features/sketchbook.js` (menu e atalho), ligado pelo `install(app)`; o CSS fica em `crivo.css`. O `Crivo.html` e o `Crivo.exe` foram gerados de novo.

**Testes:** 113 testes do núcleo (6 novos do Caderno) e 52 testes ponta a ponta (dois novos em cada maneira: servidor e `Crivo.html`).

**Documentação:** README (seção nova "Caderno (2.3.0)", menus, atalhos, testes e estrutura) e PDFs atualizados para a 2.3.0.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.2.0 — 23/10/2026

**Salvar escolhendo a pasta:** **Salvar** (Ctrl+S) abre a janela "Salvar como" do Windows na primeira vez, para escolher a pasta e o nome do arquivo `.crivo`; os próximos Ctrl+S gravam no mesmo arquivo, sem perguntar de novo. **Salvar como…** (Ctrl+Shift+S, antes "Salvar como cópia") sempre pergunta. O projeto continua indo também para **Projetos salvos**. As exportações (PNG, JPEG, GIF, APNG, ZIP, sprite sheet, dados, paletas e `.ase`) abrem a mesma janela; cancelar mantém a janela de exportação aberta. No `Crivo.exe` é a janela nativa do Windows (`desktop/save_windows.go`); no Chrome e no Edge, a do navegador (File System Access API); nos outros navegadores, o arquivo vai para Downloads, como antes.

**Tutorial rápido:** na primeira vez que o Crivo abre, ele pergunta se a pessoa quer um tutorial (dá para recusar). São 8 passos curtos que iluminam cada parte da tela: o que cada uma das 23 ferramentas faz e como usar, cores, camadas e animação, zoom e desfazer, salvar e exportar. Ele aparece uma vez só e fica em **Ajuda → Tutorial rápido**.

**Testes:** 48 testes ponta a ponta (23 com o servidor e 25 no `Crivo.html`), com a janela Salvar como no navegador e no app desktop (salvar, salvar de novo sem perguntar, Salvar como…, cancelar e exportar) e o tutorial (aparece uma vez, pode ser recusado ou fechado com Esc, cobre as 23 ferramentas e devolve os atalhos ao fechar).

**Documentação:** README (seção nova "Salvar e tutorial rápido", menus, atalhos, como rodar, testes e estrutura), manual técnico (capa, novidades da 2.2.0, capítulos 2, 3, 10, 11, 13, 17, 19 e 20, com duas capturas novas do tutorial) e PDF do banco de dados (capa) atualizados para a 2.2.0.

**Compatibilidade:** nada muda no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.1.1 — 23/10/2026

**Licença:** o Crivo deixa a licença MIT e passa a ter uma licença de uso própria (`LICENSE`). Continua de graça para baixar e usar, nas três maneiras (app desktop, servidor local e `Crivo.html`), e tudo o que você cria ou exporta com ele é seu, inclusive para jogos e projetos comerciais. Modificar o Crivo, copiar o código para outros projetos e redistribuí-lo passam a depender de autorização por escrito do autor.

**App:** a janela **Ajuda → Sobre o Crivo** e as propriedades do `Crivo.exe` trazem o novo aviso ("Todos os direitos reservados"). O `package.json` passa a apontar para o `LICENSE`.

**Documentação:** README (seções Licença e Personalizando o Crivo), manual técnico (capa com o logo novo, visão geral e capítulo 18, que passa a ser "Licença e uso") e PDF do banco de dados (capa) atualizados para a 2.1.1.

**Compatibilidade:** nada muda no editor, no formato `.crivo`, na API nem no banco de dados; não há migração nova.

## 2.1.0 — 23/10/2026

**Recursos avançados:** a 2.1.0 traz para o Crivo os recursos de um editor de pixel art completo (camadas em grupos, modos de mistura, animação com tags, tilemaps, slices, modos de cor e arquivos `.ase` com camadas), escritos do zero (o formato `.ase` foi implementado a partir da especificação pública). Nada do que já existia muda de comportamento: a composição no modo normal continua idêntica, bit a bit, à da 2.0.0.

**Camadas:** grupos (**Camada → Novo grupo**, **Agrupar a camada atual**, **Desfazer o grupo**), que abrem e fecham (▸/▾) e recuam as camadas de dentro; 19 modos de mistura (normal, multiplicar, tela, sobrepor, escurecer, clarear, subexposição e superexposição de cor, luz forte, luz suave, diferença, exclusão, matiz, saturação, cor, luminosidade, adição, subtração e divisão); grupo normal a 100% funciona como "pass-through" (as camadas de dentro se misturam direto com o que está abaixo) e com outro modo ou opacidade é composto à parte; camadas de referência (aparecem no editor e ficam fora das exportações); camadas de tiles com tileset, modo tile e modo pixel (**Nova camada de tiles…**, **Modo tile**); **Propriedades da camada…** (F2 ou duplo clique: nome, opacidade, modo de mistura e referência); **Nova camada** ganhou o atalho Shift+N. O painel mostra opacidade, modo, "Ref" e "Tiles" em cada camada.

**Animação:** menu **Quadro** com novo quadro (Alt+N), novo quadro vinculado, duplicar, excluir, **Propriedades do quadro…** (duração em ms), **Vincular célula a quadros…** e **Desvincular célula** (cels vinculados, marcados com "∞"), tags (**Nova tag…**, editar e excluir; nome, cor, direção para frente, para trás ou pingue-pongue e repetições), com faixas coloridas acima dos quadros e reprodução presa à tag do quadro atual; **Configurar papel cebola…** (0 a 3 quadros antes e depois, normal ou tingido de vermelho e azul, também no botão "⋯" da linha do tempo); slices com nome, cor, retângulo, centro de 9-slice e pivô (**Exibir → Slices** e **Editar slices…**).

**Ferramentas:** dez novas, 23 ao todo: spray (Shift+B), curva (Shift+L), contorno livre (Shift+D), polígono (Shift+O), desfocar (Shift+Q), embaralhar (Shift+J), seleção elíptica (Shift+S), laço (A), laço poligonal (Shift+A) e varinha mágica (W). Polígono, laço poligonal e curva fecham com duplo clique, Enter ou clique no primeiro ponto; Backspace tira o último ponto e Esc cancela. Modos de tinta (**Tinta**: Simples, Composição alfa, Travar alfa e Atrás) no lápis, linha, retângulo, elipse, spray, curva, contorno e polígono.

**Seleção:** seleções de qualquer forma, com os modos substituir, somar (Shift), subtrair (Alt) e interseção (Shift+Alt), também na barra de opções. Menu **Seleção** com selecionar tudo, desmarcar, **Reselecionar** (Ctrl+Shift+D), **Inverter seleção** (Ctrl+Shift+I), **Expandir** e **Contrair seleção…** (1 a 10 px), **Selecionar por cor**, **Transformar seleção…** (rotação em qualquer ângulo com RotSprite, escala de 10% a 800%, espelho, prévia e um único passo no histórico), **Usar seleção como pincel** (Ctrl+B) e **Pincel padrão**. Copiar, recortar, colar, apagar, balde, degradê, filtros, substituir cor, recortar para a seleção e mover pixels respeitam a forma da seleção.

**Cor:** menu **Cor** com os modos de cor RGBA, indexado (com pontilhado Bayer 4×4 opcional e intensidade) e tons de cinza; no indexado, toda cor vai para a mais próxima da paleta (também em traços, colagens e filtros) e mudar uma cor da paleta recolore todas as células num único passo. **Editar paleta…** (também no botão **Editar** do painel): editar, adicionar, remover, reordenar, ordenar por matiz, luminosidade ou saturação, inverter, tirar duplicadas, rampa entre duas cores e mudar o tamanho; uma paleta predefinida editada vira uma paleta sua. **Escolher cor principal/secundária…** com seletor HSV, alfa e hexadecimal. Ajustes com prévia ao vivo, Cancelar e um passo no histórico, para a seleção, a camada ou todos os quadros dela: **Brilho e contraste…**, **Matiz/Saturação/Luminosidade…** (Ctrl+U), **Curva de cores…** (Ctrl+M), **Posterizar…**, **Remover ruído…** e **Matriz de convolução…** (suavizar, nitidez, realce de bordas e desfoque gaussiano).

**Arquivos:** **Arquivo → Abrir arquivo…** (Ctrl+O) abre `.crivo`, `.json` e `.ase`, numa aba nova; arrastar um desses arquivos para a tela também abre. Leitura de `.ase` em 32 bits, tons de cinza de 16 bits e indexado de 8 bits, com camadas (visibilidade, bloqueio, opacidade, modo, grupos, fechados e referência), cels normais, vinculados, comprimidos e de tilemap, paletas, tags, slices e tilesets. **Exportar como .ase** (RGBA de 32 bits, cels comprimidos e vinculados, grupos, modos, opacidade, referência, tags, slices, paleta, durações e tilesets). **Exportar PNG animado (APNG)…** e **Exportar quadros em PNG (.zip)…**, com codificadores próprios de PNG animado, ZIP e zlib. A sprite sheet ganhou **Formato do JSON**: Crivo, hash (quadros por nome) ou array (lista de quadros), no layout de sprite sheet que Phaser, PixiJS e os importadores do Godot leem (`frameTags`, `layers`, `slices`). Camadas de referência ficam fora de todas as exportações.

**Área de trabalho:** abas acima da matriz para vários projetos (novo projeto, projetos salvos e importar imagem abrem numa aba nova; clique do meio fecha; **Fechar projeto (aba)**, **Próxima aba** Ctrl+Tab e **Aba anterior** Ctrl+Shift+Tab) e a janela **Pré-visualização** (F7), com o quadro inteiro, o retângulo da parte visível, clique e arraste para mover a visão e reprodução própria. A lista de atalhos (`?`) mostra todos os atalhos novos.

**Formato `.crivo`:** continua na versão 2, com chaves opcionais novas, gravadas só quando diferem do padrão: `colorMode`, `tags`, `slices` e `tilesets` na raiz; `blendMode`, `kind`, `parent`, `collapsed`, `tileset` e `reference` nas camadas; `link` e `tiles` nas células (que continuam com a própria cópia dos pixels em `rle`, para que leitores da 2.0 vejam a mesma imagem). Arquivos da 2.0 abrem e salvam iguais.

**API:** a `/api/v2` aceita e devolve os campos novos no `data`, com validação e mensagens em português (422 para modo de mistura desconhecido, grupo inexistente ou circular, tag apontando para quadro que não existe, vínculo inválido, tiles fora do tileset); documentos da 2.0 vão e voltam sem mudança. O PNG e as exportações do servidor compõem grupos e modos de mistura e deixam de fora as camadas de referência, com os mesmos pixels do editor.

**Banco de dados:** a migração `0004_advanced_features` acrescenta `project.color_mode`; `layer.blend_mode`, `kind`, `parent_key`, `collapsed`, `tileset_key` e `reference`; `cell.link_frame_key` e `cell.tiles`; e as tabelas `tag`, `slice` e `tileset`, com restrições `CHECK` e `UNIQUE` no estilo da 0003. Toda coluna nova tem padrão ou aceita nulo, então nada é reescrito. Ao atualizar, rode `python manage.py migrate` (com Docker, as migrações rodam sozinhas ao subir).

**Ferramenta em Java:** lê os campos novos, compõe grupos e os 19 modos de mistura, deixa as camadas de referência fora do PNG e da sprite sheet, mostra grupos, tipos, modos, modo de cor, tags, slices e tilesets no `info` e ganha o comando `crivo tags <projeto.crivo>`.

**Correção:** o PNG e as exportações do servidor arredondavam a opacidade de um jeito diferente do editor em casos raros (valor exatamente no meio, como 52,5); agora o servidor, a ferramenta em Java e o editor geram exatamente os mesmos pixels.

**Código:** módulos novos no núcleo (`core/blend.js`, `tilemap.js`, `animation.js`, `brush.js`, `transform.js`, `colormode.js`, `adjust.js`, `palette-tools.js`, `ase-file.js`, `apng.js`, `zip.js` e `zlib.js`), na interface (`ui/layer-dialogs.js`, `palette-editor.js`, `color-picker.js`, `adjustments.js`, `tabs.js` e `minimap.js`) e a pasta `features/` (`layers.js`, `selection.js`, `color.js` e `files.js`), ligada ao editor pelo ponto de extensão `install(app)` do `main.js`. No servidor, `editor/blend.py`; na ferramenta em Java, `Blend.java`. Exemplo novo: `examples/blend-modes.crivo`.

**Compatibilidade:** nada quebra. O `.crivo` continua na versão 2 (só chaves opcionais), a API continua em `/api/v2` com os mesmos campos obrigatórios, a migração 0004 só acrescenta colunas e tabelas, os atalhos antigos continuam iguais e a composição normal não mudou. Só é preciso rodar `python manage.py migrate` ao atualizar um servidor.

**Testes:** 257 no total: 107 do núcleo do editor, 42 ponta a ponta (20 com o Django e 22 no `Crivo.html`, incluindo laço, varinha mágica, polígono, curva e modos de tinta), 72 da API (incluindo a migração 0004 e os campos novos) e 36 da ferramenta em Java. Teste novo de paridade: 30 documentos aleatórios com os 19 modos de mistura, grupos (inclusive grupos "pass-through" normais a 100%) e camadas ocultas e de referência são compostos no editor (JavaScript), no servidor (Python) e na ferramenta em Java, e os três precisam dar os mesmos pixels (`tests/fixtures/blend-parity.json`, gerado por `tests/js/fixtures/make_blend_fixtures.mjs`).

**Documentação:** README, manual técnico (capítulos 3, 4, 5, 7, 8, 10, 13, 14, 15, 17, 18, 19 e 20 atualizados) e PDF de banco de dados (migração 0004, tabelas `tag`, `slice` e `tileset`) na versão 2.1.0, com capturas de tela novas.

## 2.0.0 — 23/10/2026

**Código em inglês:** todo o código foi traduzido do português para o inglês: identificadores, comentários, nomes de arquivos e pastas, rotas e campos da API, chaves do formato `.crivo`, tabelas e colunas do banco, variáveis de ambiente, comandos da linha de comando e scripts do npm. A interface continua em português: menus, diálogos, avisos, mensagens de erro da API e textos da linha de comando não mudaram, e o editor funciona do mesmo jeito. Por ser uma mudança que quebra integrações, a versão passa a 2.0.0. Projetos, arquivos e bancos da 1.x continuam abrindo.

**API (mudança incompatível):** `/api/v1` foi removida. As rotas agora ficam em `/api/v2`, com nomes, parâmetros e campos em inglês: `/api/v2/health`, `/api/v2/projects`, `/api/v2/projects/{id}/thumbnail`, `/export?format=&mode=&frame=all|N&download=1`, `/png?frame=N&scale=N&download=1`, `/revisions` e `/revisions/{number}/restore`, e `/api/v2/palettes` (`?presets=0`). Os corpos usam `name`, `data`, `thumbnail` e `revision`; as paletas, `name` e `colors`. Os erros continuam como `{"error": "mensagem em português"}`, e o conflito 409 traz `current_revision`. Scripts que chamavam a v1 precisam trocar o endereço e os nomes dos campos.

**Formato `.crivo` versão 2:** as chaves passaram para o inglês (`format`, `version`, `name`, `width`, `height`, `palette`, `layers`, `frames`, `cells`…). Arquivos da versão 1 (com chaves em português) continuam abrindo no editor, na API e na ferramenta em Java, e são convertidos na leitura; ao salvar, o Crivo sempre grava a versão 2. Um arquivo de versão maior que 2 é recusado com o aviso de que foi salvo por um Crivo mais novo. O RLE das células não mudou. A exportação de dados da matriz também usa chaves em inglês (`width`, `height`, `mode`, `transparent`, `palette`, `frames`).

**Banco de dados:** a migração `0003_english_schema` renomeia tabelas, colunas, restrições e índices para o inglês (`project`, `layer`, `frame`, `cell`, `revision`, `palette`, `palette_color`) sem copiar nem perder dados. Ao atualizar, rode `python manage.py migrate` (com Docker, as migrações rodam sozinhas ao subir). Versões antigas guardadas no formato 1 são convertidas quando restauradas.

**Variáveis de ambiente:** sete variáveis ganharam nomes em inglês: `CRIVO_TAMANHO_MAXIMO_MB` → `CRIVO_MAX_UPLOAD_MB`, `CRIVO_HSTS_SEGUNDOS` → `CRIVO_HSTS_SECONDS`, `CRIVO_HSTS_SUBDOMINIOS` → `CRIVO_HSTS_SUBDOMAINS`, `CRIVO_REDIRECIONAR_HTTPS` → `CRIVO_HTTPS_REDIRECT`, `CRIVO_MAX_REVISOES` → `CRIVO_MAX_REVISIONS`, `CRIVO_LIMITE_ESCRITAS` → `CRIVO_WRITE_LIMIT` e `CRIVO_PROXY_CONFIAVEL` → `CRIVO_TRUSTED_PROXY`. Os nomes antigos ainda são lidos quando o novo não está definido, mas estão obsoletos: troque-os no seu `.env`. As demais variáveis não mudaram.

**Pastas e arquivos:** `ferramentas/java` → `tools/java`, `exemplos` → `examples` (`heart.crivo`, `game-boy-slime.crivo` e `potion.crivo`, já no formato 2), `iniciar.cmd` e `iniciar.sh` → `start.cmd` e `start.sh`, `editor/static/editor/js/nucleo` → `js/core`, e os scripts `servir.js`, `gerar-portatil.js`, `gerar-desktop.js` e `criar-env.ps1` → `serve.js`, `build-portable.js`, `build-desktop.js` e `create-env.ps1`. Os módulos do editor e do servidor também têm nomes em inglês.

**Scripts do npm:** `npm run servir` → `npm run serve`, `npm run portatil` → `npm run portable` (o `npm run desktop` não mudou) e a opção `--verificar` → `--check`.

**Ferramenta em Java:** comandos `info`, `palette`, `png`, `sheet`, `matrix` e `check`, com as opções `--frame`, `--scale`, `--layout` (`horizontal`, `vertical` ou `grid`), `--columns`, `--spacing`, `--mode` e `--class`. Os comandos e as opções em português (`paleta`, `folha`, `matriz`, `verificar`, `--quadro`, `--escala`, `--disposicao`, `--colunas`, `--espaco`, `--modo`, `--classe`, `todos`, `grade`) continuam funcionando como apelidos. A ajuda e as mensagens seguem em português.

**Dados do editor no navegador:** na primeira abertura da 2.0.0, os projetos e o rascunho guardados no IndexedDB e as preferências e paletas do `localStorage` são migrados sozinhos para os nomes novos, sem perder nada. No app desktop, os dados continuam em `%LOCALAPPDATA%\Crivo`.

**App desktop:** a ponte entre o Go e a página foi renomeada (`window.crivoDesktop`, com `toggleFullscreen()` e `quit()`); o arquivo que registra o atalho do menu Iniciar passa a ser `shortcut.txt` (o `atalho.txt` antigo ainda é lido). Para quem só usa o Crivo, nada muda.

**Testes:** 142 no total: 41 do núcleo do editor, 24 ponta a ponta (incluindo a migração dos dados do navegador da 1.x), 52 da API (incluindo a migração do banco e os arquivos da versão 1) e 25 da ferramenta em Java.

**Documentação:** README, manual técnico e PDF de banco de dados atualizados com os nomes novos.

## 1.2.0 — 23/10/2026

**Três maneiras de rodar:** app desktop para Windows (`Crivo.exe`), servidor local com backend (Django e banco de dados) e arquivo único no navegador (`Crivo.html`). O editor é o mesmo nas três, e os arquivos `.crivo` passam de uma para outra.

**App desktop:** o `Crivo.exe` (cerca de 3 MB, sem instalação) abre o Crivo numa janela própria do Windows 10 e 11, já maximizada. **F11** alterna a tela cheia e **Alt+F4** (ou **Arquivo → Sair do Crivo**) fecha gravando o rascunho antes. Projetos e paletas ficam em `%LOCALAPPDATA%\Crivo`. Na primeira abertura, cria um atalho no menu Iniciar, para o Crivo aparecer na pesquisa do Windows. O ícone é o logo do projeto. Feito em Go com o Microsoft Edge WebView2, que já vem no Windows; roda sem permissão de administrador e sem abrir portas de rede. Gerado por `npm run desktop`, com build reproduzível conferido no CI.

**Arquivo único:** o `Crivo.html` traz o editor inteiro num só arquivo, que abre com dois cliques direto da pasta, sem servidor local, sem backend e sem internet, com Content-Security-Policy própria. Gerado por `npm run portatil` (`scripts/gerar-portatil.js`, sem bibliotecas).

**Editor:** aberto do disco, não tenta procurar a API; no app desktop, ganha **Exibir → Tela cheia**, **Arquivo → Sair do Crivo** e o rótulo **Desktop (este computador)** na barra de status.

**Testes:** 21 testes ponta a ponta (10 com o servidor e 11 no `Crivo.html`, incluindo a integração com o app desktop), 111 no total. O CI confere se o `Crivo.html` e o `Crivo.exe` estão em dia com o código e roda o `go vet`.

**Documentação:** README e manual em PDF mostram as três maneiras de rodar e explicam o app desktop.

## 1.1.0 — 23/10/2026

**Ferramentas novas:** seleção retangular (S), mover pixels (V, com setas), pontilhado com padrão de Bayer (D), degradê pontilhado linear e radial (U) e clarear e escurecer pela rampa da paleta ou pela luminosidade OKLCH (Q).

**Opções novas:** pixel perfect no lápis, pincel de até 32 px, linha forte da grade a cada 4, 8, 16 ou 32 pixels e modo ladrilho (T).

**Comandos novos:** copiar, recortar, colar, apagar seleção, selecionar tudo e desmarcar; espelhar só a seleção (Shift+H e Shift+V); recortar para a seleção, aparar bordas transparentes, deslocar meia matriz (Shift+T), contorno de 4 ou 8 vizinhos, converter para a paleta atual, substituir a cor primária pela secundária em todos os quadros, inverter cores e tons de cinza.

**Exportação:** GIF animado (Ctrl+Shift+G) com transparência, duração de cada quadro e repetição, por um codificador LZW próprio.

**API:** rota `/api/v1/projetos/{id}/png` e formatos `c` e `java` na exportação de dados.

**Segurança:** Content-Security-Policy e demais cabeçalhos de proteção, HSTS com HTTPS, limite de escritas por IP (`CRIVO_LIMITE_ESCRITAS`), recusa de iniciar em produção com chave secreta fraca, JSON aninhado e corpo grande tratados sem erro 500 e escape do rótulo dos ícones.

**Exportação Java:** sprites grandes geram uma classe compacta que compila (a matriz vai em texto, lida ao carregar a classe), no editor, na API e na linha de comando; o arquivo baixado tem o nome da classe. Em C, índices passam a `int32_t` com mais de 32 767 cores.

**Robustez:** colagem flutuante (mover não fura nem arrasta o fundo), atalhos bloqueados durante gestos do mouse, degradê não pinta com um clique, preferências do navegador validadas e limite de escritas contado depois do CSRF e com suporte a proxy confiável (`CRIVO_PROXY_CONFIAVEL`).

**Testes:** 100 testes (40 JavaScript, 39 Django, 11 Java e 10 ponta a ponta com Playwright), Ruff e Bandit no CI.

## 1.0.0

Primeira versão.
