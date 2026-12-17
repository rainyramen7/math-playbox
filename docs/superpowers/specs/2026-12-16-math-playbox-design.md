# Math Playbox — Design Document

**Date:** 2026-12-16
**Target Device:** 8-inch iPad (iPadOS Safari → Home Screen standalone PWA)
**Target User:** Toddler (~2.5–3 years old) who already counts up to 30–50 and is building number-sequence mastery and early addition skills
**Companion Project:** Follows the visual language, ergonomics, and offline PWA architecture of `rainyramen7/color-playbox`

---

## 1. Intent & Why

The user's toddler enjoys **Color Playbox** — bright chunky visuals, forgiving touch targets, and zero-frustration play on an iPad — and can already count verbally up to 30–50. The goal is a separate, dedicated **Math Playbox** app that channels that same colorful, joyful, toy-like motivation into early math: starting with **number sequencing / counting-on across 1–50** and **concrete visual addition** (combining two color-coded groups into a total).

Because it will mostly be played muted (like Color Playbox), every interaction must be 100% self-explanatory and rewarding purely through crisp visuals — while offering an optional, off-by-default audio toggle (gentle chimes + spoken numbers/equations) for home sessions where hearing `"nineteen!"` or `"two plus one equals three!"` helps connect spoken counting to written numerals.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Two distinct, high-motivation math games** tuned to a toddler who counts up to 30–50 and is beginning addition:
  1. **Rainbow Stepping Stones (`1–50`)** — missing-number sequence & counting-on with an animated hopping frog across colorful lily pads.
  2. **Rainbow Bowl Add (sums `2–10`)** — concrete two-group visual combining in a rainbow bowl, followed by picking the matching total.
- **Forgiving toddler ergonomics:** Large touch targets (`>= 64px`, primary game tiles `>= 90px`), dual tap-or-drag input where natural, zero failure states, and zero reading required.
- **Visual-first, muted by default, audio-enhanced on demand:** Works completely silent with rich visual cues and celebrations; tapping the speaker toggle enables soft synthesized chimes and spoken numbers/equations offline.
- **Offline-first iPad PWA reliability:** Installs to the iPad Home Screen via Safari ("Add to Home Screen") and works 100% offline indefinitely (including Airplane Mode) with iPadOS Guided Access compatibility.

### Non-Goals
- **No subtraction, multiplication, typing/keyboards, timers, scores, stars/streaks pressure, or parent dashboards** in this initial release.
- **No audio playback on launch** — audio starts strictly muted every session until explicitly toggled on.
- **No external runtime dependencies** — zero remote fonts, remote images, remote audio files, analytics, ads, or accounts.
- **No personal data** (names, photos, or tracking) baked into the app.

### Anti-Goals (Failure Modes to Prevent)
- Babyish `1–5`-only counting that bores a child who already counts to 30–50.
- Cluttered screens where 8–10 objects overlap into an uncountable mess inside the addition bowl.
- Red X marks, harsh buzzer noises, or punishing "wrong answer" locks.
- Unexpected audio blaring when opening the app in a quiet room or airplane.
- Speech synthesis queuing up a laggy backlog when a toddler rapid-taps items.
- iPad browser chrome, rubber-band scrolling, pinch-to-zoom, double-tap zoom, or text selection callouts interrupting play.
- Broken offline launch from the iPad Home Screen due to mismatched base paths or missing Service Worker precache entries.

---

## 3. Constraints

