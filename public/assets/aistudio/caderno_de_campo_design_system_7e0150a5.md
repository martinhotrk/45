---
name: "Caderno de Campo"
description: "Diário de pesquisa de campo ilustrado de uma naturalista para um jogo mobile de tower defense com criaturas fofas, feito de papel, fita adesiva, carimbos e tinta."
---

## Overview

**Caderno de Campo** é um sistema visual claro, tátil e artesanal inspirado em um diário de pesquisa naturalista ilustrado à mão. A interface combina cartões de papel recortado, fita adesiva translúcida de papel, carimbos circulares girados e traços firmes de tinta sobre superfícies quentes de pergaminho.

O tom é acolhedor, curioso e de aventura de campo, sem violência. Todo o sistema evita vidro fosco (`backdrop-blur`), gradientes, painéis escuros roxos ou azul-marinho e ícones genéricos de biblioteca. Alvos de toque possuem no mínimo `48px` para conforto no uso mobile.

## Colors

A paleta é ancorada em papel claro (`#F3E9D2`), papel velho (`#E6D8B8`) e tinta escura (`#232038` — nunca preto puro `#000000`). Texto é sempre em tinta sobre papel, exceto em alertas cereja onde o papel claro garante leitura nítida.

- **Papel e Papel Velho:** Fundos principais e camadas de cartão recortado.
- **Tinta (`#232038`):** Contornos de `2.5px`, sombras duras deslocadas e toda a tipografia principal.
- **Ouro (`#E8A317`):** Botão principal de ação e moeda de campo (`EC`).
- **Cereja (`#C81E4A`):** Alertas, carimbos de aviso e indicadores urgentes.
- **Cores de Tipo e Região:** Musgo (`#72A24A`), Turquesa (`#3AA5BE`), Lilás-Céu (`#8FA6EE`) e Laranja (`#EE7B30`) identificam elementos, criaturas e biomas em preenchimentos chapados.

```yaml
colors:
  papel: "#F3E9D2"
  papel-velho: "#E6D8B8"
  tinta: "#232038"
  ouro: "#E8A317"
  cereja: "#C81E4A"
  musgo: "#72A24A"
  turquesa: "#3AA5BE"
  lilas-ceu: "#8FA6EE"
  laranja: "#EE7B30"
  light:
    surface: "#F3E9D2"
    on-surface: "#232038"
    surface-container: "#E6D8B8"
    on-surface-variant: "#4A4463"
    primary: "#E8A317"
    on-primary: "#232038"
    secondary: "#3AA5BE"
    on-secondary: "#232038"
    error: "#C81E4A"
    on-error: "#F3E9D2"
    outline: "#232038"
```

## Typography

Três famílias do Google Fonts dão voz ao diário: **Lilita One** para títulos e números grandes de HUD, **Atkinson Hyperlegible** para todo texto funcional e rótulos de interface, e **Patrick Hand** para anotações à mão, observações de campo e carimbos. Nenhum texto na interface deve ficar abaixo de `14px`.

Icons: Hand-drawn inline SVG only (2.5px #232038 ink outline, one flat offset fill; never use Material Symbols, Lucide, or icon fonts).

```yaml
typography:
  display-lg:
    fontFamily: "Lilita One"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: 0.25px
  display-lg-mobile:
    fontFamily: "Lilita One"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0.25px
  headline-lg:
    fontFamily: "Lilita One"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Lilita One"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Atkinson Hyperlegible"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Atkinson Hyperlegible"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Atkinson Hyperlegible"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Lilita One"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.25px
  label-md:
    fontFamily: "Atkinson Hyperlegible"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.1px
  note-md:
    fontFamily: "Patrick Hand"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.2px
  note-sm:
    fontFamily: "Patrick Hand"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.2px
```

## Layout & Spacing

Layout mobile-first (`390px`) organizado em grade de coluna única com margens confortáveis de `16px` e espaçamento baseado em múltiplos de `4px`. Controles interativos e botões garantem área mínima de toque de `48px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  page-margin: 16px
```

## Elevation & Depth

A profundidade é física e tátil: todos os cartões, botões e painéis usam contorno sólido de tinta (`2.5px solid #232038`) e sombra dura deslocada `4px` para a direita e `5px` para baixo (`4px 5px 0 #232038`), sem qualquer desfoque. Fitas de papel (`#E6D8B8` com opacidade sutil e borda tracejada ou irregular) prendem cabeçalhos, e notas de campo recebem rotação leve (`±1.5°`).

## Shapes

Cantos levemente irregulares imitam papel recortado à tesoura, usando raios assimétricos em cada canto (por exemplo `14px 10px 16px 12px`) em cartões e botões principais, e círculos girados para carimbos de status.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 14px
  lg: 18px
  full: 9999px
```

## Motion & Micro-interaction

Transições rápidas e mecânicas como papel pressionado contra a mesa: ao tocar em botões ou cartões, o elemento desloca na direção da sombra dura (`translate(2px, 2px)`), reduzindo o deslocamento da sombra para dar sensação física de clique.

```yaml
motion:
  press-feedback:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  card-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Escrita em português brasileiro acolhedor, curioso e naturalista, como anotações de campo de uma pesquisadora observando criaturas amigáveis. Verbos diretos em botões (`Iniciar Onda`, `Chamar Parceiro`, `Anotar`), números tabulares para recursos e ondas, e zero termos agressivos ou violentos.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
