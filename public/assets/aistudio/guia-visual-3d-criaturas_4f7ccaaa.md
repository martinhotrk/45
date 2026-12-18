# Guia visual 3D e animação das criaturas

> Documento de planejamento, feito por leitura do projeto. Nada aqui foi implementado ou testado. Quem implementa é o Google AI Studio. Este guia complementa o `plano-substituicao-pokemon.md` e, no visual das criaturas, **substitui** a instrução de "placeholders geométricos simples" da seção 8 daquele plano.

## 1. Objetivo

Hoje as criaturas parecem feitas de blocos. Queremos que o AI Studio **crie, por código**, criaturas 3D com aparência estilizada e simpática (estilo "brinquedo de vinil" ou "massinha") e **movimentos com personalidade**, sem baixar modelos externos.

Expectativa honesta: modelos feitos por código chegam a um visual de brinquedo estilizado bem agradável. Não chegam à qualidade de um modelo esculpido no Blender. Se o resultado ainda não for suficiente, o caminho seguinte é encomendar ou criar modelos próprios, ou aprovar assets externos com licença verificada.

## 2. Como é hoje (inventário por leitura)

| Item | Situação |
|---|---|
| Construção | 3 a 12 peças por modelo em `three/models/heroModels.ts`, `enemyModels.ts` e `bipedModels.ts` |
| Formas | 22 esferas, 18 caixas, 15 cones, 10 cilindros, 4 toros, 4 octaedros, 2 dodecaedros, 2 cápsulas |
| Material | `MeshStandardMaterial`, definido em `modelUtils.ts` (`mat`) |
| Esqueleto | Grupos nomeados: corpo, cabeça, costas/bulbo, braço de arma, pernas e `SpawnPoint` |
| Animação | `three/models/rigAnimations.ts`: ondas senoidais genéricas, iguais para todas as criaturas |
| Estados | `Idle`, `Walk`, `Attack_Basic`, `Attack_Special`, `Evolve_Up`, `Faint` |
| Uso | `components/three/UnitModel3D.tsx` escolhe entre modelo GLB (com clips) e modelo procedural |

Causa do visual quadrado: caixas e cones em excesso, material liso sem contorno, e um único conjunto de movimentos para todos.

## 3. O que deve permanecer

- Mapas, caminhos, fases, ondas e progressão: **intocados** (regra do plano).
- A lógica de combate, os atributos e as habilidades já definidos.
- O caminho de modelos GLB do Estúdio, e os modelos salvos pelo jogador.
- O nó `SpawnPoint` de cada modelo e a orientação (frente em +Z, pés em Y = 0).
- Os nomes dos estados de animação.

## 4. Requisitos visuais

1. **Sem caixas no corpo.** `BoxGeometry` não pode ser usada em corpo, cabeça, membros, orelhas ou caudas. Só em detalhes que sejam realmente retos (por exemplo, um tambor ou uma lanterna).
2. **Formas orgânicas:** esferas e cápsulas com escala não uniforme (achatadas, alongadas), `LatheGeometry` para corpos arredondados, `TubeGeometry` para caudas e cipós, `ExtrudeGeometry` com chanfro para formas planas (folhas, asas, orelhas).
3. **Normais suaves** e segmentos suficientes para curvas sem facetas visíveis.
4. **Estilo "cartoon" unificado:** `MeshToonMaterial` com mapa de gradiente de 3 degraus e **contorno** por casca invertida (cópia com `BackSide`, levemente maior, cor escura). Uma única paleta por criatura: cor base, cor de sombra, cor de destaque e uma cor de brilho para os detalhes mágicos.
5. **Rosto expressivo:** olhos grandes com pupila e reflexo, que piscam; boca ou focinho simples; expressão diferente em ataque, dano e desmaio (olhos fechados ou em X).
6. **Silhueta própria:** cada criatura precisa ser identificada só pela silhueta e pela cor, vista de cima e em tamanho pequeno (a câmera é elevada). Duas criaturas não podem ter a mesma forma-base.
7. **Proporção "fofa":** cabeça grande em relação ao corpo, membros curtos, formas arredondadas. Inimigos podem ser mais pontudos, para se distinguirem dos aliados.
8. **Originalidade:** nenhuma criatura pode lembrar personagens de franquias existentes. Antes de fechar cada uma, o AI Studio compara a silhueta e a cor com a lista de espécies antigas do projeto (seção 2.1 do plano) e descarta semelhanças.
9. **Estrelas:** a evolução por estrelas continua mudando a escala; pode somar um detalhe visual por nível (coroa de luz, cor mais viva), sem trocar o modelo.

