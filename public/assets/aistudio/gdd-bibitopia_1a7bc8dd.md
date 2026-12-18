# Bibitopia TD — Game Design Document (vivo)

> Guia de decisões de design. Documento de planejamento: nada aqui foi implementado. Os números da seção 4 foram lidos do código da versão atualizada do jogo. A seção 8 é um **rascunho para aprovação**.

## 1. Visão e pilares

Bibitopia TD é um tower defense 3D, pensado primeiro para celular, em que o jogador monta um time de guardiões que luta contra inimigos que avançam em direção ao Farol.

Os quatro pilares são o que o jogo tem de único:

1. **Captura em batalha:** inimigos enfraquecidos podem virar guardiões.
2. **Contratos do Pactário:** apostas de risco e recompensa antes de cada onda.
3. **Sinergias de equipe:** classes e facções que se combinam.
4. **Combate com os guardiões:** os inimigos atacam as unidades enquanto avançam, e as unidades podem cair e ser resgatadas.

### Teste do pilar
Todo guardião, inimigo, contrato ou capítulo novo precisa responder a uma pergunta: **qual pilar isto reforça, e como?** Se a resposta for "nenhum", a ideia não entra, ou espera.

## 2. Regras de conteúdo

### 2.1 Capítulo
- **Uma novidade principal por capítulo.** É o que o jogador aprende e o que ele lembra depois ("o capítulo dos curandeiros").
- O capítulo entrega um **pacote**: bioma, tema de ondas, inimigo, chefe, contrato, recompensas e, se for preciso, guardiões ou heróis.
- **Objetivo, não quantidade:** cada capítulo deve introduzir **pelo menos uma nova estratégia de equipe**. Pode exigir 1 guardião excelente, 3 menores ou 1 herói.
- Tudo que entra no capítulo serve à novidade principal. O que não serve, fica para outro capítulo.
- **Cada capítulo consolida os anteriores:** as ondas continuam usando, em menor peso, os inimigos e as ideias já ensinados. O jogo nunca "esquece" uma mecânica.
- Sequência prevista: 1 fundamentos do combate · 2 inimigos resistentes · 3 inimigos que sustentam a horda (curandeiros) · 4 inimigos que alteram a composição da onda (divisores) · 5 combinação de tudo, com chefes mais complexos.

**Teste do capítulo:** todo guardião, inimigo ou contrato pergunta "isto reforça o objetivo de aprendizado do capítulo em que aparece?". Se não, vai para outro capítulo ou é redesenhado.

### 2.2 Guardiões e heróis
- Cada um muda **como o jogador monta ou posiciona a equipe**, não só os números.
- **Papéis básicos que existem hoje:** Ataque em Área (controle da trilha), Atirador (cobertura), Caçador de Pesados (alcance curto, contra resistentes) e Suporte de Campo (buffs). **Não existe "tanque" nem bloqueio**: os inimigos passam pela trilha, e as unidades têm vida, mas não barram o caminho. Um papel de tanque seria regra nova e só entra se for decidido.
- Evitar duplicatas de função. Antes de criar, dizer quem ele **substitui** ou **complementa** e qual sinergia de classe ou facção ele incentiva.
- Habilidade especial com efeito claro e verificável (como as atuais).

### 2.3 Inimigos e chefes
- **Poucos e marcantes.** Um inimigo precisa mudar a forma de jogar, não só HP e velocidade.
- Antes de propor, comparar com os existentes para não repetir papel: o batedor já é o "corredor", e o curandeiro já é o "suporte".
- Inimigos que exigem regra nova (voador, escavador) só entram depois de definir **quem pode atingir o quê**, porque isso muda o balanço dos guardiões.
- Cada chefe pertence a um capítulo e tem uma mecânica própria.

### 2.4 Contratos
Cada capítulo pode trazer um contrato que combine com sua novidade principal, e todo contrato precisa dizer qual risco o jogador está assumindo.

## 3. Progressão

- **Estrelas por fase** como meta de rejogo, com critério simples, contando **criaturas que chegam ao Farol** (não vidas perdidas):
  - 3 estrelas: nenhuma chega ao Farol.
  - 2 estrelas: até 2 chegam.
  - 1 estrela: vitória, com mais de 2.
  - Derrota: sem estrelas.
  - Cada criatura conta 1, inclusive o chefe, mesmo que na vida do Farol ela custe mais.
  - Capturas, contratos e desafios ficam **fora** do sistema de estrelas.
- **Liberação gradual de guardiões**, ligada à conclusão de capítulos. Isso também serve de tutorial: o jogador aprende um sistema por vez. Começa com **4 guardiões, um de cada papel básico**, e cada capítulo libera novas estratégias, não só novos personagens.
- **Sem árvores de upgrade por guardião.** A promoção em 2 níveis e as estrelas de XP bastam; ramificações multiplicariam o custo de balancear.
- Possíveis recompensas permanentes: novos contratos, skins, desafios. Cada uma precisa passar no teste do pilar.
- Compatibilidade: novos dados de salvamento entram como campos novos com valores padrão, sem apagar a chave nem as fases liberadas existentes.

## 4. Estado atual (lido do código)

