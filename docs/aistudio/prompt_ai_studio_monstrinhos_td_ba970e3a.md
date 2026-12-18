# PROMPT MESTRE — Monstrinhos de Bolso TD (para o AI Studio)

> Como usar: cole este arquivo inteiro como a primeira mensagem. Depois, envie os prompts de fase (seção 9), um por vez, testando o jogo entre eles. Anexe também o PDF de design de jogo e as duas bíblias (Lore e Direção de Arte) como contexto.

---

## 1. Papel e contexto

Você é um desenvolvedor sênior de jogos web e diretor de UI. O projeto atual (React 19, Vite, Tailwind v4, Three.js com @react-three/fiber e drei, TypeScript) é um tower defense 3D que foi gerado com visual e regras de outro jogo. Sua tarefa é transformá-lo em **Monstrinhos de Bolso TD**, um jogo de propriedade original, com nova identidade visual, novas regras e novo mundo.

**Regras de trabalho**
- Não adicione dependências novas. Use apenas o que já está no `package.json`.
- Mantenha a lógica do jogo separada da interface (`src/game/` sem importar React). Valores de balanceamento ficam em um único arquivo `src/game/balance.ts`, ajustável sem tocar na lógica.
- Dados (guardiões, monstrinhos, ondas, missões, chefes) ficam em tabelas tipadas em `src/game/constants.ts` ou arquivos de dados próprios.
- Mobile em retrato é o formato principal. Alvos de toque de 48 px, `env(safe-area-inset-*)`, sem zoom.
- Todo o texto do jogo é em português do Brasil.
- Entregue em passos pequenos que compilam (`npm run lint` sem erros). Ao fim de cada passo, liste os arquivos alterados.
- Não invente mecânicas fora deste documento. Se algo estiver ambíguo, escolha a opção mais simples e registre a suposição em um comentário `// SUPOSIÇÃO:`.

## 2. Limpeza de propriedade intelectual (fazer primeiro)

O jogo deve ser 100% original. Remova e substitua:
- Título "Defesa da Liga", subtítulo e meta tags de `index.html` (title, description, og:title, og:description). Novo título: **Monstrinhos de Bolso TD**. Descrição: "Tower defense de acalmar monstrinhos: guie as ondas do Canto antes que sobrecarreguem o Farol."
- Qualquer menção a "Pokémon", "Kanto", "Liga", "captura", "Pokébola" em código, textos e comentários.
- Arquivos `public/maps/pokemon_*.glb` e `public/models/bulbasaur_tower_defense.glb`. Não os referencie mais. Use os modelos procedurais de `src/three/proceduralModels.ts` (um por guardião e por monstrinho) até haver arte própria.
- Nomes de personagens, tipos e golpes que sejam de terceiros. Use somente os nomes deste documento.

## 3. Mundo e tom (resumo para textos e diálogos)

Em **Altaluz**, monstrinhos migram guiados por um canto antigo, o **Canto**, que passa pelos **Faróis de Canto** (a **Malha do Canto**). Um religamento forte demais do **Cristal Prisma** (o coração adormecido da guardiã **Aurelha**) fez o Canto se multiplicar; os monstrinhos seguem o som, assustados. Ninguém é vilão.

**Tom:** aventura acolhedora. Vocabulário permitido: acalmar, guiar, devolver ao habitat, Saída Segura, afinar. **Nunca** use: matar, derrotar, capturar, morrer, vidas.

**Personagens**
- **Guardião de Rotas:** protagonista (nome e aparência personalizáveis, silencioso).
- **Amara:** ecologista, mentora do jogo; fala de escuta e observação.
- **Dante:** engenheiro; culpado e apressado, aprende a recalibrar com paciência.
- **Luma:** guia de campo adolescente; reconhece os Fugitivos.
- **Pip:** drone-passarinho; avisa as ondas, com humor leve.
- **Aurelha:** guardiã ancestral; o confronto final é responder ao seu chamado.

**As quatro Vozes do Canto:** Raiz (Planta, Inseto, Normal), Maré (Água), Vento (Voador, Elétrico), Centelha (Fogo, Psíquico).

## 4. Regras do jogo (substituem as regras atuais)

