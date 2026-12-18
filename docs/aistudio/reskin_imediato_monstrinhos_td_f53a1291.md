# Reskin imediato — Monstrinhos de Bolso TD

Este arquivo contém o código pronto e um prompt curto. Ordem de uso: aplique as partes A e B direto no projeto (ou mande o AI Studio copiar exatamente), depois use o prompt da parte C.

**Por que nada mudou antes:** os componentes (`TitleScreen`, `GameHud`, etc.) têm cores e fontes fixas em classes Tailwind (`bg-emerald-500`, `text-slate-300`, `glass-panel`, `font-display`). Mandar uma "direção de arte" em texto não altera isso. A solução abaixo troca a fonte da verdade (tokens e classes globais), então o visual muda em todas as telas de uma vez, sem editar cada componente.

---

## A. `index.html` — substituir o `<head>` e o `<body>`

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <title>Monstrinhos de Bolso TD</title>
    <meta name="description" content="Tower defense de acalmar monstrinhos: guie as ondas do Canto antes que sobrecarreguem o Farol." />
    <meta property="og:title" content="Monstrinhos de Bolso TD" />
    <meta property="og:description" content="Tower defense de acalmar monstrinhos: guie as ondas do Canto antes que sobrecarreguem o Farol." />
    <meta property="og:type" content="website" />
    <meta name="theme-color" content="#1A1830" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Lilita+One&family=Patrick+Hand&display=swap" rel="stylesheet" />
  </head>
  <body class="bg-slate-950 text-slate-100 antialiased selection:bg-amber-400/40 selection:text-slate-950 overflow-hidden" data-state="title">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## B. `src/index.css` — substituir o arquivo inteiro

Duas ideias fazem o efeito aparecer em todo o app sem editar componentes:

1. `@theme` redefine as escalas `slate`, `emerald`, `sky`, `cyan` e `rose` do Tailwind para a paleta nova (tinta violeta, ouro, turquesa, cereja). Todo `bg-slate-900` ou `bg-emerald-500` já escrito nos componentes passa a usar as cores novas.
2. `.glass-panel` e `.glass-panel-soft` (usadas por quase todo painel) viram cartões com contorno de papel, cantos irregulares e sombra dura, sem vidro nem blur. Como estão fora de `@layer`, vencem o `rounded-2xl` dos componentes.

```css
@import "tailwindcss";

@theme {
  /* Escala "slate" -> tinta violeta / papel quente (texto claro continua legível) */
  --color-slate-50: #FBF6E9;
  --color-slate-100: #F3E9D2;
  --color-slate-200: #E6D8B8;
  --color-slate-300: #D9CCB0;
  --color-slate-400: #B3A68F;
  --color-slate-500: #8A7F8F;
  --color-slate-600: #5F5877;
  --color-slate-700: #3C3659;
  --color-slate-800: #2E2A48;
  --color-slate-900: #232038;
  --color-slate-950: #1A1830;

  /* "emerald" (CTA) -> ouro */
  --color-emerald-300: #F7D27A;
  --color-emerald-400: #F2B93B;
  --color-emerald-500: #E8A317;
  --color-emerald-600: #C98A0E;

  /* "sky" e "cyan" -> turquesa da Voz Maré */
  --color-sky-300: #8FD0E0;
  --color-sky-400: #3AA5BE;
  --color-sky-500: #2B8CA3;
  --color-cyan-300: #8FD0E0;
  --color-cyan-400: #3AA5BE;

  /* "rose" (alerta) -> cereja */
  --color-rose-400: #E8577A;
  --color-rose-500: #C81E4A;

  /* Tokens do jogo */
  --color-papel: #F3E9D2;
  --color-papel-velho: #E6D8B8;
  --color-tinta: #232038;
  --color-ouro: #E8A317;
  --color-cereja: #C81E4A;
  --color-raiz: #72A24A;
  --color-mare: #3AA5BE;
  --color-vento: #8FA6EE;
  --color-centelha: #EE7B30;
}

@layer base {
  :root {
    --font-display: "Lilita One", "Baloo 2", system-ui, sans-serif;
    --font-sans: "Atkinson Hyperlegible", system-ui, sans-serif;
    --font-nota: "Patrick Hand", "Comic Neue", cursive;
  }

  html,
  body,
  #root {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow-x: hidden;
    font-family: var(--font-sans);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  h1, h2, h3 {
    font-family: var(--font-display);
    font-weight: 400;
  }
}

.font-display {
  font-family: var(--font-display);
  font-weight: 400;
}

.font-nota {
  font-family: var(--font-nota);
}

/* Antes era JetBrains Mono; números do HUD agora em Lilita One */
.font-mono-num {
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

/* Grão de papel reutilizável */
:root {
  --grao: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/><feColorMatrix values='0 0 0 0 .95 0 0 0 0 .91 0 0 0 0 .82 0 0 0 .08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}

/* Cartões: contorno de papel, cantos irregulares, sombra dura, sem blur.
   Ficam fora de @layer de propósito, para vencer o rounded-2xl dos componentes. */
.glass-panel {
  background-color: #2A2644;
  background-image: var(--grao);
  border: 2.5px solid #F3E9D2;
  border-radius: 14px 10px 16px 9px;
  box-shadow: 4px 5px 0 #0F0D1E;
  backdrop-filter: none;
}

.glass-panel-soft {
  background-color: #2E2A48;
  background-image: var(--grao);
  border: 2px solid #D9CCB0;
  border-radius: 10px 14px 9px 15px;
  box-shadow: 3px 4px 0 #0F0D1E;
  backdrop-filter: none;
}

/* Botões: cantos irregulares e efeito de carimbo ao pressionar */
button {
  border-radius: 12px 9px 13px 8px;
  font-family: var(--font-display);
  letter-spacing: 0.01em;
}
button:active:not(:disabled) {
  transform: translate(2px, 3px);
}

.hud-text-stroke {
  text-shadow: 0 2px 0 #1A1830;
}

.custom-scroll::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: rgba(243, 233, 210, 0.1);
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: rgba(243, 233, 210, 0.4);
  border-radius: 3px;
}

@media (prefers-reduced-motion: reduce) {
  button:active:not(:disabled) { transform: none; }
}
```

