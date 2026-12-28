# Chai Overflow! 🍵🌊

**Fill it. Don't flood it. The whole dhaba is watching.**

A funny one-button pouring game set at a sunset chai dhaba. Hold **POUR** and chai streams from the brass kettle into the glass — but let go early, because the kettle keeps dripping after you release. Land inside the green target band, top up with tiny taps, and **SERVE** before the customer's patience runs out. Eight cups per shift, and every cup pours a little faster than the last.

![Menu](screenshots/01-menu-desktop.svg)
![Pouring](screenshots/02-pouring-desktop.svg)
![Flood!](screenshots/03-flood-desktop.svg)
![Dhaba Report](screenshots/04-finish-desktop.svg)
![On a phone](screenshots/05-pouring-mobile.svg)

## How to play

1. **Hold POUR** (big orange button, or hold `Space`) — chai flows fast.
2. **Release early** — the kettle drips for about a fifth of a second after you let go, adding a few extra percent. Anticipation is the whole skill.
3. **Top up** with short taps if you're under the green band, then press **SERVE** (or `Enter`).
4. Serve **8 cups** before each customer's patience bar empties. From cup 5, watch out: the counter gets bumped and the cup wobbles.

Scoring: dead-on the target = **100 (Perfect)**. Inside the green band = 70–96. A stingy half-cup or a brave near-brim pour scores less, and over 100% is a **flood: 0 points** and chai everywhere. Good cups in a row build a streak bonus. Finish with a Dhaba Report, 0–3 stars, and a best score saved per difficulty.

## Controls

| Action | Touch / mouse | Keyboard |
|---|---|---|
| Pour | Hold the **POUR** button | Hold `Space` |
| Serve | Tap **SERVE** | `Enter` |
| Pause | **Pause** button | `P` or `Esc` |
| Sound | 🔊 button | — |

Landscape is the big-dhaba view; portrait works too (controls move below the scene).

## Difficulties

| | Flow speed | Green band | Patience |
|---|---|---|---|
| Easy | 26%/s | ±7.0% | 16s |
| Medium | 34%/s | ±5.5% | 13s |
| Hard | 43%/s | ±4.0% | 11s |

Each later cup flows ~1.3%/s faster with a slightly narrower band, so cup 8 on Hard floods in under 2 seconds of holding. Good luck.

## Features

- One-button hold-and-release timing with a real drip mechanic, tap top-ups, streak bonuses, patience pressure and counter-bump wobbles
- Hand-drawn canvas dhaba: sunset arch window, string lights, menu board ("NO REFUNDS FOR FLOODS"), spice jars, and a chibi chai-master whose face reacts — concentration tongue while pouring, star-eyes on a perfect cup, X-eyes and sweat when you flood
- Steam, splash droplets, foam bubbles, spill puddles, odometer score counter, toast verdicts, star-draw finish report
- WebAudio pour noise and blips (no audio files), mutable
- Best score per difficulty in `localStorage`; nothing leaves your device
- **100% offline, single file** — no CDNs, fonts, images or network calls. Just open `index.html`
- Reduced-motion support, keyboard play, focus outlines, aria-live verdicts

## Run it

Open `index.html` in any modern browser. That's it — no build step, no server.

Run the tests (Node, no dependencies):

```bash
node tests/test-chai-overflow.js
```

52 checks cover the pure game logic extracted from the page: cup generation bounds across 1,800 seeded cups, pour/drip physics (hold 1s at 34%/s = 34%, drip adds a predictable ~2–6%, a 0.1s tap tops up 5–9%), the release-early strategy landing on target at every difficulty, scoring grades and monotonicity, stars, and a simulated skilled shift. Opening `index.html?autotest=1` plays a full scripted shift in the browser (14 checks).

## Tech

Vanilla HTML/CSS/JS in one file (~62 KB). Canvas 2D scene at 960×540 logical size with device-pixel-ratio scaling (capped at 2× for phone performance), DOM glass HUD, pure-logic core (`<script id="chai-core">`) shared between the game and the Node tests, seeded RNG for reproducible cups and tests.

## What I learned

- A single input can carry a whole game if the *release* is the skill: the drip-after-release turns "stop at the line" into anticipation, and tap top-ups create a second, finer control on the same button.
- Splitting pure logic from rendering made the game honestly testable — physics and scoring are asserted with numbers, and the browser autotest plays all 8 cups end to end.
- Screenshot judging caught real bugs numbers didn't: a two-colour headline, a clipped TARGET tag, a streak chip showing ×0, and a mobile HUD that ate the scene.

## v2 ideas

- Golden cup round: one cup per shift with a moving target band
- Customer characters with different patience personalities
- Two-player pass-and-play: same 8 cups, alternate turns
- Shareable score card image

---

Built by Abyaan Basit with AI assistance while learning.
