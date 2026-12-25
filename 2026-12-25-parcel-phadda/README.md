# Parcel Phadda 🏍️📦

An original 3D scooter delivery race through a stylised city. Pick up the parcel at the **Pickup Point**, weave through **Downtown** traffic, and reach the **Delivery Point** before Turbo Tom, Lightning Lara and Rocket Rex beat you there. Pass close for style points — crash and you lose speed!

![Race — landscape phone](screenshots/02-race-landscape.svg)
![Grand Mosque stretch](screenshots/03-mosque-landscape.svg)

## Play

**Browser:** open `index.html` in any modern browser — it is a single self-contained file (Three.js inlined, no internet needed). **Hold your phone sideways (landscape).** If your app/browser viewer refuses to rotate (some in-app viewers lock portrait), the game **force-rotates itself into landscape** — just turn the phone sideways and play. If it ends up on the wrong side, tap the **🔄 Rotate** button on the menu/pause screen (cycles Auto ↻ → Auto ↺ other side → Off).

**Android APK:** install `ParcelPhadda.apk` (debug-signed sideload build, Android 7.0+): download it to the phone, tap the file, allow "install unknown apps" for your file manager/browser if Android asks, then open **Parcel Phadda**. The app is landscape-locked and fully offline (no internet permission). It is not a Play Store release build.

If loading ever fails, the game now shows a friendly error panel with the actual error message and a Reload button instead of a blank screen — screenshot it and send it to the developer.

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

Punch only connects when a rival is genuinely alongside you — no long-range punches! Steering is tuned so a short tap nudges about a third of a lane and a full hold crosses the road in ~1.45 s.

## Features

- **5.2 km route**: Pickup Point → Downtown → Delivery Point, past city signboards, a grand marble mosque and green hills.
- **Forced landscape**: CSS-rotates the whole game when the viewport is portrait, so it plays sideways even inside portrait-locked in-app viewers; manual 🔄 Rotate toggle for the other side or off.
- **Bulletproof loading**: plain loading screen paints immediately, staged loading with progress, friendly English error panel (with the real error) if anything fails, WebGL fallback attempts for weaker devices.
- **Glass menu**: translucent frosted start/pause/finish panels and HUD chips (backdrop blur where supported, solid glass fallback where not) with the game world visible behind.
- **Texture pack** (all procedural, original): leaf-cluster foliage + bark + palm fronds on three tree species (spreading, conical, palm) plus bushes; marble grand mosque with reflective glass front, stone courtyard, golden crescent and circling birds; seeded building facades (plaster, brick, glass tower, concrete, painted) with fictional brand signboards (Coffee House, Burger Barn, Star Bank, Petrol Point, City Mall…), awnings, posters, balconies, AC units, rooftop tanks/antennas; asphalt with aggregate, patches, cracks, manholes and worn markings; zebra crossings, speed-breaker stripes, tiled sidewalks, patchy grass, warm streetlight pools.
- **Cinematic golden hour** (v6, Mafia-style reference mood): low warm sun ahead with orange-pink gradient sky, sun glow/halo, gentle haze, muted filmic palette, ACES tone mapping, and **long soft shadows** from trees, buildings, lampposts and street props across the road.
- **Street props** (v6, all instanced): benches, fire hydrants, bins, railings/fences, NEWS • SNACKS • TEA kiosk stalls and parked cars along the sidewalks.
- **Circular minimap + speedometer** (v6): top-right glass dial with the route ribbon, player arrow, rival/traffic dots, objective marker, speed arc and digital km/h — clear of the controller buttons.
- **Real-world proportions** (v6): seated rider ~1.74 m, scooter ~1.9 m long — visibly smaller than the 1.92×4.5 m cars and 2.6×11 m buses beside you.
- **Faster + harder chase** (v6): cruise 144 km/h, boost peaks 180 km/h; rivals genuinely hunt you (stronger rubber-banding, pressure from behind, blocking on Hard) with denser, faster traffic.
- **3 rival riders** with lane-change AI and rubber-banding; traffic (rounded cars, rickshaws, vans, buses, decorated trucks) gets denser as you go.
- **Honest physics**: collision only on real footprint overlap. Near-misses earn style points and combo; a real crash costs speed and combo, never your points.
- **Power-ups**: Turbo Boost 💨, Shield 🛡 (one crash forgiven), Horn Blast 📯 (traffic scatters).
- **Easy / Medium / Hard**, loading screen, countdown, pause/resume/restart, finish screen with stars, a funny customer review and personal best.
- **Controller-style touch UI**: analog thumbstick bottom-left, Xbox/PS-style diamond of glossy action buttons bottom-right, safe-area aware, semi-transparent.
- **Android APK** (`ParcelPhadda.apk`, landscape-locked fullscreen WebView, offline, original mosque/parcel launcher icon).
- **60 FPS adaptive quality** (v7): the game watches frame time and automatically steps pixel ratio, shadow-map size, view distance and fog down (and back up when there is headroom) to hold a smooth frame rate on mid-range phones. Tap the **v7 · tap for FPS** line on the menu (or press **F**) to see live FPS, quality level and draw calls.

