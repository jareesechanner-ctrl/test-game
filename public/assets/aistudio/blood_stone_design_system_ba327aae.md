---
name: "Blood & Stone — Tabletop Strategy"
description: "Warm parchment, restrained burgundy, antique gold, and distinct district hues for a tactile property and territory strategy game."
---

## Overview

**Blood & Stone** is a desktop property and territory strategy game built around tactile tabletop clarity. The interface evokes an illustrated board-game ledger: warm parchment surfaces, restrained burgundy and antique gold accents, crisp inked borders, and unmistakable district colour coding. Every number, owner marker, and negotiation term is structured so players can read the board and evaluate deals at a glance without visual noise.

## Colors

The palette pairs warm parchment grounds with deep burgundy (`primary`) for decisive actions and antique gold (`secondary`) for wealth, upgrades, and highlights. Three distinct district colours (`district-tannery`, `district-market`, `district-stoneworks`) anchor territory identity across the board and property deeds.

- **Primary (Burgundy):** Used for primary turn actions, ownership seals, and key negotiation commitments.
- **Secondary (Antique Gold):** Used for currency highlights, upgrade stars, and active selection rings.
- **District Accents:** Terracotta (`district-tannery`), Moss (`district-market`), and Slate (`district-stoneworks`) colour-code the three property districts.
- **Status:** Deep forest (`success`), warm amber (`warning`), and crimson (`error`) communicate property problems, upkeep, and alerts.

```yaml
colors:
  gold-accent: "#B88A2C"
  gold-tint: "#F9EED4"
  on-gold-tint: "#4A3404"
  district-tannery: "#B85435"
  district-tannery-container: "#FBE6DF"
  on-district-tannery-container: "#5C1E0C"
  district-market: "#3F6A4E"
  district-market-container: "#E2EFE6"
  on-district-market-container: "#143520"
  district-stoneworks: "#3A5A78"
  district-stoneworks-container: "#E1EBF4"
  on-district-stoneworks-container: "#122B42"
  success: "#2D6A4F"
  on-success: "#FFFFFF"
  success-container: "#D8F3DC"
  on-success-container: "#1B4332"
  warning: "#9A6700"
  on-warning: "#FFFFFF"
  warning-container: "#FFF0C2"
  on-warning-container: "#4D3200"
  light:
    primary: "#5C0B1D"
    on-primary: "#FFFFFF"
    primary-container: "#7A2332"
    on-primary-container: "#FFFFFF"
    secondary: "#7C5800"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFC965"
    on-secondary-container: "#412D00"
    tertiary: "#003420"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#004D31"
    on-tertiary-container: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F5EDE0"
    on-background: "#231A11"
    surface: "#FFF8F4"
    surface-dim: "#E8D7C8"
    surface-bright: "#FFFBF7"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF1E6"
    surface-container: "#FDEBDB"
    surface-container-high: "#F7E5D6"
    surface-container-highest: "#F1DFD0"
    on-surface: "#231A11"
    surface-variant: "#F8DCDD"
    on-surface-variant: "#554243"
    outline: "#887273"
    outline-variant: "#D4C4B5"
    inverse-surface: "#392F24"
    inverse-on-surface: "#FFEEDF"
    inverse-primary: "#FFB2B8"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Crimson Pro** provides an editorial, storybook-ledger authority for game titles, property deeds, and character names. **Proza Libre** handles all UI controls, rules, and negotiation copy with generous x-height and crisp legibility. **Red Hat Mono** renders cash balances, round income, and payment schedules with aligned `tabular-nums`.

```yaml
typography:
  display-md:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.4px
  display-md-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Proza Libre"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Proza Libre"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Proza Libre"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Proza Libre"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Proza Libre"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Proza Libre"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Proza Libre"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first 1280px layout built on a strict 4px/8px grid. The Game Board screen fits a compact square perimeter board plus side-by-side Property Window and End Turn action within a single desktop viewport below a slim top HUD bar. The Negotiation screen uses a balanced two-column offer comparison beneath the seller's portrait and statement, keeping controls and ledger totals immediately scannable.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Tactile tabletop depth uses tonal parchment layering (`surface-container-lowest` cards over `surface` and `background` board felt) paired with crisp `1px` `outline-variant` borders and subtle warm drop shadows (`0 2px 8px rgba(35, 26, 17, 0.08)`). Active or selected board spaces lift with a `2px` `gold-accent` ring rather than heavy blur.

## Shapes

Cards, property deeds, and board tiles use restrained, printed-cardboard corner radii (`8px` default, `12px` for panels and windows, `4px` for district colour bands and status tags). Action buttons use `8px` radii to feel like stamped tabletop tokens rather than pill-shaped mobile chips.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel crisp and physical, like moving a wooden token or laying down a deed card. State transitions settle in `120ms` with `ease-out`; property windows and counteroffer responses enter in `200ms` with a decelerating curve. Nothing loops or pulses without cause.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, atmospheric, and plain-spoken. Avoids modern SaaS jargon; speaks like a well-crafted tabletop rulebook and shrewd merchant.
- **Capitalisation:** Title Case for property names, districts, and primary turn buttons; Sentence case for rules, problem descriptions, and negotiation dialogue.
- **Numbers:** Always prefix currency with `$` and use `tabular-nums` (`$950`, `+$120/rd`, `-$40/rd`).
- **Action labels:** Verb-first outcomes (`End Turn`, `Accept Offer`, `Propose Revised Terms`, `Leave Table`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
