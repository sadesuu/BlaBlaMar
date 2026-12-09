---
name: BlaBlaMar
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#444651'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#757682'
  outline-variant: '#c5c5d3'
  surface-tint: '#4059aa'
  primary: '#00236f'
  on-primary: '#ffffff'
  primary-container: '#1e3a8a'
  on-primary-container: '#90a8ff'
  inverse-primary: '#b6c4ff'
  secondary: '#855300'
  on-secondary: '#ffffff'
  secondary-container: '#fea619'
  on-secondary-container: '#684000'
  tertiary: '#00311f'
  on-tertiary: '#ffffff'
  tertiary-container: '#004a31'
  on-tertiary-container: '#27c38a'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b6c4ff'
  on-primary-fixed: '#00164e'
  on-primary-fixed-variant: '#264191'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb95f'
  on-secondary-fixed: '#2a1700'
  on-secondary-fixed-variant: '#653e00'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system supports a carpooling and student events platform for Tajamar master's students (18+). It balances a **Modern** community aesthetic with **Minimalism**, pairing generous whitespace and clean surfaces with warm, approachable accents.

- **Brand Personality:** Friendly, youthful, trustworthy, and community-driven.
- **Target Audience:** Master's students (18+) commuting to campus and organizing academic or social events.
- **Emotional Response:** Confidence in peer-to-peer ridesharing, clarity when scanning trip availability, and warmth when connecting with classmates.
- **Visual Direction:** Light-mode-first interfaces built on crisp white cards (`#FFFFFF`) over a cool slate canvas (`#F8FAFC`), softened by 12px–16px rounded corners, subtle ambient shadows, and clean line iconography (Lucide or Heroicons).

## Colors

The palette pairs authoritative navy blue with energetic amber, supported by clear semantic colors for seat availability and trip status. All text and interactive pairings must meet **WCAG AA** contrast requirements (4.5:1 for normal text, 3:1 for large text and UI components).

- **Primary (`#1E3A8A`):** Navy Blue used for brand anchors, navigation headers, active states, and primary structural emphasis.
- **Secondary / Accent (`#F59E0B`):** Amber reserved for primary call-to-action buttons (e.g., *Publicar viaje*, *Reservar plaza*) and key highlights. Pair with dark text (`#0F172A`) on amber fills to maintain WCAG AA contrast.
- **Success (`#10B981`):** Used for available seats, confirmed bookings, and positive status indicators.
- **Error (`#EF4444`):** Used for full trips (*Completo*), validation errors, and destructive actions.
- **Canvas & Surfaces:** Page background uses `#F8FAFC`; elevated cards, modals, and inputs use `#FFFFFF`.
- **Typography Neutrals:** Primary text uses `#0F172A`; secondary text, metadata, and helper copy use `#64748B`.

## Typography

**Plus Jakarta Sans** (semibold/bold) brings a friendly, geometric warmth to headings and card titles, while **Inter** at a 16px base ensures crisp legibility for trip details, schedules, and form inputs.

- **Scale & Hierarchy:** Use `display-lg` for hero banners on desktop and `display-lg-mobile` on viewports below `640px`. Use `headline-md` and `headline-sm` for section headers and event/trip card titles.
- **Body & Metadata:** Default to `body-md` (16px) for primary reading. Use `body-sm` (14px) in `#64748B` for secondary metadata such as departure times, pickup points, and seat counts.
- **Labels & Badges:** Use `label-lg` for button text and form labels, and `label-md` for status badges (*Ida*, *Vuelta*, *Completo*, *Últimas plazas*, *Nuevo*).

## Layout & Spacing

The layout uses a **fluid 12-column grid** on desktop and tablet, collapsing to a **4-column grid** on mobile (`< 640px`). Generous whitespace separates trip listings and event cards so students can scan routes quickly without visual clutter.