- **Device & Viewport:** 8-inch iPad (~1133×744 CSS px landscape / ~744×1133 portrait on iPad mini class). Landscape-first design with responsive portrait layout so rotating never clips or overlaps controls.
- **Offline-First & Zero Expiry:** All HTML, JS, CSS, SVG, and PNG icons precached via Workbox Service Worker; all sound effects synthesized locally via Web Audio API; speech uses built-in device `window.speechSynthesis` (gracefully silent if unavailable).
- **Multi-Touch Resilience:** Active drag interactions lock onto a single `pointerId` so stray palm or bezel touches never hijack drags or trigger zoom/scroll.
- **Performance:** Pure inline SVGs and GPU-composited animations (`transform`, `opacity`) for smooth 60/120fps feel on iPadOS Safari without heavy libraries.
- **Hosting & Local Workspace:**
  - Local project path: `/Users/ganesh/Documents/Android Apps/math-playbox`
  - Public GitHub repository: `rainyramen7/math-playbox`
  - Live GitHub Pages URL: `https://rainyramen7.github.io/math-playbox/` (`base: '/math-playbox/'`, manifest `start_url` and `scope` set to `'/math-playbox/'`).

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Outcome |
|---|---|---|---|
| **1. Standalone Vite + React + TypeScript + Inline SVG PWA** | Dedicated repo (`rainyramen7/math-playbox`) mirroring `color-playbox`: React 19, TypeScript, Vite, `vite-plugin-pwa`, inline SVG art, CSS GPU transitions, and a small offline Web Audio + `speechSynthesis` engine. | Copies a small set of shell primitives from `color-playbox` (palette, Home/Nav buttons, confetti overlay, iPad CSS lockdown), in exchange for a dedicated iPad Home Screen icon, uncluttered 2-tile Home screen, proven offline iPad Safari behavior, crisp responsive DOM hitboxes, and clean Vitest + Testing Library testability. | **Selected by user** |
| **2. HTML5 Canvas Game Engine (Canvas 2D / PixiJS)** | Full-screen `<canvas>` with a custom animation/physics loop for frog hops and bouncing fruits. | Allows freer physics (water ripples, parabolic particle trails), but adds bundle weight, loses native DOM hitboxes/accessibility and clean landscape/portrait layout reflow, and complicates interaction testing for two discrete tap/drag games. | Not selected |
| **3. Expand Inside `color-playbox` (Single Shared PWA)** | Add the two math games as extra modes inside the existing `color-playbox` repo. | Zero shell duplication, but `color-playbox` already has 5 Home tiles — adding more crowds the toddler Home screen and loses a dedicated Math Playbox app icon. | Not selected |

---

## 5. Product & Interaction Design

### 5.1 Visual Language, Home Screen & Shared Shell
- **User decisions:**
  - Colorful, motivating toddler aesthetic matching `color-playbox`.
  - Two games at launch (Counting + Addition).
  - Muted by default with optional audio toggle.
- **Our calls:**
  - **Palette & Typography:** Reuse `color-playbox`'s warm cream canvas (`#FFFBF2`), bold dark charcoal outlines (`#2D2A32`), bright 10-swatch `TODDLER_PALETTE`, and native iPadOS rounded font stack (`ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif`).
  - **Home Screen:** Two large, equal-sized rounded picture cards side-by-side in landscape (stacked cleanly in portrait), with zero prose labels — purely expressive inline SVG art:
    - **Tile 1 — Rainbow Stepping Stones:** Smiling green frog perched above colorful numbered lily pads (`18`, `?`, `20`) with sparkles.
    - **Tile 2 — Rainbow Bowl Add:** Colorful strawberries and blueberries hopping over a bold `+` into a smiling rainbow bowl.
  - **Shared Top Bar (inside games):**
    - Fixed top-left **Home button** (`68×68px` chunky house icon).
    - Centered/split **Navigation controls:** `◀` Previous, **Range Pills** (game-specific, large `>= 64px` high color-coded buttons), `↻` Replay/Reset current round, `▶` Next (pulses warmly on celebration).
    - Top-right **Audio Toggle button** (`68×68px` chunky speaker icon: soft muted-slate slash icon when OFF, bright marigold/emerald sound-waves icon when ON). **Starts OFF on every fresh app launch** (in-memory state only, not persisted to `localStorage`) so opening the app in a quiet room or plane never surprises anyone with sound. Also accessible on the Home screen top-right.
  - **Celebration Overlay:** Reuse `color-playbox`'s tappable celebratory star/confetti burst overlay on round completion, with gentle ~3.2s auto-advance (cancelled/deferred if the child taps `◀` / `↻` / `▶`, navigates home, or changes range).

