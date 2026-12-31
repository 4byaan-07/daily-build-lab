# Fireworks Atelier 🎆

**Design your own aerial shell star by star, launch it over a night harbour, and choreograph a 12-beat show for midnight.**

A single-file, 100% offline fireworks workshop built for New Year's Eve. No downloads, no account, no tracking — open `index.html` and tap the sky.

![Fireworks Atelier hero](screenshots/01-hero-desktop.svg)

## The idea

Real display shells are paper spheres packed with coloured pellets called *stars*. The pattern of stars inside the shell is the picture the burst draws in the sky. Fireworks Atelier shows your shell cut open in the workshop — every pellet you see is a star — and when you launch it, the burst draws that same pattern over the harbour, with reflections in the water.

![Heart pattern shell](screenshots/02-heart-desktop.svg)

## Features

- **8 real shell families** — Peony (clean ball, no tails), Chrysanthemum (comet trails), Willow (gold canopy that weeps down), Crossette (stars split into crosses mid-air), Ring (perfect halo), Palm (arching fronds), Strobe (blinking shimmer), Heart (pattern shell)
- **The Atelier** — live cutaway of your shell; sliders for burst size, stars packed (40–220), trail length and harbour wind
- **Star chemistry** — 6 palettes named for the metal salts that paint real fireworks: strontium crimson, copper azure, barium emerald, sodium amber…
- **Finishing touches** — crackle endings, strobe flicker, 0.35× slow motion, synthesised sound (booms arrive *after* the light, like a real display), auto show
- **12-Beat Show Composer** — place shells on a timeline, load presets (New Year Countdown, Golden Harbour, Rainbow Cascade), play the show; a full timeline earns a finale burst

  ![Show composer](screenshots/03-composer-desktop.svg)

- **Finale burst**, drag-to-salvo, save-the-sky PNG, fullscreen
- **Seeded particle physics** — gravity, air drag, wind, droop per shell family; same seed = same burst, which is what makes the geometry testable
- Phone-safe particle budget (2,600 stars max), `prefers-reduced-motion` respected

![Mobile](screenshots/04-hero-mobile.svg)

## Controls

| Input | Action |
|---|---|
| Tap / click sky | Launch selected shell there |
| Drag across sky | Sweeping salvo |
| `1`–`8` | Pick shell family |
| `Space` | Finale burst |
| `Enter` | Launch |
| `F` | Fullscreen |

## Run it

Open `index.html` in any modern browser. That's it — everything (physics, skyline, sound) is generated in code, no assets, no network.

## Tech

- Vanilla HTML/CSS/JS, one file (~54 KB), Canvas 2D with additive blending
- Pure simulation core (shell catalogue, burst geometry, physics step, crossette split, show encoding) separated from rendering, so it is unit-tested in Node
- 51 Node tests (`node tests/test-fireworks-atelier.js`) + 26 in-browser autotest checks (`index.html?autotest=1`)
- WebAudio-synthesised whistles, booms and crackle — no audio files

## What I learned

- Shell families differ mostly in *how the stars are thrown*: a peony and a willow are the same sphere with different droop, drag and burn time.
- Pattern shells (ring, heart) are just parametric curves mapped to star velocities — and the same maths draws the cutaway preview, so the workshop picture honestly matches the sky.
- Headless screenshots lie about timing: virtual-time rendering ages particles, so evidence shots need pre-stepped bursts at a known age.

## Ideas for v2

- Draw-your-own pattern shell (sketch → sampled stars)
- Shareable show links (the timeline already encodes compactly)
- Text shells ("2027" in stars), video export, more backdrops

---

Built by Abyaan Basit with AI assistance while learning. Part of the Daily Build Lab — one small polished project every night.

## Android APK — midnight show

The Android wrapper in `android/` (debug-signed APK built locally, ~40 KB) wraps the same single file.
Install it, open it once, allow notifications: it arms an alarm-clock for the
next 00:00 and at midnight opens the fireworks full-screen over the lock
screen, every night, re-arming after reboot. Grant "display over other apps"
(Design sheet button) and a transparent overlay show also draws above other
apps for 60 seconds. Honest limit: Android blocks silent auto-open without
that overlay grant, and some phones (MIUI) also need Autostart enabled.
Rebuild with `android/build-apk.sh`.
