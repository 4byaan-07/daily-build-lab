# Gully Fight Club

**Two street legends. One gully. Settle it the cartoon way — loser washes the cups.**

A 1v1 cartoon street fighting game in a paint-splattered indoor hall. You are **Ustad Tea-Master** (teal kameez, golden turban); across the hall stands **Captain Karahi** (maroon kameez, captain's cap). Best of three rounds, 60 seconds each. Punch, kick, block, jump — and when your meter glows, toss the serving tray.

![Menu](screenshots/01-menu-desktop.svg)
![Fight](screenshots/02-fight-desktop.svg)
![Kick](screenshots/03-kick-desktop.svg)
![K.O.](screenshots/04-ko-desktop.svg)
![Mobile](screenshots/05-fight-mobile.svg)
![Celebration](screenshots/07-celebration-desktop.svg)

## Features

- **Proper fighting-game core** — startup/active/recovery frames per move, pushbox body collision, auto-facing, chip damage on block, combo counter with damage scaling, and a combo-breaker launch so nobody can be stun-locked forever.
- **Hit feel stack** — hitstop (freeze frames scaled by move weight), trauma-based screen shake, white hit flash, spark particles, knockback, floating damage numbers, trailing white damage on the health bars, slow-motion K.O.
- **Special move** — build meter by landing (or blocking) hits; at 50 meter, throw a spinning tray projectile.
- **Three difficulties** — Easy / Normal / Hard change the CPU's reaction time, block chance, aggression, speed and damage.
- **Hand-drawn procedural arena** — indoor hall with paint-splatter accents along the edges and a calm centre, ceiling fans, hanging lamps, arched night windows, jar shelves and a counter. Fighters are sized for open arena space with a soft shadow halo so they read clearly. Every pixel is drawn in code; zero image files.
- **Chibi cartoon fighters** — big heads, moustaches, shalwar kameez, animated idle/walk/punch/kick/block/jump/hit/K.O. poses with blinking eyes and dizzy stars.
- **Phone-first controls** — left joystick (push up to jump, down to block) plus a diamond of PUNCH / KICK / BLOCK / JUMP buttons and a TRAY special button. Landscape arena with a forced-rotate fallback in portrait viewers.
- **Real SFX + voices** — punch/kick impacts, fight whoosh, block ting, boxing bell and crowd cheer from the Telegram editing-material channel Abyaan shared (t.me/uncodeclub), trimmed and embedded in the file; announcer voice calls "Round… 3, 2, 1, Fight!", "K.O.!" and "Champion!"; fighters grunt on hits. Mute with `M` or the ♪ button.
- **3-2-1-FIGHT countdown** — animated countdown ring with announcer and beeps before every round, bell on FIGHT.
- **Background music** — energetic 132 BPM street-fight beat loop (kick/snare/hats/bass) plays continuously through the fight; respects mute and pause.
- **Fully offline, single file** — `index.html` (~177 KB), no network, no API key, no dependencies. Open it and play.

## How to play

| Action | Keyboard | Phone |
|---|---|---|
| Move | `A` / `D` or `←` / `→` | Left joystick |
| Jump | `W` / `↑` | Joystick up, or JUMP |
| Block | `S` / `↓` (hold) | Joystick down, or BLOCK (hold) |
| Punch (fast, 6 dmg) | `J` | PUNCH |
| Kick (heavy, 10 dmg) | `K` | KICK |
| Tray Toss (14 dmg, 50 meter) | `L` | TRAY |
| Pause / Mute | `P` / `M` | ❚❚ / ♪ buttons |

Blocking cuts damage to a 1-point chip but you cannot block in the air. Chained hits deal less damage each time, and after 5 chained hits the defender is launched clear — mix up your attacks instead of mashing one button.

## Run it

Open `index.html` in any modern browser. That's it — no build step, no server.

## Tests

- `node tests/test-gully-fight-club.js` — 70 assertions on the pure combat core (damage, chip, combo scaling, round winner, AI decisions, hit-range/algorithm checks, offline/secret hygiene), extracted from the same file the browser runs.
- Open `index.html?autotest=1` — 28 in-browser checks (incl. the 3-2-1-FIGHT countdown sequence): direction mapping with measured pixels, jump/land, punch connects at multiple distances, block chip, meter gating, tray projectile, pushbox separation, wall clamp, win celebration, and a full simulated match to completion.

## Tech

Vanilla HTML/CSS/JavaScript, Canvas 2D, WebAudio. Fixed logical resolution 1280×720 scaled to fit; delta-time updates clamped against tab-switch jumps; pooled particle array; `prefers-reduced-motion` disables shake/hitstop. Design follows a motion-inspiration pass (named micro-animations, one solid headline colour, glass cards) and an anti-slop critique before delivery.

## What I learned

- Hitstop, shake, flash, sparks and knockback are one system: each cue alone is invisible, the stack sells the hit. Light moves get ~40 ms freeze, heavy ~80–110 ms.
- Autopilot testing found a real balance bug screenshots never would: a 41-hit stun-lock combo. Fixed with combo damage scaling plus a combo-breaker launch.
- `for (const x of $(...))` needs a space — `of$(` is a syntax error that kills the whole script silently in the page. Syntax-check extracted JS before screenshotting.
- Create the `AudioContext` only after a user gesture, or the console fills with autoplay warnings.

## v2 ideas

- Second arena (night bazaar) and a character-select screen with a third fighter.
- Crouch + low sweep that beats standing block, and a parry window.
- Local 2-player on one keyboard, and a best-of-five "championship" mode.
- Record/replay of the final K.O. in slow motion.

---

Built by Abyaan Basit with AI assistance while learning. Original code and artwork; genre-inspired only.

Sound effects: editing-material samples shared via the Telegram channel Abyaan pointed to [t.me/uncodeclub](https://t.me/uncodeclub) (Hit, Hard Hit, Fight Pack Whoosh, Ting, Wrestling Boxing Bell, Crowd Cheer — via its public Sound Effects Drive folder), trimmed/compressed and embedded for this learning project. No licence was stated in the channel material — verify rights before any commercial use. Announcer voice uses the device's built-in speech synthesis; background music is an original synthesized loop.
