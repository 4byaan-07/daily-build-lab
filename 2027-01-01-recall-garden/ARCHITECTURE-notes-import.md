# Recall Garden — Notes → MCQ Import Architecture (premium feature)

Status: MVP implemented locally 2027-01-01, **not pushed** — awaiting Abyaan approval.
Goal: user uploads subject notes → subject identified → MCQs extracted → saved as a
playable exam deck inside Recall Garden.

## Design principles
1. **Local-first / private by default.** Notes never leave the device in the default
   flow. No account, no server, no tracking. Decks live in `localStorage`.
2. **No embedded API key, ever.** The game ships keyless (same rule as Tuesday tools).
   AI enhancement is optional **BYO-key**: the user pastes *their own* Gemini/OpenAI
   key, it stays in tab memory only (never written to storage), and notes are sent
   to that provider only when the user explicitly taps "Enhance".
3. **Quality gate before play.** Every MCQ — local or AI — must pass `validateMcq`:
   4 unique options, valid answer index, sane lengths, answer not leaked in the
   question. Low-quality items are rejected and counted, never silently played.
4. **User stays in control.** Preview list with per-question untick, editable deck
   name, delete saved decks. Nothing auto-saves.
5. **Don't break the game.** Import UI sits below the mode picker (step 3); the
   simple mobile hero, 3D garden, 60/120 FPS path and sounds are untouched.
   Imported text is HTML-escaped everywhere it renders (notes are untrusted input).

## Pipeline
```
Upload / paste / sample
  ├─ .txt .md ──────────────► text
  ├─ .pdf ─► pdfTextFromRaw (Tj/TJ operators) + FlateDecode stream inflate
  │          (DecompressionStream) ─► text      [scanned PDFs: honest message]
  └─ photo ─► TextDetector OCR if the browser supports it
              else honest message (paste text / BYO-key AI)
        │
        ▼
classifyNotes(text)   keyword scoring over 10 subjects
                      (Cyber, CS, Maths, Biology, Chemistry, Physics,
                       English, History, Geography, Business) + confidence %
        │
        ▼
extractFacts(text)    "Term is …", "Term: …", bullet + paragraph definitions
parseExistingMcqs()   MCQs already in the notes (Q… A) B) C) D) Answer: B)
        │
        ▼
makeMcqs(text)        rotate 3 question types: term→definition,
                      definition→term, fill-the-blank; distractors drawn from
                      the user's own other facts (same-subject, plausible),
                      deterministic shuffle seeded by notes hash
        │
        ▼  (optional) BYO-key AI enhance: Gemini generateContent /
                      OpenAI chat completions, strict JSON prompt, 45s timeout,
                      output re-validated; failure keeps local MCQs
        ▼
Preview + untick ─► save deck {id: custom-<ts>, name, icon, colour, questions}
                    localStorage `recall-garden:customDecks` (max 10 decks,
                    60 questions each) ─► merged into DECKS on load ─►
                    playable in all 3 modes with spaced return, XP, mastery
```

## Data model
Imported deck = same shape as built-in decks, so the whole engine reuses it:
`{id, name, icon, colour, soft, blurb, questions:[{q, o[4], a, d, e}]}`.
Explanation `e` cites the source line from the user's notes.

## Honest limits (MVP)
- Local extractor is heuristic: definition-style notes work best; free-form prose
  yields fewer MCQs. BYO-key AI is the quality upgrade path.
- PDF: text-based PDFs only; scanned/image PDFs need OCR (browser-dependent).
- Photo OCR depends on the browser's `TextDetector` (not on all phones).
- AI model names are user-editable because provider model IDs change.
- localStorage is per-browser: decks don't sync across devices (by design, privacy).

## Future (only with approval)
- Spaced repetition across days for imported decks (1/3/7/30-day schedule).
- Export/import deck JSON to share with classmates.
- On-device OCR library (would grow file size — weigh against offline budget).
- Urdu notes support in classifier/extractor.

## Tests
- `node tests/test-notes-import.js` — classification, extraction, quality gate,
  existing-MCQ parsing, PDF text, escaping, no-key-storage, BYO endpoints only.
- `node tests/test-recall-garden.js` — original engine suite.
- Browser `?autotest=1` — import checks + full run through real UI.
- `?shot=import` — screenshot state with sample notes preview.