---

### 5.2 Game 1 — Rainbow Stepping Stones (`1–50`)
- **User decisions:**
  - Chosen over tray counting to match her `1–50` counting ability and practice number sequences / counting-on.
  - Colorful, zero-failure, muted-friendly with optional spoken numbers.
- **Our calls:**
  - **Range Pills in Top Bar:** Four bright pill buttons — `1–10`, `11–20`, `21–30`, `31–50`.
    - Defaults to `1–10` on entry for an immediate confidence-building warm-up, with 1-tap switching to any band anytime.
    - Clicking `▶` cycles smoothly through a curated sequence of rounds within the active band (wrapping cleanly or naturally continuing with fresh variety).
  - **Bridge Layout & Round Progression:**
    - A bright pond/meadow card displays **5 consecutive numbered stepping stones** arranged in a gentle playful arc (`n, n+1, n+2, n+3, n+4`, all within `[1, 50]`).
    - **Curated Decade Bridges:** Each band intentionally highlights tricky decade crossings — e.g., `8, 9, 10, 11, 12` (at the top of `1–10`/`11–20`), `18, 19, 20, 21, 22`, `28, 29, 30, 31, 32`, `38, 39, 40, 41, 42`, and `46, 47, 48, 49, 50` — alongside everyday mid-band runs.
    - **1-Gap → 2-Gap Progression:** Rounds 1–2 in a band have **1 missing stone** (never the first stone, so she always has at least one visible anchor number before the gap). Starting at round 3+ in a band, rounds alternate between **1 missing stone** and **2 missing stones** (non-first positions, filled left-to-right; the currently active gap pulses warmly with a glowing golden ring and `?`).
  - **Animated Frog:**
    - A friendly chunky SVG frog starts on the stone immediately preceding the first gap (or hops in from the left bank onto the initial anchor stones when the round loads).
    - When she fills the active gap correctly, the stone snaps in with a bouncy pop + water ripple, and the frog leaps smoothly onto the newly placed stone (and continues hopping across any already-present stones until it reaches either the next gap or the finish).
    - Filling the last gap triggers a joyous multi-hop to the end of the bridge + victory jump + `CelebrationOverlay`!
  - **Answer Stone Tray (Bottom):**
    - Always shows **3 large chunky stone tiles** (`>= 96×96px`), randomly ordered, each in a distinct bright `TODDLER_PALETTE` color:
      - In a 1-gap round: `1` correct stone + `2` nearby distractors (chosen within `±1..±4` of the target, clamped to `[1, 50]`, never duplicating any visible stone on the bridge or each other).
      - In a 2-gap round: both needed stones + `1` nearby distractor (so the tray stays clean at 3 big choices; after the first gap is filled, the 2 remaining tray stones stay in place while the second gap becomes active).
  - **Dual Forgiving Input (Tap OR Drag):**
    - **Tap** a tray stone to immediately try it for the active gap, OR **drag** it over the active gap (generous magnetic snap zone: drop center within `96px` of the active gap center, or bounding-box overlap with `24px` padding).
    - Dropping a stone far away in open pond space simply springs it back smoothly without triggering a miss cue.
  - **Zero-Failure Feedback & Interactive Exploration:**
    - Tapping or dropping an incorrect stone onto the gap gently **wiggles** the stone (no red X), plays a soft wooden boing (if audio ON), and runs a quick **visual count-up ripple** across the anchor stones leading into the gap (pulsing each preceding stone `18 → 19 → ?`, and if audio ON, speaking `"eighteen, nineteen..."` as a gentle cue). After 2 misses on the same gap, the matching stone in the tray gives a warm encouraging pulse/glow.
    - **Tapping any already-placed stone** on the bridge gives it a cheerful bounce (and speaks its number aloud if audio ON), letting her explore 2-digit numbers freely.

---

