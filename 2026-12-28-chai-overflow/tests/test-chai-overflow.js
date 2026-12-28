// Chai Overflow core tests — extracts the pure logic from index.html and asserts behaviour.
// Run: node tests/test-chai-overflow.js
"use strict";
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const match = html.match(/<script id="chai-core">([\s\S]*?)<\/script>/);
if (!match) { console.error("FAIL: core script not found"); process.exit(1); }
eval(match[1]);
const C = globalThis.ChaiCore;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (extra ? "  -> " + extra : "")); }
}
function near(name, got, want, tol) {
  check(name, Math.abs(got - want) <= tol, `got ${got}, want ${want} ±${tol}`);
}

// --- difficulty table sanity ---
for (const key of ["easy", "medium", "hard"]) {
  const d = C.DIFFS[key];
  check(`${key} flow/band/patience positive`, d.flow > 0 && d.band > 0 && d.patience > 0);
}
check("hard flows faster than easy", C.DIFFS.hard.flow > C.DIFFS.easy.flow);
check("hard band narrower than easy", C.DIFFS.hard.band < C.DIFFS.easy.band);
check("8 cups per shift", C.CUPS_PER_SHIFT === 8);

// --- cup generation: bounds + ramp, 600 seeded cups per difficulty ---
for (const key of ["easy", "medium", "hard"]) {
  const rng = C.makeRng(1234);
  let ok = true;
  for (let i = 0; i < 600; i++) {
    const cup = C.makeCup(rng, i % 8, key);
    if (!(cup.target >= 64 && cup.target <= 88)) ok = false;
    if (!(cup.band >= 2.6 && cup.band <= C.DIFFS[key].band)) ok = false;
    if (!(cup.flow >= C.DIFFS[key].flow)) ok = false;
    if (!(cup.patience >= 8)) ok = false;
  }
  check(`${key}: 600 cups within target/band/flow/patience bounds`, ok);
}
{
  const rng = C.makeRng(99);
  const first = C.makeCup(rng, 0, "medium");
  const last = C.makeCup(C.makeRng(99), 7, "medium");
  check("later cups flow faster", last.flow > first.flow, `${first.flow} -> ${last.flow}`);
  check("later cups band narrower", last.band < first.band, `${first.band} -> ${last.band}`);
  check("counter bump only from cup 5", C.makeCup(C.makeRng(1), 3, "medium").bump === false &&
        C.makeCup(C.makeRng(1), 4, "medium").bump === true);
  // deterministic seed
  const a = C.makeCup(C.makeRng(42), 0, "medium");
  const b = C.makeCup(C.makeRng(42), 0, "medium");
  check("same seed = same cup", a.target === b.target && a.flow === b.flow);
}

// --- pour physics ---
{
  // hold 1s at medium cup-1 flow (34%/s) from empty
  let s = { fill: 0, drip: 0 };
  for (let i = 0; i < 120; i++) s = C.stepFill(s.fill, s.drip, true, 1 / 120, 34);
  near("hold 1.0s @34%/s fills 34%", s.fill, 34, 0.01);
  check("drip armed while pouring", s.drip === C.DRIP_SECONDS);
  // release: drip adds a bounded, predictable amount then stops
  const before = s.fill;
  for (let i = 0; i < 240; i++) s = C.stepFill(s.fill, s.drip, false, 1 / 120, 34);
  const added = s.fill - before;
  near("post-release drip matches dripTotal()", added, C.dripTotal(34), 0.05);
  check("drip is a real anticipation tax (2-6%)", added > 2 && added < 6, `added ${added.toFixed(2)}%`);
  check("drip fully stops", s.drip === 0);
  const stopped = s.fill;
  s = C.stepFill(s.fill, s.drip, false, 1, 34);
  check("no phantom fill after drip ends", s.fill === stopped && s.rate === 0);
  // tap = small top-up
  let tap = { fill: 50, drip: 0 };
  for (let i = 0; i < 12; i++) tap = C.stepFill(tap.fill, tap.drip, true, 1 / 120, 34); // 0.1s tap
  for (let i = 0; i < 120; i++) tap = C.stepFill(tap.fill, tap.drip, false, 1 / 120, 34);
  check("0.1s tap tops up 5-9% (usable fine control)", tap.fill - 50 > 5 && tap.fill - 50 < 9,
        `+${(tap.fill - 50).toFixed(2)}%`);
  // time to flood from empty on hard cup 8 (flow 43+7*1.3=52.1)
  let f = { fill: 0, drip: 0 }, t = 0;
  while (f.fill <= 100 && t < 10) { f = C.stepFill(f.fill, f.drip, true, 1 / 240, 52.1); t += 1 / 240; }
  near("hard cup 8 floods after ~1.92s hold", t, 100 / 52.1, 0.02);
  // skilled play: stop early by dripTotal -> land on target (all difficulties)
  for (const key of ["easy", "medium", "hard"]) {
    const cup = C.makeCup(C.makeRng(7), 4, key);
    let g = { fill: 0, drip: 0 }, guard = 0;
    while (g.fill < cup.target - C.dripTotal(cup.flow) && guard++ < 5000)
      g = C.stepFill(g.fill, g.drip, true, 1 / 240, cup.flow);
    guard = 0;
    while (g.drip > 0 && guard++ < 500) g = C.stepFill(g.fill, g.drip, false, 1 / 240, cup.flow);
    near(`${key}: release-early strategy lands on target`, g.fill, cup.target, 0.6);
  }
}