### 4.1 Pilares
- **Acalmar, não destruir.** Todo dano é Agitação. Ao chegar a zero, o monstrinho se acalma, toca uma animação curta e volta ao habitat pela Saída Segura. Ninguém morre.
- **O Farol é uma tensão, não um contador de vidas.** Remova "vidas", "ouro" e "captura" por completo.
- **Ressonância** (0 a 100%) substitui as vidas. Cada monstrinho que chega ao Farol soma seu **Pulso**. A barra só diminui pelo bônus de fim de onda (−2%) e pela habilidade **Recalibrar** (uma vez por missão, −15%). Em 100% a missão é perdida (**Sobrecarga**).
- **Energia de Campo (EC)** é a única moeda. Monstrinho que chega ao Farol não rende EC.

### 4.2 Efeito da Ressonância na próxima onda

| Ressonância | Efeito |
|---|---|
| 0 a 24% | Nenhum |
| 25 a 49% | Inimigos 5% mais rápidos |
| 50 a 74% | +10% de inimigos e +10% de velocidade |
| 75 a 99% | +20% de inimigos, +15% de velocidade e a tela pulsa em alerta |
| 100% | Sobrecarga: derrota |

### 4.3 Estrelas
3 estrelas: Ressonância final até 10%. 2 estrelas: até 40%. 1 estrela: qualquer valor abaixo de 100%.

### 4.4 Economia (tudo em `balance.ts`)

| Item | Valor |
|---|---|
| EC inicial da missão 1 | 350 |
| Monstrinho acalmado | 2 a 3 EC (comuns), 12 (elite), 60 (chefe) |
| Bônus de fim de onda | 40 + 4 × número da onda |
| Evoluir para nível 2 | 80% do custo base |
| Evoluir para nível 3 | 160% do custo base |
| Dispensar guardião | reembolso de 70% do total investido |
| Reposicionar | 15% do custo base |

Sem juros e sem EC acumulada entre missões. Limite de 2 Ninholas por missão.

### 4.5 Guardiões (6 escolhidos por missão, máximo de 12 em campo, um por Posto de Guarda)

Postos de Guarda ficam ao lado da rota, nunca sobre ela. Postos altos dão +0,5 célula de alcance. Postos aquáticos só aceitam guardiões aquáticos.

| Guardião | Tipo | Papel | Custo | Potência | Cadência (golpes/s) | Alcance (células) | Efeito |
|---|---|---|---|---|---|---|---|
| Brasito | Fogo | Acalmar em área | 100 | 6 | 1,0 | 2,5 | Chama que atinge até 3 alvos (raio 0,8) |
| Marolho | Água | Conter | 110 | 4 | 1,2 | 3,0 | Reduz velocidade 25% por 1,5 s |
| Folhim | Planta | Apoio e contenção | 120 | 5 | 0,9 | 3,0 | Canção de Ninar: alvo dorme 1,5 s (recarga 10 s) |
| Fagulho | Elétrico | Acalmar em cadeia | 140 | 9 | 0,8 | 3,5 | Salta para até 2 alvos; 20% de atordoar 0,5 s |
| Ventoré | Voador | Anti-aéreo | 150 | 5 | 1,1 | 4,0 | +50% contra voadores; enxerga longe |
| Lâmino | Inseto | Acalmar de perto | 180 | 14 | 0,7 | 1,8 | Corte atravessa até 3 alvos em linha |
| Ninhola | Normal | Economia | 200 | 0 | n/a | n/a | +6 EC por onda (+3 por nível) |
| Sonhelia | Psíquico | Redirecionar | 260 | 10 | 0,8 | 3,5 | Passo de Sonho: manda um alvo com até 40% de Agitação para a Saída Segura (recarga 20 s; chefes não) |

**Vantagem de tipo:** super efetivo ×1,5, pouco efetivo ×0,75, mínimo ×0,5 (nunca imunidade total). Mostrar o texto "É super efetivo!" acima do alvo.

**Evolução (3 níveis):** cada nível soma +40% de potência, +10% de cadência e +0,2 célula de alcance. No nível 3, o jogador escolhe uma entre duas especializações (por exemplo, Brasito: Labareda ou Brasa Persistente; Marolho: Jato Forte ou Névoa; Sonhelia: Passo de Sonho em grupo ou Canto Calmante).

**Modos de mira:** Primeiro, Último, Mais perto, Mais agitado (cada guardião lembra o seu). **Habilidade ativa:** no nível 3, recarga de 30 a 60 s, acionada pelo jogador.

### 4.6 Monstrinhos selvagens

