// LinkLens core tests — extracts the pure analyzer from index.html and asserts behaviour.
// Run: node tests/test-linklens.js
"use strict";
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const match = html.match(/<script id="linklens-core">([\s\S]*?)<\/script>/);
if (!match) { console.error("FAIL: core script not found"); process.exit(1); }
eval(match[1]);
const { analyze, registeredDomain, editDistance, visualFold } = globalThis.LinkLens;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (extra ? "  -> " + extra : "")); }
}
function has(result, substr) {
  return result.findings.some(f => f.title.toLowerCase().includes(substr.toLowerCase()));
}

// --- Clean links must score low (false-positive guard) ---
const clean = [
  "https://accounts.google.com/signin",
  "https://github.com/login",
  "https://en.wikipedia.org/wiki/Phishing",
  "https://www.bbc.co.uk/news",
  "https://example.com/",
  "https://docs.python.org/3/library/urllib.html",
];
for (const u of clean) {
  const r = analyze(u);
  check(`clean scores <20: ${u}`, r.ok && r.score < 20 && r.band === "clean", `score=${r.score} band=${r.band} findings=${r.findings.map(f=>f.title).join("|")}`);
}

// --- Phishing patterns must score high ---
const phish = [
  ["https://paypal.com.login-secure.xyz/account/verify", 70, "subdomain"],
  ["https://g00gle-login.top/signin", 45, "look-alike"],
  ["http://185.220.14.9/paypal/login.php", 45, "IP address"],
  ["https://netflix.com@billing-update.click/renew", 45, "@"],
  ["https://secure-appleid-verify.top/account", 45, "glued"],
  ["https://www.paypa1.com/signin", 30, "look-alike"],
  ["https://micros0ft.com/login", 30, "look-alike"],
  ["https://xn--pple-43d.com/login", 25, "Punycode"],
  ["https://amaz0n-security.xyz/verify-account", 45, null],
  ["http://example.com@185.220.14.9:8080/login/verify/password", 70, null],
];
for (const [u, min, needle] of phish) {
  const r = analyze(u);
  check(`phish scores >=${min}: ${u}`, r.ok && r.score >= min, `score=${r.score}`);
  if (needle) check(`  ...explains "${needle}"`, has(r, needle), r.findings.map(f => f.title).join(" | "));
}

// --- Caution band ---
const short = analyze("https://bit.ly/3xK9pQ2");
check("shortener flagged as caution+", short.ok && short.score >= 18 && has(short, "Shortened"), `score=${short.score}`);
const httpOnly = analyze("http://example.com/page");
check("plain http flagged, not high", httpOnly.ok && httpOnly.score >= 15 && httpOnly.score < 45, `score=${httpOnly.score}`);

// --- Dangerous schemes / invalid input ---
check("javascript: blocked high", analyze("javascript:alert(1)").score >= 60);
check("data: blocked high", analyze("data:text/html,<script>1</script>").score >= 60);
check("empty input errors", analyze("").ok === false);
check("spaces error", analyze("not a link").ok === false);
check("garbage errors", analyze("://%%%").ok === false);
check("bare domain accepted", analyze("example.com/path").ok === true);
check("bare phish domain still caught", analyze("g00gle-login.top/signin").score >= 40);

// --- Registered-domain parsing ---
check("co.uk handled", registeredDomain("www.bbc.co.uk").domain === "bbc.co.uk");
check("com.pk handled", registeredDomain("portal.example.com.pk").domain === "example.com.pk");
check("subdomains split", registeredDomain("a.b.example.com").subdomains.join(".") === "a.b");
check("plain domain", registeredDomain("example.com").domain === "example.com");

// --- Helpers ---
check("editDistance kitten/sitting=3", editDistance("kitten", "sitting") === 3);
check("visualFold g00gle", visualFold("g00gle") === "google");
check("visualFold rnicrosoft", visualFold("rnicrosoft") === "microsoft");

// --- Determinism & bounds ---
for (const u of [...clean, ...phish.map(p => p[0])]) {
  const a = analyze(u), b = analyze(u);
  check(`deterministic + bounded: ${u.slice(0, 42)}`, a.score === b.score && a.score >= 0 && a.score <= 100);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