**Resultado esperado ao abrir o jogo:** fontes Lilita One e Atkinson, painéis com contorno de papel e sombra deslocada, botão principal dourado (antes verde), acentos turquesa (antes azul-céu), fundo violeta-escuro quente (antes azul-marinho). Os ícones Lucide, o emblema hexagonal e o layout ainda são os antigos: esses entram na parte C.

---

## C. Prompt para o AI Studio (copie e cole)

```text
Aplique EXATAMENTE o código abaixo. Não resuma, não reescreva "no espírito",
não substitua por equivalentes e não mexa em regras de jogo, 3D ou ondas.

PASSO 1. Substitua o conteúdo de index.html pelo bloco da Parte A.
PASSO 2. Substitua o conteúdo inteiro de src/index.css pelo bloco da Parte B.
(Os blocos estão neste arquivo. Cole-os sem alterar valores.)

PASSO 3. Verificação obrigatória. Rode e mostre a saída de:
  grep -rn "Outfit\|Plus Jakarta\|JetBrains" index.html src
  grep -rn "backdrop-blur\|backdrop-filter" src index.html
  grep -rn "Defesa da Liga\|Pokémon\|Kanto" index.html src/components
Se qualquer comando listar algo, corrija: remova as fontes antigas e todo
backdrop-blur; troque os textos de marca pelos do novo jogo.

PASSO 4. Texto e emblema da tela de título (src/components/ui/TitleScreen.tsx):
- Título: "Monstrinhos de Bolso" (font-display, text-5xl md:text-7xl, cor #F3E9D2,
  text-shadow já existente em hud-text-stroke), com "TD" ao lado como carimbo:
  círculo de 56 px, fundo #C81E4A, borda 2.5px #F3E9D2, texto Lilita One,
  rotate(-8deg).
- Subtítulo: "Acalme as ondas do Canto antes que cheguem ao Farol."
- Substitua o SVG hexagonal por um Farol simples em SVG: torre trapezoidal
  #F3E9D2 com contorno #232038 de 2.5px, lâmpada circular #E8A317 no topo e
  três arcos de som em #3AA5BE. 64x64.
- Botão principal: "Começar" (sem "Partida"). Botão secundário do Estúdio:
  mostre só quando a URL tiver ?dev=1.
- Troque "Ato" por "Missão" e "Ver Rota" por "Mapa de Altaluz".
- Remova a frase sobre "Kanto" e "15 mapas táticos".

PASSO 5. HUD (src/components/ui/GameHud.tsx), apenas visual:
- Troque o ícone Heart e o contador "lives" por um rótulo "Ressonância" com
  porcentagem (se ainda não existir a lógica, mostre o valor de lives como
  placeholder e comente // TODO: Ressonância).
- Troque Coins por "EC" (texto, fonte display, cor #E8A317).
- Remova o contador de Crosshair/captura da faixa principal.
- Todos os botões com min-h-[48px] (antes 40px) e nenhum texto abaixo de
  text-xs (12px).

PASSO 6. Mostre os arquivos alterados e rode npm run lint e npm run build.
Diga se o visual no navegador mudou (fontes, cores, cartões) ou não.
```

Se depois dessas mudanças o visual ainda estiver igual, o problema é cache (faça recarga forçada) ou o AI Studio não aplicou o código. Nesse caso mande a saída dos `grep` do Passo 3 e eu digo o que falta.