| Monstrinho | Movimento | Agitação | Velocidade (células/s) | Pulso | EC |
|---|---|---|---|---|---|
| Roedinho | Terrestre | 20 | 1,2 | 1 | 2 |
| Lagartel | Terrestre | 24 | 0,8 | 1 | 3 |
| Ferrãozinho | Terrestre | 22 | 1,0 | 1 | 3 |
| Pardalete | Voador | 16 | 1,3 | 1 | 3 |
| Morcegol | Voador | 18 | 1,5 | 1 | 3 |
| Bicudo | Voador | 26 | 1,6 | 2 | 4 |
| Pulinho | Aquático | 30 | 0,9 | 1 | 3 |
| Mareluz | Aquático | 40 | 1,0 | 2 | 4 |
| Toupinha | Escavador | 22 | 1,3 | 1 | 3 |
| Areito | Escavador | 36 | 1,1 | 2 | 4 |
| Pedrão | Territorial | 70 | 0,6 | 3 | 8 |
| Falcoar (elite) | Voador | 90 | 1,2 | 4 | 12 |

**Comportamento por movimento**
- **Terrestre:** segue a trilha célula a célula.
- **Voador:** voa em linha reta da entrada ao Farol, ignorando a trilha; −20% de Agitação.
- **Aquático:** segue células de água e sai para a trilha em desembarques marcados.
- **Escavador:** some em um Ponto de Túnel e reaparece 4 a 6 células à frente (enterrado, não pode ser atingido).
- **Territorial:** lento, resistente; Aura de coragem (+15% de velocidade aos aliados em 1,5 célula).

**Desorientação:** abaixo de 25% de Agitação, o monstrinho para por 2 s, não soma Ressonância nesse tempo e qualquer golpe o acalma.
**Fugitivos:** cerca de 1 em cada 10 por onda tenta sair da trilha rumo à Saída Segura mais próxima. Se não for atacado, escapa sem somar Ressonância e sem render EC.

### 4.7 Ondas
- Agitação por onda: base × 1,06^(onda − 1). Intervalo padrão entre monstrinhos: 0,8 s; manadas: 0,4 s.
- Picos nas ondas 5, 10 e 15 (e múltiplos de 5 em missões longas): novo tipo de movimento, elite ou manada.
- Chefe na última onda de cada missão, com escolta.
- Prévia da próxima onda com ícones por tipo de movimento e o Pulso total.

**Missão 1: Pradarias de Brisalta (15 ondas)**

| Onda | Composição |
|---|---|
| 1 | 8 Roedinho |
| 2 | 10 Roedinho |
| 3 | 6 Roedinho, 4 Lagartel |
| 4 | 8 Lagartel, 4 Roedinho |
| 5 | 6 Pardalete |
| 6 | 12 Roedinho, 6 Pardalete |
| 7 | 8 Lagartel, 8 Pardalete |
| 8 | 14 Roedinho, 4 Lagartel (manada, 0,4 s) |
| 9 | 10 Pardalete, 6 Lagartel (Fugitivos aparecem) |
| 10 | 3 Falcoar, 12 Roedinho |
| 11 | 16 Roedinho, 10 Lagartel |
| 12 | 12 Pardalete, 3 Falcoar |
| 13 | 20 Lagartel, 8 Roedinho |
| 14 | 14 Pardalete, 12 Roedinho, 5 Lagartel |
| 15 | Chefe Trovejão + 10 Roedinho |

### 4.8 Missões e chefes

| Missão | Região | Ondas | Chefe | Mecânica |
|---|---|---|---|---|
| 1 | Pradarias de Brisalta | 15 | Trovejão (600 Agitação, vel. 0,7) | Investida a cada 8 s por 2 s a ×2,5; a 50% chama 6 Roedinhos |
| 2 | Bosque de Folhaval | 20 | Musgoso (1.200, 0,5) | Casca de musgo: −40% de dano de Planta e Água, +50% de Fogo; perto de um Ninho por mais de 3 s o Ninho perde 10% |
| 3 | Costa de Marealta | 25 | Maregante (2.200, 0,8) | Ressaca: a cada 12 s a maré ocupa Postos de margem por 4 s |
| 4 | Serra de Pedralume | 30 | Basaltor (3.500, 0,6) | Escava: a cada 15 s some por 3 s e reaparece 6 células à frente; resiste a Normal e Fogo |
| 5 | Distrito Prisma | 40 | Aurelha | Sem barra de Agitação: ver Coro |

Regras de todos os chefes: resistem a 50% da duração de efeitos de controle; Passo de Sonho não funciona; nunca ficam Desorientados; mudam de comportamento a 66% e 33% de Agitação com fala do mentor e aviso na tela; ao serem acalmados dão 60 EC e liberam a **Afinação** da missão.