// --- scoring ---
{
  const target = 76, band = 5.5;
  check("exact target = 100 perfect", C.scoreCup(76, target, band).points === 100 &&
        C.scoreCup(76, target, band).grade === "perfect");
  check("within 1.6% = perfect", C.scoreCup(77.5, target, band).grade === "perfect");
  const edge = C.scoreCup(76 + band, target, band);
  check("band edge = great, 70 pts", edge.grade === "great" && edge.points === 70, JSON.stringify(edge));
  const inBand = C.scoreCup(79, target, band);
  check("in band scores 70-96", inBand.grade === "great" && inBand.points >= 70 && inBand.points <= 96);
  check("just outside band = okay", C.scoreCup(76 + band + 4, target, band).grade === "okay");
  check("way under = stingy, small points", C.scoreCup(30, target, band).grade === "stingy" &&
        C.scoreCup(30, target, band).points <= 15);
  check("over but under 100 = risky", C.scoreCup(98, target, band).grade === "risky");
  check("100 exactly is not a flood", C.scoreCup(100, target, band).grade !== "flood");
  const flood = C.scoreCup(100.01, target, band);
  check("over 100 = flood, 0 points", flood.grade === "flood" && flood.points === 0);
  // monotonic: closer to target never scores less (under side)
  let mono = true, prev = -1;
  for (let fill = 20; fill <= 76; fill += 2) {
    const p = C.scoreCup(fill, target, band).points;
    if (p < prev) mono = false;
    prev = p;
  }
  check("score monotonic as fill approaches target", mono);
  // every grade has verdicts
  for (const g of ["perfect", "great", "okay", "stingy", "risky", "flood"]) {
    const v = C.verdict(g, C.makeRng(3));
    check(`verdict exists for ${g}`, typeof v === "string" && v.length > 8);
  }
}

// --- stars + review ---
check("82% of max = 3 stars", C.starsFor(656, 8) === 3);
check("58% of max = 2 stars", C.starsFor(464, 8) === 2);
check("34% of max = 1 star", C.starsFor(272, 8) === 1);
check("below 34% = 0 stars", C.starsFor(200, 8) === 0);
check("many floods = mop review", /mop/i.test(C.reviewFor(500, 5, 8)));
check("3-star review exists", C.reviewFor(700, 0, 8).length > 10);

// --- full simulated shift with a human-like timing error ---
{
  const rng = C.makeRng(2026);
  let total = 0, floods = 0;
  for (let i = 0; i < 8; i++) {
    const cup = C.makeCup(rng, i, "medium");
    const reactionError = (rng() - 0.5) * 0.14; // ±70ms release error
    let s = { fill: 0, drip: 0 }, guard = 0;
    const stopAt = cup.target - C.dripTotal(cup.flow) + reactionError * cup.flow;
    while (s.fill < stopAt && guard++ < 5000) s = C.stepFill(s.fill, s.drip, true, 1 / 240, cup.flow);
    guard = 0;
    while (s.drip > 0 && guard++ < 500) s = C.stepFill(s.fill, s.drip, false, 1 / 240, cup.flow);
    const res = C.scoreCup(s.fill, cup.target, cup.band);
    if (res.grade === "flood") floods++;
    total += res.points;
  }
  check("skilled shift (medium, ±70ms error) scores 600+", total >= 600, `total ${total}`);
  check("skilled shift has no floods", floods === 0);
}

// --- offline / hygiene of the shipped file ---
check("no http(s) references (fully offline)", !/https?:\/\//.test(html));
check("no external script/link tags", !/<script[^>]+src=|<link[^>]+href=/.test(html));
check("honest credit present", html.includes("Built by Abyaan Basit with AI assistance while learning"));
check("no placeholder text", !/lorem|TODO|FIXME|placeholder/i.test(html));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
