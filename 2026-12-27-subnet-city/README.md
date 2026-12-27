# 🏘️ Subnet City — See where your network lives

**Your network is a street. Hosts are the houses.** Subnet City turns IPv4 subnetting into a city you can see: the network address is the street signpost, usable hosts are the homes, and the broadcast address is the town crier at the far end. Drag the prefix fence and the whole street redraws itself.

![Subnet City explore view](screenshots/01-explore-desktop.svg)

## Why it exists

Subnetting looks like a memory test until you see the split. Most calculators just print numbers; Subnet City shows *where* an address lives, so the formulas (network, broadcast, usable range, “minus two”) become things you can point at — and rebuild from memory in an exam or an interview.

## Features

- **Living city stage** — dusk skyline, street sign with your CIDR, signpost house (network), lit homes (usable hosts) and the flagged town-crier house (broadcast), with road labels for the exact range.
- **Prefix fence slider** (/0–/32) plus presets: Home LAN /24, Office floor /26, Campus /20, Router link /30, Single host /32.
- **Tappable 32-bit strip** — network bits in gold, host bits in teal; tap any bit to move the fence there.
- **Full results** — network CIDR, usable range and count, broadcast, subnet mask, wildcard mask, block size, and address type (private RFC 1918, loopback, link-local, multicast, CGNAT, public) with a plain-English note.
- **Honest edge cases** — warns when you type the network or broadcast address itself; /31 (RFC 3021 point-to-point) and /32 (single host) handled correctly.
- **Split the street** — carve the current network into 2/4/8/16 equal neighbourhoods with a proportional bar and a table (CIDR, usable range, broadcast, hosts), including a clear message when there are not enough host bits to borrow.
- **Same-street checker** — enter a second device and learn whether the two can talk directly or need a router (default gateway).
- **Mayor quiz** — 8 rounds (find the street, find the crier, count the homes, same street or router?) with streaks, a saved best score, and an explanation after every answer.
- **Learn cards** — the four ideas behind every subnet, in street language.
- **Copy summary**, random-address button, and a local history of streets you visited.
- **100% offline and private** — one self-contained HTML file, zero external requests, no tracking; addresses you type never leave your device. History and best score stay in `localStorage`.

| Split into neighbourhoods | Quiz |
|---|---|
| ![Split view](screenshots/04-split-desktop.svg) | ![Quiz view](screenshots/03-quiz-desktop.svg) |

![Mobile view](screenshots/02-explore-mobile.svg)

## How to run

Open `index.html` in any modern browser — that is it. No build step, no server, no internet needed. It works from a downloaded file, a USB stick, or GitHub Pages.

## How to use

1. Type an IPv4 address (try `192.168.1.130`) and drag the prefix slider to `/26`.
2. Read the street: network `192.168.1.128/26`, homes `.129 – .190` (62 usable), broadcast `.191`.
3. Tap bits in the 32-bit strip to feel how each borrowed bit halves the street.
4. Split the street into 4 neighbourhoods, check whether a second device is a neighbour, then take the quiz.

## Tech stack

- Single-file HTML/CSS/JavaScript (no frameworks, no CDNs, system fonts, inline SVG houses/skyline).
- Pure, DOM-free subnet maths core (`analyze`, `splitSubnets`, `sameSubnet`, quiz generator) embedded in the page and unit-tested from Node.
- Accessible by design: labelled controls, keyboard-focusable bits and options, `aria-live` results, reduced-motion support, responsive down to small phones.

## Tests

```bash
node tests/test-subnet-city.js
# 75 passed, 0 failed
```

Coverage includes textbook cases (/26, /27 block-size, /20 interesting-octet), edge prefixes (/0, /8, /30, /31, /32), signpost/crier detection, address classification boundaries (172.31 private vs 172.32 public), invalid-input rejection (leading zeros, 256, missing octets…), split contiguity/no-overlap, same-subnet checks at different fence positions, and 300 seeded quiz questions verified well-formed.

## What I learned

- A mask is just a fence: everything left of it names the street, everything right of it numbers the houses — every subnet formula falls out of that one split.
- The “minus two” rule and its /31–/32 exceptions are much easier to remember as the signpost and the town crier.
- Unsigned 32-bit maths in JavaScript needs care (`>>> 0`, multiplication instead of shifts for octets) or addresses above `128.0.0.0` go negative.

## Ideas for v2

- IPv6 avenue (128-bit street, prefix delegation).
- VLSM planner: give each neighbourhood a required home count and pack them efficiently.
- “Plan my LAN” mode with gateway/DHCP suggestions and CSV export.
- Timed exam mode with a printable cheat sheet.

## Credit

Built by Abyaan Basit with AI assistance while learning. Original code and artwork; subnetting concepts are standard networking knowledge (CIDR, RFC 1918, RFC 3021).
