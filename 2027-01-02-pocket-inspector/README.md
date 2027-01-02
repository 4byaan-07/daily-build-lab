# Pocket Inspector — check a used phone in 3 minutes

Buying a second-hand phone is a leap of faith. **Pocket Inspector** turns it into an
inspection: eight quick bench tests you run on the spot, in the shop, before you pay —
then a straight verdict: **buy, negotiate, or walk away.**

![Pocket Inspector hero](screenshots/01-hero-desktop.png.svg)

## The eight bench tests

| Test | What it catches |
|---|---|
| 🎨 Display colours | Dead pixels, burn-in ghosts, yellow patches, uneven brightness — 7 full-screen colours |
| 👆 Touch grid | Dead zones and ghost touches — paint all 112 squares, coverage % measured live |
| 🔊 Speakers L / R | Silent side, crackle, buzz — separate left/right tones + a 100 Hz → 8 kHz sweep |
| 📳 Vibration motor | Weak or rattling motor — three buzz patterns, gentle to strong |
| 🧭 Motion sensors | Dead/drifting sensors — live tilt readout from the device orientation sensors |
| 🔋 Battery & storage | Charge level, charging state, screen size, browser storage estimate |
| 🔘 Buttons & ports | Guided physical check: keys, charging-port grip, SIM tray, grilles, lenses |
| 📷 Camera & mic | Guided check: focus near/far, every lens, flash, selfie, voice-recording playback |

Plus a **hands-on checklist** software cannot do for you: IMEI match, PTA/DIRBS
verification, opened-body signs, a real SIM call, and a factory reset watched with
your own eyes (no account lock surprises).

![Verdict screen](screenshots/04-verdict-desktop.png.svg)

## How the verdict works

Each test carries a weight (display and touch count most). Mark pass/fail as you go;
the health score, the live report card in the hero phone, and the final stamp update
instantly:

- **90–100 → Buy it**
- **70–89 → Negotiate hard** (the report names the exact faults to price in)
- **Below 70 → Walk away**

Copy the report or download it as a `.txt` to keep with the purchase.

![Touch grid test](screenshots/03-touch-grid.png.svg)
![Mobile view](screenshots/05-hero-mobile.png.svg)

## Privacy & honest limits

- **100% offline, no account, no uploads, no tracking.** The Android build asks for
  exactly one permission: `VIBRATE` (for the vibration-motor test). There is no
  `INTERNET` permission at all.
- Inspection state is kept in local storage on the device only.
- A browser cannot read the IMEI, verify PTA approval, or confirm original
  display/battery parts — the app says so and turns those into checklist items
  instead of pretending.
- Battery/storage readings depend on what the browser exposes; when a reading is
  unavailable the app states that plainly rather than guessing.

## Run it

- **Web:** open `index.html` in any modern browser — it is a single self-contained
  file (~35 KB), no build step, no dependencies.
- **Android:** a debug-signed APK (Android 7.0+ / API 24+) was built and verified
  locally; the binary APK and launcher-icon PNGs are not committed to this repo
  (the upload path used is text-only), so rebuild with `android/build-apk.sh`
  (manual aapt2/d8 pipeline, no Gradle) after adding launcher icons under
  `android/project/res/mipmap-*/`. Screenshots are committed as PNG-in-SVG
  wrappers for the same reason and render normally on GitHub.

## Tech

Vanilla HTML/CSS/JS in one file. Web Audio for speaker tones, Pointer Events +
multi-touch canvas for the touch grid, DeviceOrientation for sensors, Battery and
Storage APIs where available, `navigator.vibrate` for the motor test. Pure scoring
logic is separated and unit-tested in Node; a headless-Chromium suite drives the real
UI (colour cycling, painting the full grid, scoring, persistence, reset, mobile
layout, zero console errors, zero external requests).

```bash
node tests/test-pocket-inspector.js   # 53 logic tests
node tests/browser-check.js           # 21 headless-browser checks + screenshots
```

## What I learned

- A verdict people can act on beats a pile of raw readings: weighting tests and
  naming the faults in the negotiation line is the actual product.
- Honest "this browser cannot see that" states build more trust than fake precision.
- One dock, one score chip, no scattered buttons — and check the dock at 390 px,
  because a clipped score chip is the first thing a harsh screenshot judge catches.

## Ideas for v2

- Photo evidence slots per test (attach a picture of the fault to the report)
- Price-aware verdict: enter the asking price, get a suggested offer range
- Urdu language toggle for shop-floor use

---

Built by Abyaan Basit with AI assistance while learning.
