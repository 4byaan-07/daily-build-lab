// Subnet City core tests — extracts the pure maths from index.html and asserts behaviour.
// Run: node tests/test-subnet-city.js
"use strict";
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const match = html.match(/<script id="subnet-city-core">([\s\S]*?)<\/script>/);
if (!match) { console.error("FAIL: core script not found"); process.exit(1); }
eval(match[1]);
const SC = globalThis.SubnetCity;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (extra ? "  -> " + extra : "")); }
}
function eq(name, got, want) { check(name, got === want, `got ${got}, want ${want}`); }

// --- Known textbook cases ---
let r = SC.analyze("192.168.1.130", 26);
eq("/26 network", r.network, "192.168.1.128");
eq("/26 broadcast", r.broadcast, "192.168.1.191");
eq("/26 first usable", r.firstUsable, "192.168.1.129");
eq("/26 last usable", r.lastUsable, "192.168.1.190");
eq("/26 usable hosts", r.usable, 62);
eq("/26 mask", r.mask, "255.255.255.192");
eq("/26 wildcard", r.wildcard, "0.0.0.63");
eq("/26 cidr", r.cidr, "192.168.1.128/26");

r = SC.analyze("192.168.1.37", 24);
eq("/24 network", r.network, "192.168.1.0");
eq("/24 broadcast", r.broadcast, "192.168.1.255");
eq("/24 usable", r.usable, 254);

r = SC.analyze("10.20.30.40", 27);
eq("/27 network (block-size trick)", r.network, "10.20.30.32");
eq("/27 broadcast", r.broadcast, "10.20.30.63");
eq("/27 usable", r.usable, 30);

r = SC.analyze("172.16.5.4", 20);
eq("/20 network (interesting octet is 3rd)", r.network, "172.16.0.0");
eq("/20 broadcast", r.broadcast, "172.16.15.255");
eq("/20 mask", r.mask, "255.255.240.0");
eq("/20 usable", r.usable, 4094);

// --- Edge prefixes ---
r = SC.analyze("192.168.100.1", 30);
eq("/30 usable", r.usable, 2);
eq("/30 range", r.firstUsable + "-" + r.lastUsable, "192.168.100.1-192.168.100.2");
eq("/30 broadcast", r.broadcast, "192.168.100.3");

r = SC.analyze("10.0.0.0", 31);
eq("/31 usable (RFC 3021)", r.usable, 2);
eq("/31 both usable", r.firstUsable + "-" + r.lastUsable, "10.0.0.0-10.0.0.1");

r = SC.analyze("8.8.8.8", 32);
eq("/32 usable", r.usable, 1);
eq("/32 network = host", r.network, "8.8.8.8");
eq("/32 broadcast = host", r.broadcast, "8.8.8.8");

r = SC.analyze("1.2.3.4", 0);
eq("/0 network", r.network, "0.0.0.0");
eq("/0 broadcast", r.broadcast, "255.255.255.255");
eq("/0 total", r.total, 4294967296);

r = SC.analyze("10.1.2.3", 8);
eq("/8 network", r.network, "10.0.0.0");
eq("/8 usable", r.usable, 16777214);

// --- Signpost / crier detection ---
check("network address flagged", SC.analyze("192.168.1.128", 26).isNetworkAddress === true);
check("broadcast address flagged", SC.analyze("192.168.1.191", 26).isBroadcastAddress === true);
check("normal host not flagged", SC.analyze("192.168.1.130", 26).isNetworkAddress === false);

// --- Classification ---
eq("192.168 private", SC.analyze("192.168.0.5", 24).kind, "Private (RFC 1918)");
eq("172.31 private", SC.analyze("172.31.0.5", 24).kind, "Private (RFC 1918)");
eq("172.32 public", SC.analyze("172.32.0.5", 24).kind, "Public");
eq("127 loopback", SC.analyze("127.0.0.1", 8).kind, "Loopback");
eq("169.254 link-local", SC.analyze("169.254.1.1", 16).kind, "Link-local");
eq("224 multicast", SC.analyze("224.0.0.1", 4).kind, "Multicast");
eq("8.8.8.8 public", SC.analyze("8.8.8.8", 32).kind, "Public");