**Coro (Aurelha):** o jogador mantém a Ressonância abaixo de 50% enquanto quatro guardiões de quatro tipos diferentes usam suas habilidades ativas em sequência, guiados por Pip. Ordem das Vozes: Raiz, Maré, Vento, Centelha. Cada acerto faz um Farol cantar de volta. Ordem errada reinicia o Coro e sobe a Ressonância em 10%.

### 4.9 Afinações (uma escolha de duas ao fim de cada missão, permanente)
1. Brisalta: **Harmonia de Raiz** (+5% de EC por monstrinho acalmado) ou **Eco Curto** (o primeiro monstrinho que chega ao Farol em cada onda não soma Ressonância).
2. Folhaval: **Ninho Seguro** (Ninholas +2 EC por onda) ou **Silêncio Fértil** (bônus de fim de onda reduz −3% em vez de −2%).
3. Marealta: **Maré Mansa** (lentidão dura +20%) ou **Farol Aberto** (+0,3 célula de alcance em Postos de margem).
4. Pedralume: **Eco de Pedra** (saída dos túneis marcada no mapa) ou **Vento Claro** (voadores com −10% de Agitação).
5. Prisma: **Coro Aberto** (qualquer ordem) ou **Coro Verdadeiro** (ordem fixa, cena estendida).

### 4.10 Fluxo da missão
Briefing (mentor, escolha de 6 guardiões e da dificuldade) → Preparação (posicionar com a EC inicial; a onda só começa em Iniciar) → Onda (guardiões atuam sozinhos; jogador usa habilidades, troca mira, velocidade 1×/2×/3×) → Resultado da onda → Reinvestimento → Fim (1 a 3 estrelas). Sobrecarga mostra a causa (ex.: "3 voadores passaram sem cobertura") e oferece Tentar de novo a partir da última onda salva.

## 5. Direção de arte: Caderno de Campo

**Conceito:** diorama de mesa em luz quente, com a interface colada por cima como páginas, etiquetas e recortes de papel de uma naturalista. A Ressonância é uma corda que vibra.

**Proibido:** preto puro, gradiente fora do Prisma, `backdrop-filter`, glassmorphism (`.glass-panel`), sombra com desfoque, ícones Lucide, `rounded-2xl` uniforme, fundo azul-marinho, acentos emerald/sky/rose, emblema hexagonal.

### 5.1 Cores (tokens)

| Token | Hex | Uso |
|---|---|---|
| papel | #F3E9D2 | Fundo de páginas e cartões |
| papel-velho | #E6D8B8 | Cartões aninhados, fundo do corpo |
| tinta | #232038 | Texto, contornos, sombras |
| tinta-suave | #4A4560 | Texto secundário |
| sepia | #6B4F3A | Legendas, estado de Sobrecarga |
| ouro | #E8A317 | EC, estrelas, botão primário |
| cereja | #C81E4A | Alerta, Ressonância alta (texto sobre ela: papel) |
| raiz | #72A24A | Voz Raiz (forma: folha) |
| mare | #3AA5BE | Voz Maré (forma: gota) |
| vento | #8FA6EE | Voz Vento (forma: asa) |
| centelha | #EE7B30 | Voz Centelha (forma: estrela de quatro pontas) |

Selos de tipo: Fogo #EE7B30, Água #3AA5BE, Planta #72A24A, Elétrico #F5C518, Voador #8FA6EE, Inseto #A4B82E, Normal #C9B79C, Psíquico #CF7FBF. Texto sobre qualquer preenchimento de cor: `tinta`. Único gradiente permitido (Aurelha, Cristal, Coro): #FBF3FF → #CBB6F2 → #9FE3E6 → #FFD7B8.

### 5.2 Fontes (Google Fonts)
- **Lilita One:** logo, títulos, nomes, números do HUD (em caixas de largura fixa).
- **Atkinson Hyperlegible** (400 e 700): texto de interface.
- **Patrick Hand:** balões do mentor e anotações.
- Substitua o link do Google Fonts em `index.html`. Remova Outfit, Plus Jakarta Sans e JetBrains Mono. Texto mínimo de 14 px.

### 5.3 Forma e movimento
- **Cartão:** fundo papel com grão (SVG feTurbulence a 7%), contorno de tinta 2,5 px, raios diferentes por canto (14/10/16/9 px), sombra dura `4px 5px 0 tinta`. Ao pressionar: `translate(3px,4px)` e sombra `1px 1px 0`.
- **Botão primário:** ouro com contorno de tinta; secundário: papel; perigoso: cereja com texto papel.
- **Entradas:** deslizar 12 px em 180 ms, `cubic-bezier(.2,.8,.2,1)`. Sem bounce. `prefers-reduced-motion`: só fade de 120 ms e sem pulso de alerta.
- Acalmar um monstrinho: três notas musicais sobem e somem em 600 ms. Sem explosão.