### 5.3 Game 2 — Rainbow Bowl Add (Sums `2–10`)
- **User decisions:**
  - Concrete two-group visual combining into a central rainbow bowl, followed by picking the total from 3 chunky number cards.
  - Colorful, forgiving, zero-failure, muted-friendly with optional audio.
- **Our calls:**
  - **Range Pills in Top Bar:** Two bright pill buttons — `1–5` (sums `2` through `5`, default) and `6–10` (sums `6` through `10`, mixing in varied addend pairs like `3+3`, `4+2`, `5+2`, `4+4`, `5+3`, `6+3`, `5+5`, `7+3`).
    - All addends are `>= 1` (`1+1` up to `5+5` / `7+3`), so both bowls always have visible colorful treats.
  - **Visual Treat Pairs:**
    - Each round pairs **two distinct high-contrast colors & chunky inline SVG treats** (e.g., Coral Red strawberries + Sky Blue blueberries; Marigold stars + Purple grapes; Lime apples + Tangerine oranges; Magenta hearts + Emerald gems) so the two addends remain visually distinguishable even after combining inside the bowl.
  - **2-Beat Concrete Interaction Flow:**
    - **Beat 1 — Combine the Two Groups:**
      - Upper stage shows **Left Dish** (`A` treats in Color 1, large colored numeral `A` below) + glowing **`+`** badge + **Right Dish** (`B` treats in Color 2, large colored numeral `B` below).
      - Center stage shows a wide, smiling **Rainbow Bowl** flanked by `= ?` (or equation strip `A + B = ?` at the top of the card that stays visible throughout).
      - **Forgiving multi-way combine:** She can **tap any individual treat**, **drag any treat** into the bowl (generous snap zone covering the bowl), OR **tap the big glowing `+` button** to hop the next unmoved treat in!
      - Each moved treat appears inside the bowl in a **tidy structured layout** (1 neat row for `<= 5` items, or 2 neat rows of up to 5 items for `6–10` items — like an implicit ten-frame so even `8`, `9`, or `10` treats are super easy to count at a glance and never overlap!). Left-group treats fill first in Color 1, right-group treats follow in Color 2 so she sees the two parts inside the whole.
      - Each landing treat pops a **big bouncy count badge** (`1`, `2`, `3`...) briefly above the bowl (and if audio ON, plays an ascending pentatonic chime + speaks `"one"`, `"two"`, `"three"`).
    - **Beat 2 — Pick the Total:**
      - Once all `A + B` treats are in the bowl, the `+` pulse rests and **3 chunky colorful number cards** (`>= 96×96px`) animate smoothly into the bottom tray: the exact sum `A + B` plus `2` nearby distractors (within `[2, 10]`, unique, prioritizing `±1` and `±2` so choices feel real without crowding).
      - **Interactive Recounting:** All treats sitting in the bowl remain tappable during Beat 2 — tapping any treat bounces it and shows its count position (`1..N`, speaking it aloud if audio ON).
      - **Correct Answer:** Tapping the right number card transforms the equation into vivid rainbow color (`2 + 1 = 3`), makes the bowl do a happy bounce/smile, launches `CelebrationOverlay` confetti, plays a celebratory chord + speaks `"two plus one equals three!"` (if audio ON), and gently auto-advances after ~3.2s (or immediately on `▶`).
      - **Zero-Failure Feedback:** Tapping a non-matching number card gently wiggles that card (no red X) and runs a sequential pulse across the treats inside the bowl (`1, 2, 3...`) so she can visually recount. After 2 gentle misses on the same round, the matching number card gets a warm encouraging glow and subtle matching dot row underneath its digit.

---

