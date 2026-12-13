# Design Direction: Zeroix Gateway (QRIS Statis ke Dinamis + Listener)

## Design Read
Reading this as: Multi-page Indonesian **Payment Gateway** storefront and QRIS merchant workbench (**Zeroix Gateway**), transforming static QRIS merchant strings into dynamic nominal QRIS invoices verified by an incoming QRIS notification listener, styled in Neo-Brutalist Isometric 3D tactile aesthetics (`ENERGY 3 / RHYTHM 3 / MOTION 2`).

## Three Dials
- **ENERGY 3 (Bold):** Thick midnight-navy outlines (`2.5px solid #16123B`), solid hard-offset 3D block shadows, yellow marker headline highlight, interactive 3D isometric cube, and tilted 3D showcase cards.
- **RHYTHM 3 (Varied):** Multi-page flow separating **Home** (`index.html`: hero split + 3D cube -> 6 gateway feature cards -> 4-layer QRIS Statis + Listener architecture stack -> e-wallet/m-banking QRIS channel chips -> dark navy Firebase comment & star-rating card), **Login** (`login.html`: split gateway summary + Google Auth card), **Dashboard Merchant** (`dashboard.html`: auth gate -> merchant bar -> QRIS Statis-ke-Dinamis invoice builder, Listener signal tester, API & Webhook setup, invoice table), and **Admin** (`admin.html`: owner-only Premium role & day-timer manager).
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
- **Font:** `Plus Jakarta Sans` (with geometric system fallbacks) chosen for crisp Indonesian copy, clear tabular numbers (`font-variant-numeric: tabular-nums`) on Rupiah invoice amounts & unique codes, and strong weight contrast (`800` headings vs `500` body).

## Purpose Log (R-31)
- **Hard-offset shadows & `2.5px` `#16123B` borders:** Establish tactile 3D paper-cut depth matching the reference aesthetic and clearly separating interactive surfaces from the `#F2F3FC` canvas.
- **Interactive 3D Cube in Hero:** Represents the 4 core gateway pillars (QRIS Dinamis, Kode Unik, Listener, API) in one physical object users can rotate and click.
- **EMVCo Static-to-Dynamic QRIS Converter + Listener:** Converts static merchant QRIS strings (Tag `01` -> `12`, injects nominal Tag `54`, recalculates CRC16-CCITT-FALSE Tag `63`) with 3-digit unique nominal matching connected to `/api/qris-webhook`.
- **4-Layer Isometric Diagram + 4 Steps:** Maps the 4-stage Zeroix Gateway transaction loop (Konversi QRIS -> Pelanggan Scan -> Listener Tangkap -> Webhook PAID).
- **Brand Identity & Logo:** Brand named **Zeroix Gateway** with an isometric 3D hexagon cube + bold `"Z"` monogram SVG logo using the core Indigo, Coral, and Yellow palette.
- **Komentar & Sistem Bintang (Firebase RTDB):** Replaces the bottom dark navy card with a functional 1-5 star rating & comment feed connected to `https://website--topup-default-rtdb.asia-southeast1.firebasedatabase.app/comments.json`, including explicit loading, empty, and permission-error states.
