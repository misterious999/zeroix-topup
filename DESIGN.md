# Design Direction: Website TopUp Game, Pulsa & Paket Data

## Design Read
Reading this as: Initial storefront and interactive TopUp workbench for Indonesian game, pulsa, and mobile data buyers, in a Neo-Brutalist Isometric 3D tactile style inspired by the user's reference screen recording, dial ENERGY 3 / RHYTHM 3 / MOTION 2.

## Three Dials
- **ENERGY 3 (Bold):** Thick midnight-navy outlines (`2.5px solid #16123B`), solid hard-offset 3D block shadows, yellow marker headline highlight, interactive 3D isometric cube, and tilted 3D showcase cards.
- **RHYTHM 3 (Varied):** Multi-page flow separating **Home** (`index.html`: hero split + 3D cube -> filterable isometric catalog -> 4-layer stack -> payment/operator chips -> dark navy Firebase comment & star-rating card), **Login** (`login.html`: split benefit showcase + Google Auth card), and **Protected TopUp** (`topup.html`: auth gate -> member bar -> TopUp workbench with promo & order history).
- **MOTION 2 (Balanced):** Pointer/touch/keyboard-rotatable 3D cube, card hover/focus lift, tactile button press-down (`translate(3px, 3px)`), and 4-layer stack sync. Respects `prefers-reduced-motion: reduce`. No endless loops.

## Color System (WCAG AA Verified)
- **Canvas Neutral:** `#F2F3FC` (soft cool lavender-white matching the reference canvas)
- **Surface Neutral:** `#FFFFFF` (cards, chips, form panel)
- **Primary Ink & Border:** `#16123B` (16.05:1 on `#F2F3FC`, 21:1 on `#FFFFFF`)
- **Muted Body Ink:** `#524F6E` (7.03:1 on `#F2F3FC`)
- **Core Color 1 (Indigo):** `#5B46E5` with `#FFFFFF` text (6.08:1)
- **Core Color 2 (Coral):** `#FF7854` with `#16123B` text (6.81:1)
- **Core Color 3 (Mint):** `#00C49A` with `#16123B` text (7.91:1)
- **Single Highlight Accent (Warm Yellow):** `#F6CF4E` with `#16123B` text (11.79:1)

## Typography
- **Font:** `Plus Jakarta Sans` (with geometric system fallbacks) chosen for crisp Indonesian copy, clear tabular numbers (`font-variant-numeric: tabular-nums`) on Rupiah pricing, and strong weight contrast (`800` headings vs `500` body).

## Purpose Log (R-31)
- **Hard-offset shadows & `2.5px` `#16123B` borders:** Establish tactile 3D paper-cut depth matching the reference aesthetic and clearly separating interactive surfaces from the `#F2F3FC` canvas.
- **Interactive 3D Cube in Hero:** Represents the 4 core top-up pillars (Game, Pulsa, Paket Data, E-Wallet) in one physical object users can rotate and click to jump directly to a category.
- **Tilted Isometric Cards:** Visually distinguish flagship products while acting as quick-select triggers into the TopUp order workbench.
- **4-Layer Isometric Diagram + 4 Steps:** Mirrors the reference's 4-layer stack to map the real 4-stage TopUp flow (Pilih Produk -> Isi Tujuan -> Nominal & Bayar -> Status Diproses).
- **Brand Identity & Logo:** Brand named **Zeroix TopUp** with an isometric 3D hexagon cube + bold `"Z"` monogram SVG logo using the core Indigo, Coral, and Yellow palette.
- **Honest Placeholder Labels:** TopUp checkout simulation is explicitly labeled as an initial prototype without invented stats or testimonials.
- **Komentar & Sistem Bintang (Firebase RTDB):** Replaces the bottom dark navy card with a functional 1-5 star rating & comment feed connected to `https://website--topup-default-rtdb.asia-southeast1.firebasedatabase.app/comments.json`, including explicit loading, empty, and permission-error states.