### 5.4 Offline Sound & Speech Engine (`soundEngine.ts`)
- **User decision:** Muted by default; optional audio toggle enables both soft chimes and spoken numbers/equations.
- **Our calls:**
  - **Default OFF per launch:** `audioEnabled` starts `false` in app state on every launch (not persisted to `localStorage`), preventing accidental noise on flights or in quiet rooms.
  - **Web Audio API Chimes (`AudioContext`):**
    - Created and resumed lazily inside the first user tap after audio is toggled ON (satisfying iPadOS Safari gesture unlock rules).
    - Clean synthesized tones (no MP3/WAV assets needed, zero precache bloat):
      - `playStepNote(stepIndex)`: soft marimba-like triangle+sine blip stepping up a C-major pentatonic scale (`C5, D5, E5, G5, A5, C6...`) for counting and frog hops.
      - `playWiggle()`: soft low wooden boop (gentle, never harsh or buzzer-like).
      - `playCelebrate()`: cheerful 4-note ascending major arpeggio (`C5 → E5 → G5 → C6`).
  - **Offline Speech Synthesis (`window.speechSynthesis`):**
    - Speaks concise toddler-friendly phrases when audio is ON:
      - Stepping Stones: single number on stone tap/placement (`"19"`), brief lead-in cue on gentle miss (`"17, 18"`), celebratory number/finish (`"20!"`).
      - Rainbow Bowl Add: running count on treat drop (`"1"`, `"2"`, `"3"`), full equation on completion (`"2 plus 1 equals 3!"`).
    - Always calls `speechSynthesis.cancel()` right before speaking a new utterance so rapid toddler tapping stays snappy and never queues a slow voice backlog.
    - Strictly guarded (`typeof window !== 'undefined' && 'speechSynthesis' in window` + `try/catch`) so unsupported browsers or Safari PWA quirks fail silently without affecting visuals or game state.

---

## 6. Technical Architecture & Deployment *(Our Calls)*

- **Stack:** Vite 6 + React 19 + TypeScript 5 + `vite-plugin-pwa` (Workbox) + Vitest + `@testing-library/react` + `jsdom` (matching `color-playbox`'s exact tooling and scripts).
- **Offline PWA Configuration:**
  - `base: '/math-playbox/'` in `vite.config.ts`.
  - Manifest: `name: 'Math Playbox'`, `short_name: 'Math Play'`, `start_url: '/math-playbox/'`, `scope: '/math-playbox/'`, `display: 'standalone'`, `orientation: 'any'`, `background_color: '#FFFBF2'`, `theme_color: '#FFFBF2'`, custom bright SVG + PNG icons (`192×192`, `512×512`, `180×180` Apple touch icon).
  - Workbox `globPatterns: ['**/*.{js,css,html,svg,png,ico}']` so every runtime asset works offline immediately after first load.
  - iPadOS standalone meta tags (`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, viewport `maximum-scale=1.0, user-scalable=no, viewport-fit=cover`).
- **iPad Touch & Viewport Lockdown:**
  - Fixed root (`position: fixed; inset: 0; overflow: hidden; touch-action: none; overscroll-behavior: none; -webkit-user-select: none; -webkit-touch-callout: none;`).
  - Safe-area inset padding (`env(safe-area-inset-*)`).
- **GitHub Repository & Automated Deployment:**
  - Create public GitHub repo `rainyramen7/math-playbox` using `gh` CLI (zero personal info).
  - GitHub Actions workflow (`.github/workflows/deploy.yml`) building and deploying `dist/` to GitHub Pages on push to `main`.
  - Include a concise iPad Home Screen + Airplane Mode + Guided Access setup section in `README.md`.

---

## 7. Left to the Builder

The following implementation details are intentionally left to the builder's engineering judgment:
- Exact inline SVG path geometry for the frog, lily pads/pond backdrop, fruit/treat shapes, smiling rainbow bowl, home tiles, and app icons (visually verified before deployment).
- Exact curated round tables, distractor selection edge-case helpers, and CSS animation keyframes/durations.
- Exact Web Audio oscillator envelopes, gain levels, and speech-voice selection heuristics.
- Internal module layout (`src/modes/stones/*`, `src/modes/add/*`, `src/audio/*`, `src/components/*`), unit/component test suites, and Playwright/browser visual verification setup.
