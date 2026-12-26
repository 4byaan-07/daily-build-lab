# 🔍 LinkLens — see where a link really goes

A private, **100% offline** phishing-link inspector and spot-the-phish trainer. Paste a suspicious link from an email, SMS, DM, or QR code and LinkLens takes it apart on your own device — revealing the real registered domain and explaining every red flag in plain English. The link is never visited, never sent anywhere, and history never leaves your browser.

![LinkLens inspecting a phishing link](screenshots/01-inspect-phish-desktop.svg)

| A clean link | Spot-the-phish quiz | Learn the tricks |
|---|---|---|
| ![Clean result](screenshots/02-inspect-clean-desktop.svg) | ![Quiz](screenshots/03-quiz-desktop.svg) | ![Learn](screenshots/04-learn-desktop.svg) |

## Why I built this

I'm a first-semester BS Cyber Security student, and phishing is the attack almost everyone actually meets. Most link checkers ask you to upload the suspicious link to *their* server. LinkLens takes the opposite approach: teach your eyes to read a URL — right-to-left, registered domain first — with an analyser that runs entirely in the page.

## Features

- **Instant offline inspection** — paste a link, get a 0–100 risk score with an animated odometer gauge and a plain-English verdict (clean / caution / suspicious / high risk).
- **Link anatomy** — the address is split into scheme, ignored username, subdomain "decoration", the highlighted **registered domain (the real owner)**, port, path, and query — including correct handling of endings like `co.uk` and `com.pk`.
- **16 phishing-trick detectors**, each explained, not just flagged:
  - brand name hiding in a subdomain (`paypal.com.login-secure.xyz`)
  - visual look-alikes (`g00gle`, `paypa1`, `rnicrosoft`) via character folding
  - brand glued into a stranger's domain (combosquatting) and near-miss spellings (edit distance)
  - the `@` username trick — including the encoded `%40` version
  - punycode / homograph domains (`xn--…`), raw IP hosts, non-standard ports
  - shortened links that hide the destination, risky throwaway TLDs, trust words ("secure", "verify"), hyphen salads, subdomain walls, open-redirect parameters, direct program downloads (`.exe`, `.apk`, …), plain-http, and dangerous `javascript:` / `data:` links
- **Honest scoring** — every finding shows its points; a clean score is labelled "no obvious tricks", never "safe", and the app points you to a reputation checker (Google Safe Browsing / VirusTotal) for a second opinion *without opening the link*.
- **🎯 Spot the phish** — an 8-round quiz mixing genuine addresses with traps, with streaks, explanations, and one-tap "inspect it in LinkLens".
- **🧠 Learn the tricks** — six illustrated cards covering the subdomain costume, look-alike letters, combosquatting, the @ trick, short links, and why https ≠ honest.
- **Private by design** — zero network requests, zero trackers; recent inspections live only in your browser's local storage and can be deleted in one tap. Copyable text report for warning family/friends.
- **Premium feel** — cream/white/blue glassmorphism, text-decode title, odometer score digits, staggered finding cards, toast stack, dark mode, reduced-motion support, keyboard friendly, fully responsive.

## How to run

No build step, no dependencies, no server needed:

```bash
# just open it
open index.html        # macOS
xdg-open index.html    # Linux
# or serve it
python3 -m http.server 8000   # then visit http://localhost:8000
```

Try the built-in examples, or deep-link a demo state: `index.html?demo=phish`, `?demo=clean`, `?demo=quiz`, `?demo=learn`.

## Tests

The analyser is a pure function embedded in `index.html`; the test suite extracts and exercises it in Node:

```bash
node tests/test-linklens.js
# 56 passed, 0 failed
```

Coverage includes false-positive guards (genuine Google/GitHub/Wikipedia/BBC links must score "clean"), ten phishing patterns that must score suspicious-or-higher *with the right explanation*, dangerous schemes, invalid input, registered-domain parsing (`co.uk`, `com.pk`), and determinism/score bounds.

## Tech stack

Single-file HTML/CSS/JavaScript (56 KB). No libraries, no fonts to download, no network calls — it works from a USB stick on a plane. The `URL` API does the parsing; all heuristics are original, hand-written code.

## What I learned

- A URL's identity is its **registered domain**, read right-to-left — subdomains are free decoration anyone can choose.
- Look-alike detection needs **visual folding** (`0→o`, `1→l`, `rn→m`) *plus* edit distance; either alone misses real attacks (my first test run caught `g00gle-login` slipping through).
- Heuristics must be honest about limits: https proves encryption, not honesty, and a clean structural score can't prove a site is good.
- Testing the *feel* matters as much as the logic — screenshot review caught mobile overflow and a clipping score odometer that unit tests couldn't see.

## Ideas for v2

- Optional, explicit "expand this short link" via a user-chosen expander (still never auto-visiting).
- QR-code image drop: decode locally and inspect the link inside.
- More brand/local-bank coverage and a shareable "teach your family" one-page mode.
- Browser-extension version that annotates links on hover.

## Safety note

LinkLens is a **defensive learning tool**. It never visits, shortens, or generates links; every example is fictional or defanged text, and nothing in the app is a clickable suspicious link. A high score means "stop and verify through the official app/site", not proof of crime — and a low score is not a guarantee of safety.

---

Built by Abyaan Basit with AI assistance while learning.