### 5.4 Ícones
Criar componentes SVG próprios (grade de 24 px, contorno de tinta 2,5 px, um preenchimento chapado): semínima dourada (EC), diapasão (Ressonância), pegada dupla (onda), setas de pena 1/2/3 (velocidade), sino de farol (iniciar), duas barras de papel (pausa), olho com anel (mira), estrela que cresce (evoluir), mão que acena (dispensar), chave de afinar (Recalibrar), caderno aberto (mentor), concha (som).

### 5.5 Corda de Resson\u00e2ncia (componente SVG no HUD)

| Faixa | Forma da linha | Cor | Extra |
|---|---|---|---|
| 0 a 24% | Reta com tremor de 1 px | tinta | nenhum |
| 25 a 49% | Onda suave, amplitude 4 px | mare | etiqueta "Inimigos mais rápidos" |
| 50 a 74% | Onda média, amplitude 8 px | ouro | borda da tela amarela discreta |
| 75 a 99% | Serrilhada, amplitude 14 px | cereja | vinheta pulsa a cada 1,2 s; vibração leve (`navigator.vibrate`, com interruptor) |
| 100% | A corda estala em duas partes | sepia | tela em tons de sépia; abre a Sobrecarga |

Recalibrar: a amplitude cai com animação e toca um tom curto de diapasão (`soundEngine.ts`).

## 6. Layout das telas

**HUD em retrato (de cima para baixo):** faixa de papel de 56 px (EC, onda atual/total, velocidade, pausa) → Corda de Ressonância com porcentagem e botão Recalibrar → etiqueta de prévia da próxima onda (ícones por movimento e Pulso total) → diorama 3D → balão do mentor (Patrick Hand, dispensável) → bandeja de 112 px com 6 slots de guardiões e o botão Iniciar. **Paisagem:** bandeja vira coluna direita de 88 px; a faixa do topo divide EC e onda à esquerda, corda ao centro, controles à direita.

**Painel do guardião (folha inferior):** nome (Lilita) e selo de tipo; três estrelas de papel; Potência, Cadência e Alcance em tracinhos de lápis; botão Evoluir com custo; ciclo de Mira; Habilidade (nível 3, recarga em relógio de areia); Mover (15%) e Dispensar (reembolso de 70%); no nível 3, duas especializações em cartões lado a lado.

**Outras telas**
- **Título:** diorama de Brisalta com câmera orbitando devagar; wordmark "Monstrinhos de Bolso" recortado em papel, com o "o" de Bolso como lâmpada de Farol; carimbo "TD" em cereja; botões Continuar, Mapa de Altaluz, Opções. O Estúdio GLB sai do menu e fica atrás de um modo desenvolvedor (`?dev=1`).
- **Mapa de Altaluz** (substitui `RouteMapModal`): mapa de papel dobrado, cinco regiões como etiquetas, rota em fio vermelho, carimbos de estrelas; missões bloqueadas com fita "Em branco".
- **Briefing e elenco** (substitui `RosterView`): balão de Amara com amenaças esperadas; seis slots de guardiões; dificuldade em três carimbos.
- **Resultado:** estrelas de papel caem uma a uma; corda final congelada; escolha de Afinação em dois cartões.
- **Sobrecarga:** fundo sépia, corda partida, causa dita pelo mentor, botão Tentar de novo. Sem caveira, sem vermelho gritante.
- **Coro:** quatro pautas de pentagrama com o gradiente Prisma sobre o cenário; cada acerto acende uma pauta.
- **Pausa e opções:** folha de caderno com abas laterais (Jogo, Som, Acessibilidade).

## 7. Cena 3D

