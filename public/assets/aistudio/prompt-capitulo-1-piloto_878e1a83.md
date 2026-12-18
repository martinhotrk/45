# Prompt: Capítulo 1 (piloto) — ondas, estrelas e liberação gradual

> Prompt para o Google AI Studio. Envie junto o ZIP do jogo atualizado e o `gdd-bibitopia.md`. Quem implementa é o AI Studio; nada aqui foi executado. **Não rode ao mesmo tempo** o prompt de interface do Figma, que congela as ondas.

```text
Você vai implementar o piloto do Capítulo 1 do Bibitopia TD, seguindo o arquivo
anexado "gdd-bibitopia.md" (seções 2, 3, 6 e 8). O GDD é a referência de design;
o código do jogo é a referência de mecânicas.

ESCOPO (somente o Capítulo 1: as 10 primeiras fases, "Vale Clássico")
1. Ondas próprias para as fases 1 a 10 do capítulo 1.
2. Estrelas por fase (as 50 fases registram estrelas; a regra vale para todas).
3. Liberação gradual de guardiões.
4. Primeiro contrato só a partir da fase 5.

REGRAS ABSOLUTAS
- Mapas, caminhos, geometria, cenário, carregamento dos mapas e ordem das fases
  ficam INTOCADOS (stages*.ts, stageBuilder.ts, kenneyMap.ts, kenneyKitLoader.ts,
  componentes de mapa e public/kit/**).
- As ondas das fases 11 a 50 ficam IDÊNTICAS às atuais. Não altere a constante
  WAVES usada por elas: crie um conjunto novo para o capítulo 1 e ligue só as
  fases 1 a 10 a ele. Mostre a comparação das ondas das fases 11 a 50 antes e
  depois.
- Não altere atributos, regras de combate, habilidades, economia, captura ou
  promoção.
- Não use nem altere o prompt visual do Figma.

ANTES DE EDITAR: apresente um plano e espere minha aprovação
Inclua: arquivos que pretende alterar e, para as fases 1 a 10, uma tabela com
tipos, quantidades e intervalos de cada onda, partindo das ondas atuais e das
escalas de HP existentes. Não invente valores fora delas.

1) ONDAS DO CAPÍTULO 1
- Sem curandeiro (healer) e sem divisor (splitter) em nenhuma das 10 fases.
- Fases 1 a 3: só batedor (scout). Fases 4 a 6: batedor e espectro (wisp).
  Fases 7 a 9: batedor, espectro e blindado (armored). Fase 10: tudo isso e o
  chefe (boss), que só aparece nessa fase.
- A dificuldade cresce de forma gradual dentro do capítulo, e a fase 1 é
  claramente mais simples que a atual.
- Mantenha 8 ondas por fase, os textos de dica coerentes com os inimigos
  presentes, e o campo recommendedClass/recommendedFaction alinhado ao ensino
  de posicionamento.

2) ESTRELAS
- Conte as criaturas que chegam ao Farol, 1 por criatura (o chefe também conta
  1, mesmo que na vida do Farol custe mais).
- 3 estrelas: nenhuma chegou. 2 estrelas: até 2 chegaram. 1 estrela: vitória
  com mais de 2. Derrota: nenhuma estrela.
- Guarde o melhor resultado por fase. Capturas e contratos ficam fora.
- Mostre as estrelas no seletor de fases e na tela de vitória.
- Salvamento: adicione um campo novo com valor padrão ao salvamento existente.
  Não renomeie a chave nem apague dados. Fases já concluídas ficam "sem
  registro", sem punir o jogador.

3) LIBERAÇÃO GRADUAL
- Disponíveis no começo: Cipoalho, Zunzal, Bumbatu e Birutim.
- Ao vencer a fase 10, libere Lamparim e Conchelo. Os demais guardiões ficam
  bloqueados nesta etapa e não entram em nenhum capítulo ainda (não invente
  regras para eles).
- Heróis, elementais e as versões capturáveis continuam como hoje.
- Elenco e seleção de equipe mostram os bloqueados de forma clara (silhueta ou
  cadeado) e dizem como liberar. Mudança mínima de interface.
- Migração: jogador que já passou da fase 10 recebe todos os guardiões do
  capítulo 1; quem estiver no meio recebe só os iniciais.

4) PRIMEIRO CONTRATO
- Nenhuma oferta de contrato nas fases 1 a 4. A partir da fase 5, o Pactário
  passa a oferecer contratos como hoje. O primeiro contrato oferecido deve ser
  "Equipe de Pé" (equipe_de_pe). Se o código fizer isso inviável, pare e
  pergunte.
- A regra vale para todo o jogo: contratos só a partir da fase 5.

VALIDAÇÃO
- Testes automatizados para: composição das ondas do capítulo 1 (sem curandeiro
  nem divisor; chefe só na fase 10), cálculo das estrelas, liberação dos
  guardiões e migração do salvamento.
- Rode typecheck, testes e build; compare os arquivos congelados e as ondas das
  fases 11 a 50 antes e depois.

ENTREGA
- Plano aprovado, arquivos alterados e o motivo.
- Resultado real dos comandos, e o que não foi possível testar.
- Confirmação explícita de que mapas, caminhos e as ondas das fases 11 a 50
  ficaram intocados.
```