## Screenshots

| | |
|---|---|
| ![Glass start menu](screenshots/01-start-landscape.svg) | ![Desktop](screenshots/04-desktop-race.svg) |
| ![Portrait viewer, forced landscape race](screenshots/05-portrait-forced-race.svg) | ![Portrait viewer, forced landscape menu](screenshots/07-portrait-forced-start.svg) |
| ![Finish](screenshots/06-finish-landscape.svg) | ![App icon](screenshots/app-icon.svg) |

## Tech

Single-file HTML/CSS/JS. Three.js (MIT, licence header retained in the bundle) inlined for offline play; all models, textures and sounds are generated in code — no external assets or requests. Performance (v7 smoothness pass): vehicles are merged into two vertex-coloured meshes each (glossy + matte) instead of ~30 part meshes; big instanced scenery sets are split into 800 m chunks so frustum culling skips the rest of the 5.2 km city; materials are cached/shared; HUD text updates at ~15 Hz and the minimap dial at ~20 Hz instead of every frame; anisotropy is capped on touch devices. Measured in headless Chromium (844×390, race view): draw calls ~300 → ~166–199 and triangles ~350k → ~150–210k versus v6, with an adaptive quality scaler (pixel ratio 1.25 → 0.85, shadow map 1024 → 512, shorter view/fog) as the safety net on weaker GPUs. The APK is a thin fullscreen WebView wrapper around the same `index.html`, built with a manual aapt2/d8/apksigner pipeline (no Gradle), debug-signed for sideloading.

## What changed in v7 (60 FPS smoothness pass)

Playtest verdict on v6: make it smooth — 60 FPS. V6 measured ~300 draw calls / ~350k triangles in race view, too heavy for a mid-range phone GPU.

- **Vehicles merged**: every traffic vehicle/rider is baked into two vertex-coloured meshes (glossy paint/glass/chrome + matte tyre/trim/lamps, colours preserved per part) instead of ~30 separate part meshes; only those cast shadows. Traffic wheel-spin animation was dropped (invisible at speed) — the player/rival scooters keep spinning wheels and animated punch arms.
- **Chunked instancing**: trees, bushes, trunks, lamps and other big instanced sets are split into 800 m chunks with computed bounding spheres, so the GPU only draws scenery near the camera instead of all 5.2 km.
- **Adaptive quality scaler**: frame-time monitor steps quality down (pixel ratio 1.25 → 1.1 → 1.0 → 0.85, shadow map 1024 → 512, traffic view 300 → 220 m, fog pulled in) if frames stay over ~17.5 ms, and back up with headroom. Starts at phone-friendly defaults (pixel ratio 1.25 on touch).
- **Cheaper frame**: HUD/minimap throttled, cached materials, fewer geometry segments, small street props no longer cast shadows (long shadows still come from buildings/trees/lamps/kiosks/parked cars), mosque hidden when far away, building facade variants trimmed 16 → 6.
- **FPS counter**: tap the version line on the menu or press F — shows FPS, quality level and draw calls so smoothness can be verified on a real phone.
- Result (headless Chromium, 844×390): **~166 draw calls / ~161k triangles** in race view, **~199 calls / ~208k triangles** with 10 traffic vehicles visible (v6: ~294–317 calls / ~350k). Headless software rendering cannot prove phone FPS — the budget plus scaler is what targets 60 FPS on a Redmi Note 11-class device; the on-device counter is the real check.

## What changed in v6 (after playtest feedback + art reference)