## 5. Requisitos de animação

A animação genérica atual vira um **sistema por criatura**. Cada criatura define peças nomeadas (por exemplo `ear_L`, `ear_R`, `tail_1…n`, `eye_L`, `eye_R`, `accessory`) e um perfil de movimento. Todas usam os mesmos princípios:

- **Antecipação:** recuo antes do golpe.
- **Squash e stretch:** achata ao pousar, estica ao golpear, preservando o volume.
- **Seguimento e sobreposição:** cauda, orelhas e acessórios atrasam em relação ao corpo, em cadeia de segmentos.
- **Easing:** curvas de suavização (por exemplo, `easeOutBack`, mola amortecida), nunca senoides puras.
- **Variação:** início de fase aleatório por unidade, para a tropa não se mexer em sincronia.

### 5.1 Estados

| Estado | Comportamento |
|---|---|
| `Idle` | Respiração em squash e stretch, piscar a intervalos irregulares, olhar ao redor, balanço de orelhas ou cauda |
| `Walk` (inimigos) | Passo com quique, inclinação para a frente, cauda e acessórios seguindo o corpo; ritmo ligado à velocidade do inimigo |
| `Attack_Basic` | Antecipação, golpe, recuperação; o projétil sai do `SpawnPoint` no instante do golpe; a duração acompanha a cadência da criatura (como o código já faz) |
| `Attack_Special` | Movimento exclusivo por habilidade (tabela 5.2), com brilho nos olhos e um efeito de partículas simples |
| `Evolve_Up` | Giro com salto, anel de luz, pop de escala e, ao fim, um pequeno brilho |
| `Faint` | Achatar, girar, encolher e sumir com partículas; olhos em X |

Reação ao dano (`HitReact`, um piscar branco curto) é **opcional**; só entra se o sistema atual tiver um ponto natural para isso, sem mudar regras.

### 5.2 Movimentos de ataque por classe e especial

Independem dos nomes e do mundo escolhidos, porque seguem as mecânicas já planejadas.

| Classe ou habilidade | Movimento |
|---|---|
| Ataque em Área (básico) | Arremesso em arco com as duas mãos, corpo girando |
| Atirador (básico) | Postura firme, recuo curto, cabeça acompanhando o alvo |
| Caçador de Pesados (básico) | Investida curta para a frente e pancada |
| Suporte de Campo (básico) | Gesto de abraço ou sopro, sem recuar |
| Rede, controle por zona | Bate o pé ou as mãos no chão; a zona aparece em onda |
| Marca com faíscas | Soltar pó ou luzes, que sobem e depois pousam nos alvos |
| Empurrão sonoro | Inspira e solta uma onda circular visível |
| Disparo de longe | Pula para trás, abre as asas ou os braços e dispara |
| Quebra de armadura | Quatro batidas rápidas e uma final, mais forte |
| Foco em alvo único | Concentra, brilha crescendo e libera um feixe |
| Reforço aos aliados | Gira e solta um sopro que passa por cima do time |
| Zona de vulnerabilidade | Ergue os braços e a névoa se espalha em disco |

### 5.3 Inimigos

| Tipo | Movimento |
|---|---|
| scout | Corrida rápida e nervosa, pernas curtas e passos miúdos |
| wisp | Flutuação ondulada, cauda de fumaça em cadeia |
| armored | Passos pesados, com leve tremor da câmera de modelo (só no próprio modelo) |
| boss | Passos lentos e largos, pose de rugido e pancada ao chegar na base |

## 6. Estrutura técnica sugerida

