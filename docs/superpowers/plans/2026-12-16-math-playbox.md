# Math Playbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Math Playbox**, an offline-first, muted-by-default iPad PWA with two colorful toddler math games — **Rainbow Stepping Stones (`1–50`)** and **Rainbow Bowl Add (sums `2–10`)** — plus an optional offline chime + speech toggle, published to GitHub Pages at `/math-playbox/`.

**Architecture:** Standalone Vite 6 + React 19 + TypeScript 5 + `vite-plugin-pwa` (Workbox) app mirroring `rainyramen7/color-playbox`. Pure TypeScript state machines drive both games (`stonesLogic.ts`, `addLogic.ts`), rendered via crisp inline SVGs and GPU-composited CSS animations inside an iPad touch-locked shell, paired with a browser-guarded Web Audio + `speechSynthesis` engine that starts muted every launch.

**Tech Stack:** React 19, TypeScript 5, Vite 6, `vite-plugin-pwa` (Workbox), Vitest 3, `@testing-library/react`, `jsdom`, GitHub Actions + GitHub Pages (`gh` CLI).

**Spec:** [2026-12-16-math-playbox-design.md](file:///Users/ganesh/Documents/Android%20Apps/math-playbox/docs/superpowers/specs/2026-12-16-math-playbox-design.md)

## Global Constraints

- Local workspace path: `/Users/ganesh/Documents/Android Apps/math-playbox`; GitHub repo: `rainyramen7/math-playbox`; GitHub Pages base/start_url/scope: `'/math-playbox/'`.
- Target viewport: 8-inch iPad landscape-first (`1133×744` CSS px) with responsive portrait (`744×1133`) layout; zero horizontal/vertical overflow, pinch-zoom, double-tap zoom, or text selection (`touch-action: none`, `overscroll-behavior: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`).
- Touch targets `>= 64px` (top bar buttons `68×68px`, primary game stone/number cards `>= 96×96px`), active drag locked to a single `pointerId`.
- Visual style matches `color-playbox`: warm cream `#FFFBF2`, dark ink `#2D2A32`, 10-swatch `TODDLER_PALETTE`, native iPadOS rounded font stack (`ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, -apple-system, sans-serif`), zero external runtime fonts/images/audio/analytics/personal data.
- Audio starts strictly **OFF (`false`) on every fresh launch** (in-memory only, never persisted to `localStorage`); zero red X or buzzer failure states anywhere; auto-advance ~3.2s after celebration (cancelled immediately on manual nav/range/reset/home).
- All animations GPU-composited (`transform`, `opacity`) only.

## Review Focus

1. **Audio leak or browser crash on unsupported Safari/PWA speech APIs:** While muted, zero `AudioContext` or `speechSynthesis` calls may fire; when unmuted, rapid tapping must cancel prior utterances (`speechSynthesis.cancel()`) and missing/throwing audio or speech APIs must fail silently without stalling play (pinned in Task 2).
2. **Boundary & decade-crossing stone generation (`1` and `50`):** `createStonesRound` must never generate stone values `< 1` or `> 50`, must never gap index `0`, and must never produce duplicate distractors or distractors already visible on the bridge (pinned in Task 4).
3. **Open-pond drag release vs. wrong-gap drop in Stepping Stones:** Dragging a stone and dropping it far away in open pond space must cancel cleanly (zero miss increment, zero wiggle/boing), whereas dropping on the active gap with a wrong number triggers gentle miss feedback (pinned in Task 4 & Task 5).
4. **Rapid multi-tap idempotency & 10-item layout in Rainbow Bowl Add:** Rapidly tapping the same treat twice or mashing `+` after all items are moved must never double-count or exceed `a + b`; sums up to `10` must stay cleanly structured in 5-per-row slots with unique answer choices in `[2, 10]` (pinned in Task 6 & Task 7).
5. **Stale auto-advance timers across navigation/range switches:** Switching range pills, tapping `◀`/`↻`/`▶`, or returning Home during a celebration must cancel the pending ~3.2s auto-advance timer so a stale round never overwrites the new screen (pinned in Task 5 & Task 7).

---

## File Structure

- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore` — Vite/React/TS/Vitest/Workbox PWA build and test config.
- `public/icons/icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` — Custom Math Playbox icons for iPad Home Screen & manifest.
- `src/palette.ts` — Shared 10-swatch `TODDLER_PALETTE` and deterministic-friendly color helpers.
- `src/audio/soundEngine.ts` — Muted-by-default Web Audio chime synthesizer + guarded `speechSynthesis` speaker.
- `src/components/HomeButton.tsx`, `AudioToggleButton.tsx`, `NavArrowButton.tsx`, `CelebrationOverlay.tsx` — Shared toddler-sized shell chrome & confetti burst overlay.
- `src/styles/global.css` — iPad touch-lock viewport CSS, shared top bar, Home tiles, and GPU keyframes for both games.
- `src/modes/stones/stonesLogic.ts` — Pure state machine, curated decade-bridge rounds, distractor generator, and drop geometry for Rainbow Stepping Stones (`1–50`).
- `src/modes/StonesMode.tsx` — Interactive pond, 5 lily pads, hopping SVG frog, tap/drag stone tray, and celebration flow.
- `src/modes/add/addLogic.ts` — Pure state machine, curated `1–5` & `6–10` addend rounds, bowl move logic, answer choices, and drop geometry for Rainbow Bowl Add.
- `src/modes/add/treatSvgs.tsx` — Chunky inline SVG treat illustrations (strawberry, blueberry, star, grape, apple, orange, heart, gem) and smiling Rainbow Bowl SVG.
- `src/modes/AddMode.tsx` — Two-beat combine + pick-the-total stage with tap/drag/`+` input, 5-per-row bowl slots, recounting, and celebration flow.
- `src/App.tsx`, `src/main.tsx` — Root app switching between Home, Stepping Stones, and Rainbow Bowl Add with shared audio state.
- `.github/workflows/deploy.yml`, `README.md` — Automated GitHub Pages CI/CD and iPad flight/offline setup guide.

---

### Task 1: Project Scaffold, PWA Configuration, Palette & Icons

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `public/icons/icon.svg`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png`
- Create: `src/palette.ts`, `src/__tests__/setup.ts`
- Test: `src/__tests__/pwa-config.test.ts`, `src/__tests__/palette.test.ts`

**Interfaces:**
- Consumes: none
- Produces:
  - `ColorSwatch` (`{ id: string; name: string; hex: string; lightHex: string }`)
  - `TODDLER_PALETTE: readonly ColorSwatch[]` (10 bright swatches matching `color-playbox`)
  - `pickNextBrightColor(previousHex?: string, rng?: () => number): ColorSwatch`
  - `pickContrastingPair(seed: number): [ColorSwatch, ColorSwatch]`

- [ ] **Step 1: Initialize git repo and project config files**

Create `package.json` (React 19, Vite 6, TypeScript 5.8, `vite-plugin-pwa`, Vitest 3, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`), `tsconfig.json` (strict, `jsx: "react-jsx"`, `noUnusedLocals`, `noUnusedParameters`), `.gitignore` (`node_modules`, `dist`, `.DS_Store`), `index.html` (iPad standalone meta tags, `/math-playbox/icons/*`, title `Math Playbox`), and `src/__tests__/setup.ts` (imports `@testing-library/jest-dom/vitest`). Run `git init -b main` and `npm install`.

- [ ] **Step 2: Write failing tests for PWA config and palette**

Create `src/__tests__/pwa-config.test.ts`:
- `test('vite config pins /math-playbox/ base, standalone manifest, and offline Workbox globPatterns')`: reads `vite.config.ts` and `index.html` and asserts `base: '/math-playbox/'`, `name: 'Math Playbox'`, `short_name: 'Math Play'`, `start_url: '/math-playbox/'`, `scope: '/math-playbox/'`, `display: 'standalone'`, `globPatterns` includes `js,css,html,svg,png,ico`, and `index.html` includes `apple-mobile-web-app-capable`, `viewport-fit=cover`, and `/math-playbox/icons/apple-touch-icon.png`.
- `test('PWA icon assets exist on disk')`: asserts `public/icons/icon.svg`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png` exist and are non-empty.

Create `src/__tests__/palette.test.ts`:
- `test('TODDLER_PALETTE exposes 10 distinct bright swatches')`
- `test('pickNextBrightColor never repeats previousHex')`
- `test('pickContrastingPair returns two distinct, non-adjacent swatches for every seed 0..20')`

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL (`vite.config.ts`, icons, and `src/palette.ts` not created yet).

- [ ] **Step 4: Implement `vite.config.ts`, `src/palette.ts`, and PWA icons**

- Write `vite.config.ts` with `base: '/math-playbox/'`, `VitePWA` manifest (`Math Playbox` / `Math Play`, `#FFFBF2`, `display: 'standalone'`, `orientation: 'any'`, icons `192x192` & `512x512` `any maskable`), Workbox `globPatterns: ['**/*.{js,css,html,svg,png,ico}']`, and Vitest `jsdom` config.
- Write `src/palette.ts` implementing `TODDLER_PALETTE`, `pickNextBrightColor`, and `pickContrastingPair(seed)` (picks index `i` and `(i + 4) % len` for guaranteed high visual contrast).
- Create playful Math Playbox `public/icons/icon.svg` (bright rounded tile with colorful `1 + 2` blocks & sparkle star) and render crisp PNGs (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png` at `180×180`) using macOS `sips` / `qlmanage` or a tiny Node/canvas/SVG rasterizer script (remove any temporary script afterward).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS (all tests in `pwa-config.test.ts` and `palette.test.ts` green).

- [ ] **Step 6: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json vite.config.ts index.html public/icons src/palette.ts src/__tests__/setup.ts src/__tests__/pwa-config.test.ts src/__tests__/palette.test.ts docs/superpowers
git commit -m "chore: scaffold Math Playbox PWA, palette, and icons"
```

---

### Task 2: Offline Sound & Speech Engine (`src/audio/soundEngine.ts`)

**Files:**
- Create: `src/audio/soundEngine.ts`
- Test: `src/__tests__/soundEngine.test.ts`

**Interfaces:**
- Consumes: browser `AudioContext` / `webkitAudioContext` and `window.speechSynthesis` (optional, feature-detected)
- Produces:
  - `export interface SoundEngine { isEnabled(): boolean; setEnabled(enabled: boolean): void; playStepNote(stepIndex: number): void; playWiggle(): void; playCelebrate(): void; speak(text: string): void; stopSpeech(): void; }`
  - `export function createSoundEngine(env?: SoundEnv): SoundEngine`
  - `export const soundEngine: SoundEngine`

- [ ] **Step 1: Write failing tests in `src/__tests__/soundEngine.test.ts`**

Write tests pinning:
- `test('starts muted by default and ignores localStorage')`: `createSoundEngine().isEnabled() === false`; calling `playStepNote(0)`, `playWiggle()`, `playCelebrate()`, and `speak('19')` while muted invokes zero `AudioContext` constructors and zero `speechSynthesis.speak` calls.
- `test('setEnabled(true) enables synthesized chimes and speech; setEnabled(false) cancels active speech')`: verifies oscillator creation on `playStepNote` (ascending pentatonic frequencies for steps 0, 1, 2), `playWiggle`, `playCelebrate` (4 notes), and `speak('two plus one equals three')`; verifies `setEnabled(false)` calls `speechSynthesis.cancel()`.
- `test('rapid speak() calls cancel previous utterance before speaking latest')`: calling `speak('1')`, `speak('2')`, `speak('3')` calls `cancel()` before each `speak()` so speech never builds a backlog.
- `test('missing or throwing AudioContext and speechSynthesis degrade silently')`: when both APIs are absent or throw errors, all methods resolve cleanly without throwing.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/soundEngine.test.ts`
Expected: FAIL (`Cannot find module '../audio/soundEngine'`).

- [ ] **Step 3: Implement `src/audio/soundEngine.ts`**

- Implement `createSoundEngine(env?: SoundEnv)` with injectable `AudioContext` ctor and `speechSynthesis` (defaulting to `window` globals when present) for deterministic unit tests.
- Lazy-create and `resume()` `AudioContext` inside play calls only when `enabled === true`.
- C-major pentatonic scale frequencies (`[523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51]`), soft triangle+sine decay envelopes (`gain <= 0.16`), gentle low `220Hz -> 185Hz` wooden boop for `playWiggle()`, 4-note arpeggio `C5 -> E5 -> G5 -> C6` for `playCelebrate()`.
- `speak(text)`: guards availability, calls `cancel()`, constructs `SpeechSynthesisUtterance(text)` with `lang = 'en-US'`, `rate = 0.92`, `pitch = 1.08`, wraps in `try/catch`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/soundEngine.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/audio/soundEngine.ts src/__tests__/soundEngine.test.ts
git commit -m "feat: add muted-by-default offline chime and speech engine"
```

---

### Task 3: Shared Shell Components, Global Styles & Home Screen

**Files:**
- Create: `src/components/HomeButton.tsx`, `src/components/AudioToggleButton.tsx`, `src/components/NavArrowButton.tsx`, `src/components/CelebrationOverlay.tsx`
- Create: `src/styles/global.css`, `src/App.tsx`, `src/main.tsx`
- Test: `src/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: `TODDLER_PALETTE` from `src/palette.ts`, `soundEngine` from `src/audio/soundEngine.ts`
- Produces:
  - `HomeButton({ onHome: () => void })`
  - `AudioToggleButton({ enabled: boolean; onToggle: () => void })`
  - `NavArrowButton({ direction: 'prev' | 'next'; ariaLabel: string; pulse?: boolean; onClick: () => void })`
  - `CelebrationOverlay({ active: boolean; onParticlePop?: () => void })`
  - `AppMode = 'home' | 'stones' | 'add'`
  - `App()` managing `mode` and `audioEnabled` (starting `false`, synced to `soundEngine.setEnabled`), rendering placeholder/mounted game views for `'stones'` and `'add'` (wired to real `StonesMode` and `AddMode` in Tasks 5 and 7).

- [ ] **Step 1: Write failing tests in `src/__tests__/App.test.tsx`**

- `test('renders 2 visual game tiles on Home screen and audio toggle starts muted')`: asserts buttons with `aria-label="Rainbow Stepping Stones"` and `aria-label="Rainbow Bowl Add"`, no Home button visible on Home screen, and Audio Toggle has `aria-pressed="false"`.
- `test('toggling audio updates aria-pressed and syncs soundEngine')`: clicking Audio Toggle sets `aria-pressed="true"` and `soundEngine.isEnabled() === true`; clicking again turns it back to `false`.
- `test('navigating into a game shows Home button and returning Home stops speech')`: clicking either tile mounts that game view and shows `aria-label="Home"`; clicking Home returns to Home tiles and calls `soundEngine.stopSpeech()`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/App.test.tsx`
Expected: FAIL (`App.tsx` does not exist yet).

- [ ] **Step 3: Implement shared components, `src/styles/global.css`, `src/App.tsx`, and `src/main.tsx`**

- Implement `HomeButton`, `AudioToggleButton` (`68×68px` fixed top-right, muted slash speaker vs. glowing emerald/marigold speaker with sound waves), `NavArrowButton`, and `CelebrationOverlay` (24 tappable stars/circles/hearts matching `color-playbox`).
- Write `src/styles/global.css` with full iPad touch/viewport lockdown, warm cream radial-glow background, balanced 2-tile Home grid (side-by-side landscape, stacked portrait), shared top bar (padded left for Home button and right for Audio button so controls never collide), pill styles (`>= 64px` high), and GPU keyframes.
- Write `src/App.tsx` with rich custom inline SVG illustrations on both Home tiles (frog + `18 · ? · 20` lily pads; strawberries + blueberries + `+` + rainbow bowl) and temporary stub exports or clean wiring ready for Tasks 5 & 7. Write `src/main.tsx` mounting `<App />` with `StrictMode`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/App.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components src/styles/global.css src/App.tsx src/main.tsx src/__tests__/App.test.tsx
git commit -m "feat: add Math Playbox shell, Home screen, and audio toggle"
```

---

### Task 4: Game 1 Logic — Rainbow Stepping Stones (`src/modes/stones/stonesLogic.ts`)

**Files:**
- Create: `src/modes/stones/stonesLogic.ts`
- Test: `src/__tests__/stonesLogic.test.ts`

**Interfaces:**
- Consumes: `ColorSwatch`, `TODDLER_PALETTE` from `src/palette.ts`
- Produces:
  - `export type StoneRange = '1-10' | '11-20' | '21-30' | '31-50'`
  - `export const STONE_RANGES: readonly StoneRange[]`
  - `export interface Rect { left: number; top: number; width: number; height: number }`
  - `export interface BridgeStone { index: number; value: number; isGap: boolean; filled: boolean; color: ColorSwatch }`
  - `export interface StoneChoice { id: string; value: number; color: ColorSwatch; used: boolean }`
  - `export interface StonesRound { range: StoneRange; roundIndex: number; stones: BridgeStone[]; choices: StoneChoice[]; activeGapIndex: number | null; frogIndex: number; missesOnCurrentGap: number; complete: boolean }`
  - `export interface PlaceStoneResult { round: StonesRound; outcome: 'correct' | 'wrong' | 'ignored'; placedValue?: number; cueValues?: number[]; shouldHint?: boolean }`
  - `export function createStonesRound(range: StoneRange, roundIndex: number, rng?: () => number): StonesRound`
  - `export function tryPlaceStone(round: StonesRound, choiceId: string): PlaceStoneResult`
  - `export function evaluateStoneDrop(choiceRect: Rect, gapRect: Rect): 'snap' | 'cancel'`

- [ ] **Step 1: Write failing tests in `src/__tests__/stonesLogic.test.ts`**

Write tests pinning:
- `test('every range generates 5 consecutive stones clamped strictly within [1, 50] and never gaps index 0')`: checks rounds `0..15` across all 4 ranges (`1-10`, `11-20`, `21-30`, `31-50`).
- `test('curated rounds include decade bridges 18-22, 28-32, 38-42, and 46-50')`: asserts decade-crossing sequences appear in the curated tables for `11-20`, `21-30`, and `31-50`.
- `test('rounds 0-1 have 1 gap and later rounds alternate 1 and 2 gaps, always with 3 unique choices in [1, 50]')`: asserts tray always has 3 unique choices, none duplicating visible bridge stones, and containing every missing gap value.
- `test('tryPlaceStone fills active gap left-to-right, advances frog across filled stones, and completes round')`: tests both 1-gap and 2-gap rounds; verifies `frogIndex` starts right before the first gap, leaps across any consecutive filled stones after placement, and finishes at index `4` with `complete === true`.
- `test('wrong choice returns cueValues of preceding stones and sets shouldHint after 2 misses without altering gaps')`: verifies 1st miss (`shouldHint: false`, `cueValues` = anchor stones before active gap) and 2nd miss (`shouldHint: true`).
- `test('evaluateStoneDrop snaps within 96px center distance or 24px padded overlap, and cancels cleanly in open pond space')`: verifies near drop -> `'snap'`, far pond drop -> `'cancel'`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/stonesLogic.test.ts`
Expected: FAIL (`Cannot find module '../modes/stones/stonesLogic'`).

- [ ] **Step 3: Implement `src/modes/stones/stonesLogic.ts`**

- Curated round tables per range (6–8 varied 5-stone runs per range, foregrounding decade crossings like `8..12`, `18..22`, `28..32`, `38..42`, `46..50` and wrapping cleanly modulo table length).
- Deterministic-friendly distractor generator picking nearby offsets (`±1, ±2, ±3, ±4`, falling back outward within `[1, 50]`) avoiding all visible bridge values and already-chosen tray values, then shuffling the 3 choices with `rng`.
- `frogIndex` helper finding the last consecutive filled stone before `activeGapIndex` (or `4` when complete).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/stonesLogic.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/stones/stonesLogic.ts src/__tests__/stonesLogic.test.ts
git commit -m "feat: add Rainbow Stepping Stones game logic and decade-bridge rounds"
```

---

### Task 5: Game 1 UI — `StonesMode` (`src/modes/StonesMode.tsx`)

**Files:**
- Create: `src/modes/StonesMode.tsx`
- Modify: `src/App.tsx`, `src/styles/global.css`
- Test: `src/__tests__/StonesMode.test.tsx`

**Interfaces:**
- Consumes: `stonesLogic.ts`, `soundEngine`, `NavArrowButton`, `CelebrationOverlay`
- Produces: `export function StonesMode(): JSX.Element` mounted by `App` when `mode === 'stones'`.

- [ ] **Step 1: Write failing tests in `src/__tests__/StonesMode.test.tsx`**

- `test('renders 5 bridge stones, frog, range pills (1-10..31-50), and 3 stone choices')`: asserts default range `1-10` active, active `?` gap rendered, and 3 tray buttons present.
- `test('tapping correct stone fills gap, advances frog, and celebrates on round completion')`: taps the matching tray button(s), asserts `data-testid="celebration-overlay"` appears and `Next` button pulses.
- `test('tapping wrong stone wiggles it without failing, pulses cue stones, and hints correct stone after 2 misses')`: taps wrong choice twice and asserts the correct tray stone gains the hint class (`stone-choice--hint`) while gap remains open.
- `test('switching range pill to 31-50 loads a 31-50 sequence and cancels pending celebration auto-advance timer')`: uses fake timers (`vi.useFakeTimers()`), completes a `1-10` round, switches to `31-50` before 3.2s, advances timers by 5000ms, and verifies the round stays on `31-50` round 0 (never overwritten by stale timer).
- `test('tapping an already-placed stone speaks its number when audio is enabled')`: enables `soundEngine`, spies on `soundEngine.speak`, taps stone 0, verifies `speak` called with its numeral string.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/StonesMode.test.tsx`
Expected: FAIL (`Cannot find module '../modes/StonesMode'`).

- [ ] **Step 3: Implement `src/modes/StonesMode.tsx`, add Stones CSS in `src/styles/global.css`, and wire into `src/App.tsx`**

- Top bar: `NavArrowButton` (`prev`), 4 colorful range pills (`1–10`, `11–20`, `21–30`, `31–50`), `↻` Replay button, `NavArrowButton` (`next`, pulses on complete).
- Pond card: soft aqua pond backdrop with gentle SVG lily-pad curves, 5 stepping stones positioned along a slight arc, animated chunky SVG frog positioned over `frogIndex` with parabolic GPU hop animation (`translate3d` + `scaleY`), pulsing golden `?` active gap.
- Bottom tray: 3 chunky stone buttons supporting both **tap** (pointer up with `< 12px` travel) and **pointer-ID-locked drag** (evaluating `evaluateStoneDrop` against the active gap rect; `'cancel'` springs back silently, `'snap'` runs `tryPlaceStone`).
- Audio hooks: `playStepNote` + `speak(String(val))` on placement/placed-stone tap; `playWiggle` + `speak(cueValues.join(', '))` on miss; `playCelebrate` + `speak(String(lastValue))` on completion.
- Clean `clearTimeout` on unmount, range change, `◀`/`↻`/`▶`, and particle pop deferral.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/StonesMode.test.tsx src/__tests__/App.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/StonesMode.tsx src/App.tsx src/styles/global.css src/__tests__/StonesMode.test.tsx
git commit -m "feat: implement Rainbow Stepping Stones UI with hopping frog and tap/drag input"
```

---

### Task 6: Game 2 Logic — Rainbow Bowl Add (`src/modes/add/addLogic.ts`)

**Files:**
- Create: `src/modes/add/addLogic.ts`
- Test: `src/__tests__/addLogic.test.ts`

**Interfaces:**
- Consumes: `ColorSwatch`, `pickContrastingPair` from `src/palette.ts`
- Produces:
  - `export type AddRange = '1-5' | '6-10'`
  - `export const ADD_RANGES: readonly AddRange[]`
  - `export type TreatKind = 'strawberry' | 'blueberry' | 'star' | 'grape' | 'apple' | 'orange' | 'heart' | 'gem'`
  - `export interface AddItem { id: string; side: 'left' | 'right'; indexInGroup: number; treat: TreatKind; color: ColorSwatch; inBowl: boolean; bowlOrder: number | null }`
  - `export interface AddChoice { value: number; color: ColorSwatch }`
  - `export interface AddRound { range: AddRange; roundIndex: number; leftCount: number; rightCount: number; sum: number; leftColor: ColorSwatch; rightColor: ColorSwatch; leftTreat: TreatKind; rightTreat: TreatKind; items: AddItem[]; movedCount: number; phase: 'combine' | 'pick' | 'complete'; choices: AddChoice[]; misses: number }`
  - `export interface MoveItemResult { round: AddRound; movedItem: AddItem | null; newCount: number }`
  - `export interface PickSumResult { round: AddRound; outcome: 'correct' | 'wrong' | 'ignored'; shouldHint: boolean }`
  - `export function createAddRound(range: AddRange, roundIndex: number, rng?: () => number): AddRound`
  - `export function moveItemToBowl(round: AddRound, itemId: string): MoveItemResult`
  - `export function moveNextItemToBowl(round: AddRound): MoveItemResult`
  - `export function tryPickSum(round: AddRound, value: number): PickSumResult`
  - `export function evaluateBowlDrop(itemRect: { left: number; top: number; width: number; height: number }, bowlRect: { left: number; top: number; width: number; height: number }): boolean`

- [ ] **Step 1: Write failing tests in `src/__tests__/addLogic.test.ts`**

Write tests pinning:
- `test('range 1-5 produces sums in [2, 5] and range 6-10 produces sums in [6, 10], with both addends >= 1 and contrasting treats/colors')`: checks rounds `0..15` in both ranges.
- `test('choices always contain exact sum plus 2 unique nearby distractors in [2, 10]')`: checks every round across both ranges.
- `test('moveItemToBowl is idempotent on duplicate taps and transitions to pick phase once all items are in bowl')`: moving the same `itemId` twice ignores the second move (`movedItem === null`, `movedCount` unchanged); moving all `leftCount + rightCount` items sets `phase = 'pick'`.
- `test('moveNextItemToBowl moves left items then right items and safely no-ops once combine phase finishes')`: verifies mashing `+` past `sum` never exceeds `sum` or mutates state.
- `test('tryPickSum ignores taps during combine phase, hints after 2 misses in pick phase, and completes on exact sum')`
- `test('evaluateBowlDrop accepts drops within 28px padded bowl bounds and rejects far drops')`

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/addLogic.test.ts`
Expected: FAIL (`Cannot find module '../modes/add/addLogic'`).

- [ ] **Step 3: Implement `src/modes/add/addLogic.ts`**

- Curated pair tables:
  - `'1-5'`: `[1,1], [2,1], [1,2], [2,2], [3,1], [1,3], [3,2], [2,3], [4,1], [1,4]`
  - `'6-10'`: `[3,3], [4,2], [5,1], [4,3], [5,2], [4,4], [5,3], [6,2], [5,4], [6,3], [5,5], [7,3], [6,4]`
- Distinct color/treat pairing per round so left & right groups remain immediately separable inside the bowl.
- Structured bowl ordering (`left` items precede `right` items when rendered in the bowl, or track arrival `bowlOrder` while grouping left-then-right visually so parts inside the whole stay crystal clear — let's keep `bowlOrder` sequential `1..N` for count badges and display left items in Color 1 followed by right items in Color 2 inside the 5-per-row ten-frame grid!).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/addLogic.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/add/addLogic.ts src/__tests__/addLogic.test.ts
git commit -m "feat: add Rainbow Bowl Add game logic for sums 2-10"
```

---

### Task 7: Game 2 UI — `AddMode` (`src/modes/AddMode.tsx`) & Treat/Bowl SVGs

**Files:**
- Create: `src/modes/add/treatSvgs.tsx`, `src/modes/AddMode.tsx`
- Modify: `src/App.tsx`, `src/styles/global.css`
- Test: `src/__tests__/AddMode.test.tsx`

**Interfaces:**
- Consumes: `addLogic.ts`, `soundEngine`, `NavArrowButton`, `CelebrationOverlay`
- Produces:
  - `TreatSvg({ kind: TreatKind; hex: string; lightHex: string; size?: number })`
  - `RainbowBowlSvg({ celebrating?: boolean })`
  - `AddMode()` mounted by `App` when `mode === 'add'`.

- [ ] **Step 1: Write failing tests in `src/__tests__/AddMode.test.tsx`**

- `test('renders equation strip, two color-coded dishes, glowing + button, and rainbow bowl in combine phase')`: verifies answer cards are hidden during Beat 1 (`combine` phase) and `+` button is visible.
- `test('combining all treats via item taps or + button reveals 3 number answer cards and allows picking total')`: moves all treats in, asserts 3 answer buttons appear, clicks exact sum, asserts equation shows `= <sum>` and `CelebrationOverlay` activates.
- `test('tapping treats inside the bowl recounts them and speaks count when audio is on')`: completes Beat 1, enables `soundEngine`, spies on `speak`, taps a treat in the bowl, verifies count badge and `speak` triggered.
- `test('wrong answer wiggles card without failing and shows mini-dot hint after 2 misses')`: taps wrong answer twice, asserts matching answer button renders `data-testid="add-choice-hint-dots"` and hint class.
- `test('switching range to 6-10 loads a 6-10 sum round and cancels any pending celebration timer')`: uses fake timers, verifies stale timer from `1-5` never overwrites `6-10`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/AddMode.test.tsx`
Expected: FAIL (`Cannot find module '../modes/AddMode'`).

- [ ] **Step 3: Implement `src/modes/add/treatSvgs.tsx`, `src/modes/AddMode.tsx`, add CSS in `src/styles/global.css`, and wire into `src/App.tsx`**

- `treatSvgs.tsx`: 8 adorable chunky bold-outlined inline SVG treats (`strawberry`, `blueberry`, `star`, `grape`, `apple`, `orange`, `heart`, `gem`) + a wide smiling pastel-rainbow bowl SVG (`RainbowBowlSvg`).
- `AddMode.tsx`:
  - Top bar: `NavArrowButton` (`prev`), 2 range pills (`1–5`, `6–10`), `↻` Replay button, `NavArrowButton` (`next`).
  - Equation bar (`A + B = ?` → rainbow `A + B = sum` on completion).
  - Beat 1 dishes: Left dish (Color 1 items + colored numeral `A`), central bouncing `+` button (moves next item on tap), Right dish (Color 2 items + colored numeral `B`). Individual treats support both **tap** and **pointer-ID-locked drag** into the bowl (`evaluateBowlDrop`).
  - Rainbow Bowl: neat CSS grid of `repeat(5, ...)` slots (1 row for sums `<= 5`, 2 rows of up to 5 for `6–10` so items never overlap!), bouncy floating count badge (`1`, `2`, `3`...) on each drop or recount tap, sequential recount pulse wave on wrong answer.
  - Beat 2 bottom tray: 3 chunky number cards (`>= 96×96px`), with subtle mini-dots + warm pulse on the right card after 2 misses.
  - Audio hooks: `playStepNote(newCount - 1)` + `speak(String(newCount))` on treat drop/recount; `playWiggle()` on miss; `playCelebrate()` + `speak(`${leftCount} plus ${rightCount} equals ${sum}!`)` on completion.

- [ ] **Step 4: Run full test suite to verify everything passes**

Run: `npm test`
Expected: PASS across all test files.

- [ ] **Step 5: Commit**

```bash
git add src/modes/add/treatSvgs.tsx src/modes/AddMode.tsx src/App.tsx src/styles/global.css src/__tests__/AddMode.test.tsx
git commit -m "feat: implement Rainbow Bowl Add UI with two-beat combining and recounting"
```

---

### Task 8: README, GitHub Pages Workflow, Visual Verification & Live Deploy

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

**Interfaces:**
- Consumes: built app (`npm test`, `npm run build`, `dist/`)
- Produces: published GitHub repository `rainyramen7/math-playbox` and verified live offline PWA at `https://rainyramen7.github.io/math-playbox/`.

- [ ] **Step 1: Add `.github/workflows/deploy.yml` and `README.md`**

- `.github/workflows/deploy.yml`: Node 22, `npm ci`, `npm test`, `npm run build`, upload `dist` artifact, `actions/deploy-pages@v4` on push to `main` + `workflow_dispatch`.
- `README.md`: brief overview of **Rainbow Stepping Stones (`1–50`)**, **Rainbow Bowl Add (`2–10`)**, muted-by-default audio toggle, 3-step iPad offline setup (`https://rainyramen7.github.io/math-playbox/` → Share → Add to Home Screen → Airplane Mode check + Guided Access tip), and local dev commands.

- [ ] **Step 2: Run full test suite and production build**

Run: `npm test && npm run build`
Expected: All Vitest tests PASS, `tsc -b` exits 0, `vite build` generates `dist/manifest.webmanifest` and `dist/sw.js` with `/math-playbox/` base paths.

- [ ] **Step 3: Visual verification at iPad viewports (landscape `1133×744` & portrait `744×1133`)**

Start local preview server (`npx vite preview --port 4173`) and visually inspect rendered screenshots via browser subagent across Home screen, Stepping Stones (`1–10` and `31–50` with 2 gaps), and Rainbow Bowl Add (`1–5` and `6–10` with 10 items in bowl) in both landscape and portrait orientations; fix any overlap, clipping, contrast, or SVG polish issues and re-run `npm test && npm run build`.

- [ ] **Step 4: Commit docs & workflow, create `rainyramen7/math-playbox` via `gh`, push `main`, and verify live GitHub Pages deploy**

- Commit `.github/workflows/deploy.yml` and `README.md`.
- Run `/Users/ganesh/.local/bin/gh repo create rainyramen7/math-playbox --public --source=. --remote=origin --push --description "Offline-first iPad math web app (PWA) for toddlers: Rainbow Stepping Stones (1–50) and Rainbow Bowl Add (2–10)."`.
- Enable GitHub Pages via GitHub Actions (`gh api -X POST repos/rainyramen7/math-playbox/pages -f build_type=workflow`), monitor workflow run to completion, and smoke-check `https://rainyramen7.github.io/math-playbox/`, `manifest.webmanifest`, and `sw.js`.
