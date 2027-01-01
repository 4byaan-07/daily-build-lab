# 🌻 Recall Garden — Grow a garden by remembering

A gentle quiz game where every correct answer makes a plant bloom — and every
missed question quietly **returns a few questions later**, because remembering
something twice, spaced out, is how it actually sticks.

**▶ Live:** https://recallgarden.vercel.app

![Menu](screenshots/01-menu-desktop.svg)

## Why it works this way

Most quiz apps punish a wrong answer and move on. Recall Garden is built on
three well-supported learning ideas:

- **Retrieval practice** — answering from memory beats re-reading.
- **Spacing** — a missed question is re-asked after three others (once), at
  half XP, so the second attempt is effortful but winnable.
- **Corrective feedback** — every answer comes with a one-line explanation
  immediately, while the attempt is still fresh.

## Features

- **60 original questions in 5 decks** — Logic & Sets, Calculus Seeds, English
  Words, Computer Basics, Earth & Space (12 each, Easy/Medium/Hard tags).
- **3 modes** — 🌻 Garden Run (10 questions, 20 s each), 🌵 Survival (whole
  deck, 3 hearts), 🍃 Calm Review (no timer, missed questions keep returning).
- **A living 3D garden** — original procedural Three.js models: 10 varied
  flower species (sunflower, tulip, daisy, rose, lavender, hibiscus, marigold,
  bluebell, poppy, lily) grow seed → sprout → bloom as you answer, over
  instanced wind-swayed grass, textured soil and hills, under a rayed sun.
  Uncapped display-rate rendering (60/90/120Hz+) with refresh-aware adaptive
  resolution, instanced petals/leaves and delta-time animation — same graphics,
  smoother motion; mobile uses a two-row layout with bigger
  flowers. Flat SVG garden remains as a no-WebGL fallback.
- **XP, streaks and mastery** — speed and streak bonuses, per-deck best score,
  total XP and best streak saved in `localStorage` (nothing leaves the browser).
- **Review list** — questions still missed at the end are listed with answers
  and explanations, plus a one-tap *Retry missed* round.
- **Accessible by default** — keyboard play (1–4 / A–D, Enter), large touch
  targets, visible focus, `prefers-reduced-motion` support plus an in-app
  Motion toggle, and a sound toggle for the procedural garden sounds (pop,
  whoosh, sparkle, bloom fanfare, wind + birdsong ambience — all synthesized
  live with WebAudio, no audio files).
- **✨ Import your notes (premium)** — upload/paste subject notes (.txt/.md/
  text-PDF incl. Chrome/Skia CID-font PDFs/photo), the game identifies the subject, extracts quality-checked
  MCQs locally, and saves a playable exam deck on your device. Optional
  bring-your-own-key AI enhance (Gemini/OpenAI); no key is built in and notes
  never leave the device unless you explicitly use your own key. If a question's
  answer is missing from the notes, a built-in knowledge base resolves common
  terms locally, and a user-triggered Wikipedia lookup (only the term/question
  is sent, never your notes) can find the rest — source-tagged in the preview,
  and weak evidence is refused rather than guessed.
  See `ARCHITECTURE-notes-import.md`.
- **👤 Guest or Google account** — Guest mode is fully local/offline and
  nothing is locked. Optional Google login (Supabase Auth) keeps each user's
  notes, decks, XP and mastery separate and syncs them across devices via
  Supabase Postgres with Row Level Security (each user only ever sees their
  own rows). Duplicate notes are detected by content hash — re-adding shows
  "These notes are already added" with a Replace option instead of making a
  second copy. Saved decks delete by long-press (or the 🗑 button). Setup:
  `SUPABASE-SETUP.md` + `supabase/schema.sql`. Until a Supabase project URL +
  anon (public) key are configured, the Google button explains setup is
  pending and Guest mode carries on.
- **Offline by default, one file** — no tracking, no embedded API keys or
  secrets. Just open `index.html` (Google redirect needs the live site or
  localhost; Guest works from a file too).

![Quiz](screenshots/02-quiz-desktop.svg)
![Results](screenshots/03-results-desktop.svg)
![Mobile](screenshots/04-menu-mobile.svg)
![Import notes](screenshots/06-import-desktop.svg)
![Account](screenshots/08-account-mobile.svg)
![Duplicate notes blocked](screenshots/10-duplicate-mobile.svg)
![Long-press delete](screenshots/11-delete-mobile.svg)

## How to run

Open `index.html` in any modern browser — double-click it, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Controls

| Action | Mouse / touch | Keyboard |
|---|---|---|
| Pick a deck / mode | Tap a card | Tab + Enter |
| Answer | Tap an option | `1`–`4` or `A`–`D` |
| Next question | Dock button | `Enter` |

All controls live in one bottom dock, so nothing overlaps the garden.

## Tech

- Single self-contained `index.html` (~252 KB; Three.js + garden models gzip-embedded).
- Pure quiz core (decks, seeded shuffle, run state machine, spaced requeue,
  XP/scoring) separated from the UI and unit-tested in Node.
- Procedural 3D garden (`garden3d.src.js`, rebuild with `python3 build.py`); WebAudio synth sounds (no audio files).
- Cream / white / blue palette with one solid headline colour; motion follows
  a 100–500 ms budget, transform/opacity only.

## Tests

```bash
node tests/test-recall-garden.js   # logic + 3D surface tests
node tests/test-notes-import.js    # notes/PDF extraction + MCQ tests
node tests/test-accounts-sync.js   # guest migration, namespaces, duplicates,
                                   # long-press, Supabase merge (fake rows)
```

Plus an in-browser autotest (`index.html?autotest=1`) that plays a full run
through the real UI — including a deliberate miss that must return three
questions later, a Survival run that must end after three hearts, and mobile
overflow / touch-target checks.

## What I learned

- Spacing can live *inside* one session: re-asking after three questions is
  simple to implement as a queue insert, and it changes how a wrong answer feels.
- Extracting a pure logic core from the page makes game rules testable with
  exact numbers (XP totals, requeue position, accuracy) instead of vibes.
- A fixed bottom dock needs the page to reserve space for it, or it hides the
  very cards it is meant to launch — caught by screenshot, fixed by layout.

## Ideas for v2

- Daily seed: the same 10 questions for everyone each day, with a shareable score.
- More decks (world history, everyday science) and a "mixed garden" mode.
- A weekly mastery view showing which decks are wilting and need watering.

---

Built by Abyaan Basit with AI assistance while learning.
