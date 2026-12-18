# Créditos de Assets, Modelos e Repositórios — Guardiões de Altaluz

Este documento registra todas as fontes de assets de mapas, criaturas e personagens 3D utilizados no projeto, incluindo licenças CC0 verificadas, URLs, formatos, status de rig e animações.

---

## 1. Fontes de Criaturas, Personagens e Modelos 3D

### A. Quaternius Ultimate Monsters (`sigco3111/assets-3d-lowpoly` / Quaternius)
- **Página Oficial:** https://quaternius.com/packs/ultimatemonsters.html
- **Galeria / Bundle (Poly Pizza):** https://poly.pizza/bundle/Ultimate-Monsters-Bundle-5oyGWAmOB6
- **Licença:** **CC0 1.0 Universal (Public Domain)** — verificado via `License.txt` oficial do pacote.
- **Formato:** `.gltf` / `.glb` (malhas rigadas com animações embutidas).
- **Modelos Inspecionados e Utilizados como Referência de Rig e Animação:**
  1. **Cactoro** — URL: https://poly.pizza/m/1oV | Formato: glTF | Licença: CC0 | Rig: Sim | Clips Verificados: `Death`, `Duck`, `HitReact`, `Idle`, `Jump`, `Jump_Idle`, `Jump_Land`, `No`, `Punch`, `Run`, `Walk`, `Wave`, `Weapon`, `Yes` | Papel: Guardião / Inimigo de Área.
  2. **Mushnub / Evolved** — URL: https://poly.pizza/m/hj4 | Formato: glTF | Licença: CC0 | Rig: Sim | Clips Verificados: `Bite_Front`, `Dance`, `Death`, `HitRecieve`, `Idle`, `Jump`, `No`, `Walk`, `Yes` | Papel: Cipoalho / Velário / Inimigo Wisp.
  3. **Ghost / Hywirl** — URL: https://poly.pizza/m/xta | Formato: glTF | Licença: CC0 | Rig: Sim | Clips Verificados: `Death`, `Fast_Flying`, `Flying_Idle`, `Headbutt`, `HitReact`, `No`, `Punch`, `Yes` | Papel: Zunzal / Nebrín / Assovio.
  4. **Goleling / Armabee** — URL: https://poly.pizza/m/Nbi | Formato: glTF | Licença: CC0 | Rig: Sim | Clips Verificados: `Death`, `Fast_Flying`, `Flying_Idle`, `Headbutt`, `HitReact`, `No`, `Punch`, `Yes` | Papel: Lajota / Bumbatu.

### B. Mint (`mintdotgg/free-3d-models`)
- **Repositório GitHub:** https://github.com/mintdotgg/free-3d-models
- **Catálogo de Personagens:** https://github.com/mintdotgg/free-3d-models/blob/main/categories/characters.md
- **Licença:** **CC0 1.0 Universal (Public Domain)** declarado no repositório.
- **Formato:** `.glb` (malhas estáticas de baixa contagem de polígonos).
- **Modelos Inspecionados e Mapeamento para Altaluz:**
  1. **Cute Green Slime** — URL: https://mint.gg/free-3d-models/cute-green-slime | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Lamparim**.
  2. **Cartoon Turtle** — URL: https://mint.gg/free-3d-models/cartoon-turtle | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Conchelo**.
  3. **Cartoon Wyvern** — URL: https://mint.gg/free-3d-models/cartoon-wyvern | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Zunzal**.
  4. **Low Poly Golem** — URL: https://mint.gg/free-3d-models/low-poly-golem | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Bumbatu**.
  5. **Insectoid Alien** — URL: https://mint.gg/free-3d-models/insectoid-alien | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Birutim**.
  6. **Low Poly Ghost** — URL: https://mint.gg/free-3d-models/low-poly-ghost | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Nebrín**.
  7. **Carnivorous Plant Monster** — URL: https://mint.gg/free-3d-models/carnivorous-plant-monster | Licença: CC0 | Status: Malha estática (sem rig/clips) | Papel: **Velário / Cipoalho** (avaliado como planta defensiva de suporte).
  *Nota técnica:* Os arquivos `.glb` verificados no catálogo Mint são estáticos e desprovidos de esqueleto (rig) ou clips de animação embutidos. O motor de Altaluz mantém a compatibilidade com o sistema de 6 animações (`Idle`, `Walk`, `Attack_Basic`, `Attack_Special`, `Evolve_Up`, `Faint`) utilizando rigs procedimentais com clips gerados em memória e exportados em runtime, garantindo 60 FPS sem falhas de carregamento ou dependências de rede externas.

### C. 3DAssets (`3dassets-dev/3dassets`)
- **Plataforma / Catálogo:** https://3dassets.dev
- **Catálogo de Personagens:** https://3dassets.dev/assets?category=characters
- **Catálogo de Animais:** https://3dassets.dev/assets?category=animals
- **Licença:** **CC0 / Public Domain** para os assets indexados.
- **Formato:** `.glb` / `.gltf`.
- **Uso no Projeto:** Diretório de referência para garantir polidatasets leves e compatíveis com WebGL em dispositivos móveis (meta 60 FPS).

---

## 2. MapaV1 (`martimnine/MapaV1`)
- **Repositório:** https://github.com/martimnine/MapaV1
- **Status de Licença:** O repositório não possui arquivo `LICENSE` explícito. Os modelos correspondem estruturalmente ao *Kenney Tower Defense Kit* (tradicionalmente CC0).
- **Uso no Projeto:** Terreno modular, trilhas, rios, pontes e portais (Fases 1–20).
- **Arquivos (`/public/kit/glb/`):** `tile.glb`, `tile-straight.glb`, `tile-corner-round.glb`, `tile-river-straight.glb`, `tile-river-corner.glb`, `tile-river-bridge.glb`, `snow-tile.glb`, `snow-tile-straight.glb`, `snow-tile-corner-round.glb`.

---

## 3. MapaV2 (`martimnine/MapaV2`)
- **Repositório:** https://github.com/martimnine/MapaV2
- **Status de Licença:** Sem arquivo `LICENSE` explícito na raiz.
- **Uso no Projeto:** Props naturais (árvores, arbustos e rochas) nas Fases 21–40.
- **Arquivos (`/public/kit/v2/`):** `Tree_1_A_Color1`, `Tree_Bare_1_A_Color1`, `Bush_1_A_Color1`, `Rock_1_A_Color1`, `Grass_1_A_Color1`.

---

## 4. Biblioteca Kenney Adicional (`shorepine/kenney`)
- **Repositório:** https://github.com/shorepine/kenney
- **Status de Licença:** **CC0 1.0 Universal (Public Domain)** verificado via `LICENSE.txt`.
- **Uso no Projeto:** Decorações temáticas nas Fases 41–50 (`graveyard`, `pirate`, `fantasy-town`, `castle`).

---

## 5. Kit Cidade Lowpoly — Vegetação Brasileira (`kayquer/kit-cidade-lowpoly`)
- **Repositório:** https://github.com/kayquer/kit-cidade-lowpoly
- **Licença:** **CC0 1.0 Universal (Public Domain)**.
- **Uso no Projeto:** Props decorativos brasileiros aplicados exclusivamente na Fase 44 (*Enseada das Palmeiras* / `k-palm-cove`).
- **Arquivos (`/public/kit/brazil/vegetacao/`):**
  - `buriti.glb` — URL: https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/vegetacao/buriti.glb
  - `ipe_amarelo.glb` — URL: https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/vegetacao/ipe_amarelo.glb
  - `pedras.glb` — URL: https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/vegetacao/pedras.glb

