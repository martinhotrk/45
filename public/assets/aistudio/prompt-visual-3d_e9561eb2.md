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
