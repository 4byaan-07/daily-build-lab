# Parcel Phadda 🏍️📦

An original 3D scooter delivery race through a stylised city at golden hour. Pick up the parcel at the **Pickup Point**, weave through **Downtown** traffic, and reach the **Delivery Point** before Turbo Tom, Lightning Lara and Rocket Rex beat you there. Pass close for style points — crash and you lose speed!

![Canal stretch — reflective water at sunset](screenshots/02-water-landscape.svg)
![Grand Mosque stretch](screenshots/03-mosque-landscape.svg)

## What's new in V8 — the graphics update 🌇

V8 completes the 10-pass cinematic scene recipe (terrain → procedural city → instanced foliage → PBR materials → shadow mapping → **water shader** → **volumetric light** → pink-golden sky → **particles** → colour grade):

- **🌊 Reflective canal water** — a custom shader canal runs beside the road for over a kilometre (stone banks, railings, an arched footbridge, palms on the far bank), plus a reflective pond by the Grand Mosque. Animated ripples, fresnel sky reflection and a sun-glint path — not flat blue.
- **☀️ Volumetric god rays** — instanced additive light shafts slant through the trees and buildings at golden hour, gently pulsing.
- **🌸 Particles** — falling pink petals and golden dust motes drift around the rider (pooled, zero per-frame allocation).
- **🎨 PBR + grade polish** — glossier car paint/glass, real metallic gold on the mosque crescent, pinker sunset sky gradient, final ACES colour-grade tune.
- **✨ Micro-transitions** — score odometer roll with a pop, staggered star-draw + points count-up on the finish screen, text-decode menu title, stacked power-up toasts. Transform/opacity only, `prefers-reduced-motion` respected.
- **⚡ Still 60 FPS-minded** — the adaptive quality scaler now sheds particles/light shafts first, then pixel ratio/shadows, so mid-range phones stay smooth. Tap "v8 · tap for FPS" on the menu to see the live FPS + draw-call counter.

Honest art-director score after a harsh self-review pass: **7.5/10 visuals+feel** for a single offline file on a mid-range phone — sunset mood, water and shadows land; hills/trees are still stylised, god rays are subtle against the bright sky, and it is not photoreal. Real-phone FPS is the final check (use the FPS counter).

![God rays + petals](screenshots/08-shafts-particles.svg)

## Play

**Browser:** open `index.html` in any modern browser — it is a single self-contained file (Three.js inlined, no internet needed). **Hold your phone sideways (landscape).** If your app/browser viewer refuses to rotate (some in-app viewers lock portrait), the game **force-rotates itself into landscape** — just turn the phone sideways and play. If it ends up on the wrong side, tap the **🔄 Rotate** button on the menu/pause screen (cycles Auto ↻ → Auto ↺ other side → Off).

**Android APK:** install `ParcelPhadda.apk` from the GitHub Release (debug-signed sideload build, Android 7.0+): download it to the phone, tap the file, allow "install unknown apps" for your file manager/browser if Android asks, then open **Parcel Phadda**. The app is landscape-locked and fully offline (no internet permission). It is not a Play Store release build.

If loading ever fails, the game shows a friendly error panel with the actual error message and a Reload button instead of a blank screen — screenshot it and send it to the developer.

## Controls

| Action | Phone (landscape) | Keyboard |
|---|---|---|
| Steer | Left **thumbstick** (drag/hold, analog) | ◀ ▶ or A / D |
| Boost | ▲ BOOST button (top of diamond) | ▲ / W / Shift |
| Punch | 👊 PUNCH button (right) | Space |
| Brake | ▼ BRAKE button (bottom) | ▼ / S |
| Horn | 📯 HORN button (left) | — |
| Pause | ❚❚ button | P / Esc |
| Rotate side | 🔄 Rotate button (menu/pause) | — |
| Mute | — | M |
| FPS counter | Tap "v8 · tap for FPS" on menu | F |

Punch only connects when a rival is genuinely alongside you — no long-range punches! Steering is tuned so a short tap nudges about a third of a lane and a full hold crosses the road in ~1.45 s.

## Features

- 5.2 km route: Pickup Point → Downtown → canal stretch → Delivery Point, curved road, generic city with fictional brand signboards (all invented — no real trademarks)
- 3 rival riders with lane-change AI, rubber-band chasing and Hard-mode line blocking; Easy / Medium / Hard
- Traffic with real proportions (rider smaller than cars, buses/trucks big), overlap-only collision: near-miss = bonus points, points are never unfairly cancelled
- Power-ups: Turbo Boost, Shield, Horn Blast; combo/style points; customer review + stars at the finish; personal best per difficulty
- Glassmorphism menus/HUD, circular minimap + speedometer dial, controller-style touch controls, forced-landscape fallback for portrait-locked viewers
- WebAudio engine/horn/pickup/crash/win sounds with mute; loading screen with staged progress; friendly error panel with the real error if anything fails
- Adaptive quality scaler (particles/shafts → pixel ratio → shadows → view distance) targeting smooth 60 FPS on mid-range phones

## Screenshots

| | |
|---|---|
| ![Glass start menu](screenshots/01-start-landscape.svg) | ![Desktop](screenshots/04-desktop-race.svg) |
| ![Portrait viewer, forced landscape race](screenshots/05-portrait-forced-race.svg) | ![Portrait viewer, forced landscape menu](screenshots/07-portrait-forced-start.svg) |
| ![Finish](screenshots/06-finish-landscape.svg) | ![App icon](screenshots/app-icon.svg) |

## Tech

Single-file HTML/CSS/JS with Three.js (MIT) inlined — no build step, no external requests, works offline by opening the file. Procedural canvas textures, instanced/merged scenery in 800 m culling chunks, custom water/sky shaders, pooled particles. Android APK is a fullscreen landscape WebView wrapper bundling the same `index.html`, with no permissions.

## Testing

Scripted headless-Chromium checks before release: zero console/page errors; direction mapping (hold Right = +3.86 m screen-right in 0.5 s, Left = −3.86 m, tap nudge 1.65 m); near-miss = 0 crashes +120 pts; direct overlap = exactly 1 crash, points kept; approach-and-brake = 0 crashes; adaptive scaler sheds effects under simulated slow frames; full autopilot Medium race finishes 1st (~2:09); portrait viewport force-rotates to landscape; WebGL-disabled shows the friendly error panel, not a blank screen. Draw calls ~150–200 and ~160–196k triangles in race views. Headless FPS is not phone FPS — the in-game counter on a real phone is the real check.

## Credit

Built with AI assistance while learning. All code, artwork, names and brands in the game are original.