// --- Invalid input must fail cleanly, never throw ---
for (const bad of ["", "192.168.1", "192.168.1.256", "192.168.01.1", "abc.def.ghi.jkl",
                   "192.168.1.-1", "192.168.1.1.1", "  ", "192.168.1.x", null, 42]) {
  const res = SC.analyze(bad, 24);
  check(`invalid rejected: ${JSON.stringify(bad)}`, res.ok === false && typeof res.error === "string");
}
check("prefix 33 rejected", SC.analyze("10.0.0.1", 33).ok === false);
check("prefix -1 rejected", SC.analyze("10.0.0.1", -1).ok === false);
check("prefix 24.5 rejected", SC.analyze("10.0.0.1", 24.5).ok === false);

// --- Bits string ---
r = SC.analyze("192.168.1.130", 26);
eq("bits length 32", r.bits.length, 32);
eq("bits value", r.bits, "11000000101010000000000110000010");

// --- Splitting ---
let s = SC.splitSubnets("192.168.1.0", 24, 4);
check("split /24 into 4 ok", s.ok && s.newPrefix === 26 && s.rows.length === 4);
eq("split row 1", s.rows[0].cidr, "192.168.1.0/26");
eq("split row 4", s.rows[3].cidr, "192.168.1.192/26");
eq("split row 2 broadcast", s.rows[1].broadcast, "192.168.1.127");
check("split rows contiguous, no overlap",
  s.rows.every((row, i) => i === 0 || SC.octetsToInt(SC.parseIPv4(row.network)) >
    SC.octetsToInt(SC.parseIPv4(s.rows[i - 1].broadcast))));
check("split /30 into 16 impossible", SC.splitSubnets("10.0.0.0", 30, 16).ok === false);
check("split count 3 rejected", SC.splitSubnets("10.0.0.0", 24, 3).ok === false);
s = SC.splitSubnets("10.0.0.0", 8, 16);
check("split /8 into 16 -> /12s", s.ok && s.newPrefix === 12 && s.rows[15].cidr === "10.240.0.0/12");

// --- Same subnet ---
check("same /26 neighbours", SC.sameSubnet("192.168.1.130", "192.168.1.190", 26).same === true);
check("different /26 streets", SC.sameSubnet("192.168.1.130", "192.168.1.200", 26).same === false);
check("same pair, wider /24 fence", SC.sameSubnet("192.168.1.130", "192.168.1.200", 24).same === true);
check("sameSubnet invalid second", SC.sameSubnet("10.0.0.1", "nope", 24).ok === false);

// --- Quiz generator: seeded, always well-formed ---
function seeded(seed) { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
let quizOk = true, typesSeen = new Set();
for (let seed = 1; seed <= 300; seed++) {
  const q = SC.makeQuizQuestion(seeded(seed * 7919));
  if (!q.question || q.options.length !== 4 || !q.options.includes(q.answer) ||
      new Set(q.options).size !== 4 || !q.why) { quizOk = false; console.log("  bad quiz at seed", seed, q); break; }
  typesSeen.add(q.question.split(" ").slice(0, 3).join(" "));
}
check("300 seeded quiz questions well-formed (4 unique options, answer present, explanation)", quizOk);
check("quiz covers multiple question types", typesSeen.size >= 3, [...typesSeen].join(" | "));

// --- Round-trip int conversion at boundaries ---
for (const ip of ["0.0.0.0", "255.255.255.255", "128.0.0.1", "223.255.255.254"]) {
  eq("round-trip " + ip, SC.intToIPv4(SC.octetsToInt(SC.parseIPv4(ip))), ip);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