| Item | Valor |
|---|---|
| Fases | 50, em 5 capítulos de 10 |
| Capítulos | Vale Clássico, Cumes Nevados, Bosques Ancestrais, Ermos Rochosos, Terras Lendárias |
| Ondas | **As mesmas 8 em todas as fases** (87 inimigos, todos os 6 tipos, inclusive chefe, curandeiro e divisor) |
| Dificuldade | Só o HP: +4% por fase e +42% por onda |
| Inimigos | Batedor (Tiquim), espectro (Assovio), blindado (Lajota), chefe, curandeiro (Sussúrio), divisor (Cascalho) |
| Time | 6 vagas + 3 especiais; vidas iniciais 20; ouro inicial 220 |
| Captura | 3 cargas, inimigo com 25% de vida ou menos |
| Promoção | Nível 2 por 75 e nível 3 por 140 de ouro |
| Contratos | `farol_sob_controle`, `equipe_de_pe`, `captura_oportuna` |
| Salvamento | Só fases liberadas e fase escolhida |
| Gerador de ondas `makeWaves` | Existe, mas não é usado |

Consequência: o primeiro capítulo já mostra todos os inimigos desde a fase 1, o que impede uma curva de aprendizado.

## 5. Pipeline e ficha de cada criatura

Cada criatura passa por: conceito, folha de modelo, modelagem, rig e animação, exportação em GLB, integração e teste. Por ser caro, o elenco cresce em **lotes por capítulo**, não de uma vez.

**Ficha técnica do asset (conferir antes de integrar):**
- GLB com os clips `Idle`, `Walk`, `Attack_Basic`, `Attack_Special`, `Evolve_Up` e `Faint` (ou equivalentes mapeados).
- Nó `SpawnPoint` na origem dos projéteis.
- Frente em +Z e pés em Y = 0.
- Fonte e licença do arquivo registradas.
- Teste de desempenho no celular com a pior onda.
- Visual diferente das espécies antigas do projeto e de outras franquias.

## 6. Controle de mudanças

- **Congelados:** mapas, caminhos, geometria, cenário, carregamento dos mapas e ordem das fases.
- **Editáveis, por capítulo e com aprovação:** os dados e textos das ondas. Antes de cada mudança, registrar a composição atual para poder comparar.
- Mudança de interface não pode alterar regras nem dados do jogo.
- Prompts de interface e de ondas **não rodam ao mesmo tempo**.

## 7. Template oficial de capítulo

| Campo | Conteúdo |
|---|---|
| Capítulo | Nome e bioma |
| Objetivo de aprendizado | A **única** novidade principal |
| Tema das ondas | Como as ondas reforçam a novidade |
| Inimigo novo | Quem é e que decisão muda |
| Chefe | Mecânica própria |
| Guardiões ou heróis | Que estratégia nova de equipe abrem |
| Contrato | Qual risco o jogador assume |
| Sinergias incentivadas | Classes ou facções em destaque |
| Curva das 10 fases | Como a dificuldade e as novidades chegam |
| Recompensas | O que o jogador leva ao concluir |
| Estrelas | Critério de 1, 2 e 3 estrelas |
| Pilar reforçado | Qual e como (teste do pilar) |
| Validação | Como confirmar que funciona (testes e partida) |
| Frase de memória | "Esse era o capítulo de…" |

## 8. Capítulo 1 (decisões tomadas)

| Campo | Definição |
|---|---|
| Capítulo | 1 · Vale Clássico |
| Objetivo de aprendizado | **Fundamentos do combate**, com foco em posicionamento: onde colocar cada papel |
| Tema das ondas | Rotas longas, com enxames de Tiquins, depois Assovios, depois Lajotas |
| Inimigo novo | Nenhum; apresenta os básicos. Sem curandeiro nem divisor |
| Chefe | Só na fase 10, que fecha o capítulo |
| Guardiões iniciais (4) | **Cipoalho** (Área), **Zunzal** (Atirador), **Bumbatu** (Caçador de Pesados, alcance curto) e **Birutim** (Suporte). Dois de Fera e dois de Combate, o que ativa o nível 2 das duas facções |
| Liberados ao concluir (2) | **Lamparim** e **Conchelo**, o que traz as facções Místico e Aço e fecha o capítulo com 6 opções |
| Contrato | **Primeiro contrato na fase 5**, depois de o jogador ter aprendido a posicionar, promover, usar o herói, capturar e montar sinergias. O Pactário propõe algo como "vencer a onda sem perder nenhum guardião", que é o contrato existente `equipe_de_pe` |
| Sinergias incentivadas | Fera e Combate (os dois pares iniciais) |
| Curva das 10 fases | Fases 1–3 só Tiquim; 4–6 mais Assovio; 7–9 mais Lajota; 10 chefe |
| Recompensas | Os 2 guardiões, e o contrato a partir da fase 5 |
| Estrelas | Seção 3 |
| Pilar reforçado | Sinergias e combate com os guardiões; o contrato prepara o pilar 2 |
| Validação | Comparação das ondas dos capítulos 2 a 5 antes e depois; testes de estrelas, liberação e salvamento; uma partida completa nas 10 fases |
| Frase de memória | "Esse era o capítulo em que eu aprendi onde colocar cada bicho" |

### Pendências
1. **Herói e elementais:** o jogador deve usar o herói antes da fase 5. Até decidir quando entram, ficam como hoje (disponíveis).
2. **Sugestão para o capítulo 2 (resistência):** Quartzico e Nevoar combinam com o tema (foco em alvo único e zona de dano extra), por isso foram deixados de fora do capítulo 1.
3. **Regra de estrelas para divisores:** definir se os fragmentos contam como 1 ou 1 por pedaço (só necessário no capítulo 4).