Playtest feedback: the rider was bigger than the cars, graphics looked too sharp — smooth detailed lighting, more shadows, higher speed, harder rival chasing — plus a cinematic sunset reference look (long shadows, haze, minimap + speedometer; detailed street props).

- **Proportions fixed**: the rider model was ~2.38 m tall and then scaled ×1.16 (helmet ≈2.76 m vs a 1.46 m car roof). Now scaled to real world (rider ≈1.74 m, scooter ≈1.9 m; car footprint 1.92×4.5 m, bus 2.6×11 m) and the chase camera retuned so the rider reads clearly but is visibly smaller than traffic. Collision footprints updated to match (player 0.62×1.8 m).
- **Smooth-but-detailed golden-hour grade**: low warm sun, orange-pink sky + sun halo, hemisphere fill, gentler ACES exposure, muted palette, distance haze, anisotropy-8 textures, softer paint/glass.
- **More shadows**: buildings, bushes, lampposts and all street props now cast; PCFSoft with normalBias, tighter shadow frustum following the player — long evening shadows across the road.
- **Street detail**: instanced benches, hydrants, bins, railings, kiosk stalls (NEWS • SNACKS • TEA) and parked cars.
- **Minimap + speedometer dial**: circular top-right HUD (route, dots, objective, speed arc + km/h), glass style, clear of touch controls.
- **Speed + chase difficulty**: cruise 40 m/s (144 km/h), boost 50 m/s (180 km/h peak), stronger acceleration, faster/denser traffic; rivals base 33–36 m/s with stronger rubber-banding (up to ×1.14 when hunting), lane-pressure from behind on Medium+, line-blocking on Hard. Autopilot: Medium 1st in 131.1 s (nearest rival 5,109/5,200 m), Hard 3rd in 140.0 s — relentless but finishable.

## What changed in v5 (after playtest feedback)

- **Blue-screen load failure fixed**: v4 could show only a blue screen on a real phone — the loading screen lived inside an unsized stage element, so until ~950 KB of script had parsed and run, nothing but the blue page background was visible, and any early error died silently. V5 sizes the stage in plain CSS so the loading screen paints immediately, installs an early error handler that shows a friendly English panel with the actual error + Reload button, adds a stuck-loading watchdog, tries WebGL renderer fallbacks (no antialias / low-power) instead of dying, guards `backdrop-filter` with a solid-glass fallback, removes a self-referential CSS variable, guards `canvas.roundRect` for older WebViews, and yields between city-building steps so the loading bar actually animates.
- **Privacy + English**: all real place/sector names removed (route is now Pickup Point → Downtown → Delivery Point, landmark is an unlabelled "Grand Mosque"), personal credit removed from the game, and every menu/HUD/toast/review/signboard converted to English. Rivals are now Turbo Tom, Lightning Lara and Rocket Rex; power-ups are Turbo Boost, Shield and Horn Blast.

Earlier rounds: v4 added forced landscape for portrait-locked viewers, the glass menu, the texture pack and the APK; v3 fixed opposite left/right controls, bounded sensitivity, landscape + controller controls and rounded models; v2 replaced v1's pseudo-3D with true 3D and footprint-only collision.

## Lessons

- A loading screen inside an unsized container is invisible until JS runs — size it in plain CSS, and always ship an error panel that shows the real error. A silent blue screen gives the player (and you) nothing to report.
- Test direction mapping in **screen space**, not just internal coordinates — a sign error feels like "opposite controls" to the player even when the maths is self-consistent.
- Sensitivity needs numbers: measure tap displacement and full-crossing time, don't eyeball it.
- An overlay telling the user to rotate is useless when their viewer can't rotate — forced-landscape fallback (CSS rotation + remapped touch) is mandatory for phone games opened in-app.
- Textures are the main thing: flat colours read as "Minecraft" no matter the geometry; seeded procedural textures (foliage, marble, facades, asphalt) are what make a low-poly scene feel premium.
- Keep public builds privacy-safe: generic place names, no personal information, invented brands only.
- Pretty but stuttering is failed: budget draw calls/triangles for the actual phone, merge vehicle parts (vertex colours keep the look), chunk instanced scenery for culling, and ship an adaptive quality scaler + FPS counter so smoothness is measurable on-device.

## Ideas for next version

- Rivals punch back on Hard; second route (hillside climb); rain mode; ghost of your best run; Play Store-signed release build.

---

Built with AI assistance while learning.