- **Breakpoints:**
  - **Mobile (`< 640px`):** 4 columns, `1rem` (16px) gutters, `1rem` (16px) outer margins. Single-column card stacks.
  - **Tablet (`640px – 1023px`):** 8 columns, `1rem` (16px) gutters, `1.5rem` (24px) outer margins. Two-column card grids.
  - **Desktop (`≥ 1024px`):** 12 columns, `1.5rem` (24px) gutters, `2rem` (32px) outer margins, max-width container of `1200px` centered.
- **Touch Targets:** All interactive elements (buttons, inputs, chips, list rows, and icon buttons) must maintain a minimum **44px × 44px** hit area.

## Elevation & Depth

Visual hierarchy relies on **soft ambient shadows** paired with clean surface contrast (`#FFFFFF` cards on `#F8FAFC` background) rather than heavy borders.

- **Resting Cards:** Use a subtle, diffused shadow (`0 4px 12px rgba(15, 23, 42, 0.06)`) to lift trip and event cards off the canvas.
- **Hover / Interactive Cards:** Increase elevation slightly (`0 8px 20px rgba(15, 23, 42, 0.10)`) with a smooth `150ms` transition.
- **Modals & Popovers:** Use a deeper ambient shadow (`0 16px 32px rgba(15, 23, 42, 0.12)`) to clearly separate overlays from the underlying feed.
- **Borders:** Keep borders minimal (`1px solid rgba(15, 23, 42, 0.08)`) for inputs and dividers.

## Shapes

The design system uses a **Rounded** shape language (`0.5rem` / 8px base) to reinforce an approachable, modern community feel.

- **Cards & Containers:** Apply `12px` to `16px` (`0.75rem` – `1rem`) border radius on trip cards, event cards, and modals.
- **Buttons & Inputs:** Apply `12px` (`0.75rem`) border radius for a cohesive, friendly silhouette.
- **Badges & Chips:** Use pill-shaped (`9999px`) or `8px` (`0.5rem`) corners for status badges and filter chips.

## Components

All UI copy must be written in **Spanish**. Use **Lucide** or **Heroicons** (1.5px–2px stroke) for iconography. Every interactive component must meet the **44px minimum touch target** requirement and **WCAG AA** contrast.

- **Buttons:**
  - **Primary:** Amber `#F59E0B` fill with `#0F172A` semibold text. Hover darkens to `#D97706`; focus shows a `2px` `#1E3A8A` outline; loading state displays an inline spinner with *Cargando...* and disables pointer events.
  - **Secondary:** Navy `#1E3A8A` fill with `#FFFFFF` text, or `#FFFFFF` fill with `1px` `#1E3A8A` border and `#1E3A8A` text.
  - **Ghost:** Transparent background with `#1E3A8A` or `#64748B` text; subtle `#F1F5F9` background on hover.
  - **Disabled:** `#E2E8F0` background with `#94A3B8` text and `not-allowed` cursor.
- **Inputs:**
  - Include a clear Spanish **label** above the field (`label-lg`), **placeholder** text in `#64748B`, and optional **helper text** below (`body-sm`).
  - **Error State:** `#EF4444` border, error icon, and concise Spanish error message below the input (e.g., *Introduce una hora válida*).
- **Status Badges:**
  - Pill-shaped (`label-md`) tags for quick scanning: *Ida* and *Vuelta* (soft navy tint `#EFF6FF` with `#1E3A8A` text), *Últimas plazas* (soft amber `#FEF3C7` with `#92400E` text), *Completo* (soft red `#FEE2E2` with `#B91C1C` text), and *Nuevo* (soft green `#D1FAE5` with `#065F46` text).
- **Cards:**
  - `#FFFFFF` surface, `12px`–`16px` border radius, `space-md` to `space-lg` internal padding, and soft ambient shadow. Group driver avatar, route, departure time, and seat availability badge clearly.
- **Chips, Lists, Checkboxes & Radio Buttons:**
  - Filter chips use `8px`–`9999px` radius with `44px` min-height. Lists use `space-md` vertical rhythm with subtle `#E2E8F0` dividers. Checkboxes and radio buttons use `#1E3A8A` when checked and `44px` tap wrappers.