- Um módulo de utilitários para formas (`makeBlob`, `makeCapsule`, `makeTubeChain`), materiais toon, contorno, olhos e cadeias de segmentos.
- Cada criatura é uma função que devolve o modelo e suas peças nomeadas; o perfil de movimento é um conjunto de pequenos parâmetros, mais as funções do especial.
- Geometrias e materiais **compartilhados** e em cache, para várias unidades iguais.
- O desempenho precisa ser medido: o ponto de partida é algo entre 2.000 e 4.000 triângulos por criatura, a ser ajustado conforme o número máximo de unidades em cena (o AI Studio mede no celular e em um desktop).
- Sombras e contorno com custo controlado; desligar o contorno em unidades pequenas ou distantes, se preciso.
- Pré-visualização: usar o Estúdio .GLB existente, se ele já mostrar os modelos procedurais; se não mostrar, criar um modo de desenvolvimento simples que lista as criaturas e executa cada estado. Esse modo não altera regras nem mapas.

## 7. Critérios de aceitação

- [ ] Nenhuma `BoxGeometry` em corpo, cabeça, membros, orelhas ou caudas.
- [ ] Todas as criaturas têm contorno, material toon, rosto com piscar e silhueta distinta.
- [ ] As 6 animações existem para cada criatura, e cada especial tem seu próprio movimento.
- [ ] O projétil sai do `SpawnPoint`, no instante do golpe.
- [ ] Capturas de tela de **cada criatura em cada estado**, e uma grade só com silhuetas em tamanho pequeno, entregues para aprovação.
- [ ] Medição de desempenho no celular e no desktop, com a pior onda das 50 fases.
- [ ] Nenhuma semelhança com espécies antigas do projeto ou de outras franquias, conferida e relatada.
- [ ] Mapas, caminhos, fases, ondas e progressão sem alteração (comparação de checksums e de composição das ondas, como no plano).
- [ ] Testes, typecheck e build executados, com o resultado real relatado.

## 8. Quando executar

**Faça em duas etapas.** Primeiro o plano de substituição (conteúdo, habilidades, inimigos, salvamento). Depois este guia, com as criaturas já definidas no código. Isso reduz risco e facilita aprovar o visual separadamente.

## 9. Prompt para o Google AI Studio

Anexe este documento e envie o texto abaixo.

```text
Você vai melhorar o visual 3D e as animações das criaturas deste projeto,
seguindo o arquivo anexado "guia-visual-3d-criaturas.md".

REGRA ABSOLUTA
Todos os mapas, caminhos, fases, ondas e sua progressão permanecem INTOCADOS.
Não apague, altere, regenere nem reorganize nada disso, e não mude dados de
ondas, inimigos por onda, composição, quantidade, ordem ou ritmo. Se algo
parecer exigir isso, pare e me pergunte.

ESCOPO
- Altere somente o visual e as animações de aliados, versões recrutáveis e
  inimigos: formas, materiais, contorno, rosto, esqueleto e movimentos.
- Não mude atributos, regras de combate, habilidades, economia nem interface
  fora do necessário para pré-visualizar.
- Crie tudo por código. Não baixe modelos nem adicione dependências.
- Preserve o carregamento de modelos GLB e os modelos salvos pelo jogador.
- Mantenha o nó "SpawnPoint", a orientação (frente em +Z, pés em Y = 0) e os
  nomes dos estados Idle, Walk, Attack_Basic, Attack_Special, Evolve_Up e Faint.
- Nenhuma criatura pode lembrar personagens de franquias existentes.

O QUE FAZER
1. Examine o código atual (heroModels, enemyModels, bipedModels, modelUtils,
   rigAnimations e UnitModel3D) e me diga o que encontrou antes de editar.
2. Implemente os requisitos das seções 4, 5 e 6 do guia.
3. Para cada criatura, entregue um relatório de decisões: formas usadas,
   paleta e movimentos por estado.
4. Meça o desempenho e ajuste os limites de triângulos.

ENTREGA
- Capturas de cada criatura em cada estado e a grade de silhuetas.
- Arquivos criados, alterados e removidos.
- Resultado real de testes, typecheck, build e medições, e o que não foi possível
  testar.
- Confirmação explícita de que mapas, caminhos, fases, ondas e progressão
  ficaram intocados.
```