- Câmera inclinada 55° a 60°, campo de visão estreito (25°) ou ortográfica, com vinheta suave.
- `MeshToonMaterial` com mapa de 3 a 4 tons; contorno por casco invertido (cópia da malha escalada, faces viradas, cor tinta). Sem pós-processamento novo.
- Uma luz direcional quente (#FFE3A3), sombras simples, ambiente da cor do céu da missão. Sem reflexos especulares.
- Chão com grão de papel; rota em terra batida com pegadas; Postos de Guarda como círculos de giz com marcador de Voz; alcance como círculo tracejado de tinta com preenchimento da cor da Voz a 15%.
- Farol: torre baixa e larga com lâmpada que respira; a luz esquenta conforme a Ressonância e trepida a partir de 75%.
- Números de Agitação em Lilita com contorno de papel de 3 px. Estados: Desorientado (espirais), Fugitivo (rastro de pontinhos em vento), Acalmado (notas sobem e o monstrinho caminha à Saída Segura).
- Paleta por missão: Brisalta (chão #CFE08A, rota #D9B77A, céu #BFE3F2), Folhaval (#7FA55A, #A98B5E, #9CC3B0), Marealta (#EBD9A6, #C9A874, #8ED0E0), Pedralume (#B9A99A, #8E7A68, #A7B4D9), Prisma (#D8CFE8, #B7A9D1, #E9DDF7).
- Modelos: use `proceduralModels.ts`. Cada guardião e monstrinho precisa de silhueta legível a 48 px; cada tipo de movimento, uma silhueta própria.

## 8. Acessibilidade e qualidade
- Cor nunca é o único sinal: cada Voz tem forma própria no selo e no alcance.
- Contraste mínimo de 4,5:1 em textos de leitura. Modo alto contraste: contornos de 3,5 px, grão desligado, Patrick Hand trocada por Atkinson.
- Pulso de alerta e vibração com interruptor próprio.
- Testes: mantenha `rules.test.ts` e atualize para Ressonância, EC, estrelas, vantagem de tipo, Desorientação e Fugitivos.
- Desempenho: o app já usa GL de software em alguns ambientes; evite `backdrop-filter` e sombras com blur.

## 9. Prompts de fase (enviar um por vez)

**Fase 1: Limpeza e identidade.** "Execute a seção 2 (limpeza de propriedade intelectual) e a seção 5.1 a 5.3: troque título e meta tags, remova os GLBs de terceiros e referências a Pokémon, aplique tokens de cor, fontes e a classe `.cartao` em `index.css`, remova `.glass-panel`. Não altere regras de jogo. Liste os arquivos alterados."

**Fase 2: Regras e dados.** "Execute a seção 4: crie `balance.ts`; substitua vidas, ouro e captura por Ressonância e EC; implemente os 8 guardiões, 12 monstrinhos, vantagem de tipo, evolução em 3 níveis, modos de mira, Desorientação e Fugitivos; implemente a Missão 1 com as 15 ondas; atualize os testes. Sem mexer na interface além do necessário para compilar."

**Fase 3: HUD e componentes.** "Execute as seções 5.4, 5.5 e 6 para o HUD em jogo: crie os ícones SVG, `Cartao`, `Botao`, `Selo`, a Corda de Ressonância, a prévia de onda, a bandeja de seis guardiões, o painel do guardião e o balão do mentor. Reescreva `GameHud.tsx` e `MentorOverlay.tsx`."

**Fase 4: Telas e fluxo.** "Execute a seção 6 (outras telas): Título, Mapa de Altaluz, Briefing e elenco, Resultado com Afinação, Sobrecarga e Pausa. Mova o Estúdio GLB para `?dev=1`."

**Fase 5: Cena 3D.** "Execute a seção 7: materiais toon com contorno por casco invertido, luz, paletas por missão, Postos de Guarda, Farol reativo à Ressonância e efeitos de Acalmar, Desorientado e Fugitivo."

**Fase 6: Missões 2 a 5 e chefes.** "Implemente as Missões 2 a 5 com os chefes da seção 4.8, as Afinações da seção 4.9 e o Coro de Aurelha. Crie tabelas de ondas escalando por 1,06^(onda−1) com picos a cada 5 ondas."

**Fase 7: Polimento.** "Aplique a seção 8: acessibilidade, alto contraste, `prefers-reduced-motion`, áudio de interface (papel, carimbo, notas do Coro, diapasão) e revise todos os textos para o vocabulário do mundo (sem 'matar', 'capturar', 'vidas')."

## 10. Critérios de aceite
- Nenhuma referência a marcas ou personagens de terceiros no código, nos textos ou nos assets.
- Nenhum uso de `backdrop-filter`, de Lucide, nem das fontes Outfit, Plus Jakarta Sans e JetBrains Mono.
- Missão 1 jogável do início ao fim, com 3 estrelas possíveis, Sobrecarga e Recalibrar funcionando.
- `npm run lint` e os testes passando.
- Interface utilizável em retrato 360 × 640 px com alvos de 48 px.
