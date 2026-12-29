# FormFit — “Photo too large.” Never again.

Every student in Pakistan has met the upload box that rejects a perfectly good
photo: *“File size must be less than 25 KB.”* FormFit fixes that in one tap.
Drop your photo, pick the form, and it crops to the right shape and squeezes
the file **under the exact KB limit** — automatically, at the best quality that
still fits.

**100% private:** everything runs in your browser. No uploads, no sign-up, no
API key, no tracking. It even works offline, and camera location data (EXIF)
is stripped from every output.

![FormFit result — sample photo fitted under the PPSC 25 KB limit](screenshots/02-result-desktop.png)

| Hero (desktop) | Mobile |
|---|---|
| ![Hero](screenshots/01-hero-desktop.png) | ![Mobile](screenshots/03-hero-mobile.png) |

## Features

- **Form presets, researched from official guidance (Dec 2026):**
  PPSC photo (JPG, under 25 KB), FPSC photo (under 30 KB), university photo
  (up to 200 KB), DGIP online passport (exactly 350×467 px), passport
  35×45 mm (413×531 px at 300 dpi), signature strip (under 20 KB),
  document/CNIC scan (no crop, up to 500 KB), and fully custom.
  *Limits change between adverts — always re-check your own form.*
- **Automatic quality search:** binary-searches JPEG/WebP quality, then gently
  shrinks pixels only if it must — so you get the clearest face that fits,
  not a blurry guess. Exact-pixel presets never shrink pixels.
- **Honest results:** the green “Fits!” stamp appears only when the file truly
  is under the limit. If a target is unreachable (e.g. PNG at 24 KB), FormFit
  says so instead of pretending.
- **Before/after compare slider** with aligned crop framing, drag or arrow keys.
- **Batch:** up to 20 photos/documents at once, each with its own fit badge
  and download. File names carry their size (`photo-20kb.jpg`) so you never
  upload the wrong one.
- **Images → PDF:** hand-rolled, dependency-free PDF writer (one A4 page per
  image) for document uploads.
- **Crop position slider** so heads are never cut off; white/blue background
  fill for transparent images; JPG/WebP/PNG output; paste-from-clipboard and
  drag-and-drop; a drawn sample photo so you can try it instantly.
- Cream/white/blue glass UI, named micro-animations (stamp-in checkmark draw,
  compare sweep, queue rise), reduced-motion support, keyboard accessible.

## Run it

Open `index.html` in any modern browser. That is all — single file, zero
dependencies, zero network requests.

## How it works

1. The photo is decoded locally (`createImageBitmap` honours EXIF orientation;
   canvas redraw strips metadata).
2. It is centre-cropped to the preset's aspect ratio (vertical position is
   adjustable), with a two-step downscale for large reductions.
3. `fitToTarget` binary-searches encoder quality (≤9 probes per size), then
   pixel scale if needed — bounded, and verified by unit tests.
4. Downloads are generated from in-memory blobs; nothing leaves the device.

## Tests

```bash
node tests/test-formfit.js   # 45 checks, no dependencies
```

Covers preset limits, crop geometry (120 source/aspect/focal combinations),
output sizing, file naming, the quality/pixel search against fake encoders
(including the unreachable-target honesty case), byte-accurate PDF xref
offsets, and a privacy scan (no external resources, no network calls, no
secrets). An in-browser autotest (`index.html?autotest=1`) fits the sample
photo under the PPSC limit and at DGIP's exact 350×467 px with zero console
errors on desktop and mobile sizes.

## Honest limits

- FormFit cannot turn a busy background into a plain white/blue one — stand
  against a plain wall in daylight.
- PNG cannot be quality-tuned, so strict KB limits usually need JPG.
- HEIC depends on your browser; export as JPG first if it fails.
- Real-phone feel (Redmi Note 11 class) still needs a human check.

## v2 ideas

- Background whitening for near-plain walls, signature ink cleanup
  (threshold to pure black on white), print sheet of 8 passport photos,
  Urdu UI toggle, more portal presets as students report them.

## Credit

Built by Abyaan Basit with AI assistance while learning.
