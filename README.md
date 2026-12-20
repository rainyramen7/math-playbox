# Math Playbox

An offline-first, muted-by-default iPad web app (PWA) for toddlers — bringing the bright, chunky, zero-frustration spirit of Color Playbox to counting (`1–50`), addition (`+`), and subtraction (`−`).

## Three Simple Play Modes

1. **Stepping Stones (`1–50`):** Starts tiny (`1, 2, ?, 4`) and ramps gently up through teens, twenties, decade bridges (`28, 29, ?, 31`), and `50`. Always 4 big stones with 1 missing `?` — tap the missing number and watch a rotating critter (frog, bunny, duck, or dino) hop across to grab the spinning star or berry!
2. **Rainbow Add (1 unified equation):** One clean visual line (`[ Group 1 ] + [ Group 2 ] = [ ? ]`) with zero repeated numbers — tap fruits to touch-count (`1, 2, 3…`), or watch a calm step-by-step recount wave if you miss, then tap the total below.
3. **Pop & Take Away (Subtraction):** First tap every balloon to count how many there are (`1, 2, 3…`), then pop the glowing coral balloon(s) to take away, and tap how many balloons are left.

## Muted by Default + Optional Sound

- Starts **muted on every launch** so it's safe in quiet rooms and flights.
- Tap the top-right **speaker button** anytime to turn on soft offline chimes and spoken numbers/equations (synthesized locally with zero audio files).

## 3-Step iPad Offline Setup

1. **Install to Home Screen:** Open `https://rainyramen7.github.io/math-playbox/` in iPad Safari, tap the **Share** icon, and choose **Add to Home Screen**.
2. **Verify Offline Mode:** Launch **Math Play** from the Home Screen once while online, then turn on **Airplane Mode**, close and reopen the app to confirm all 3 games work completely offline.
3. **Optional — Enable Guided Access:** On the iPad go to **Settings → Accessibility → Guided Access** (turn on). Once Math Playbox is open, triple-click the top/home button to lock out accidental edge swipes.

## Local Development

```bash
npm install
npm test
npm run dev
npm run build
```
