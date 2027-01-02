"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const sandbox = { module: { exports: {} }, console };
vm.runInNewContext(script, sandbox);
const L = sandbox.module.exports;
let n = 0; const eq = (a,b,m)=>{ assert.strictEqual(JSON.stringify(a),JSON.stringify(b),m); n++; };
const ok = (c,m)=>{ assert.ok(c,m); n++; };

eq(L.TESTS.length, 8, "8 tests");
eq(L.TESTS.reduce((s,t)=>s+t.weight,0), 100, "weights sum to 100");
eq(new Set(L.TESTS.map(t=>t.id)).size, 8, "unique ids");
eq(L.CHECKS.length, 6, "6 checklist items");

let s = L.scoreInspection({});
eq(s.done,0); eq(s.score,null); eq(s.coverage,0);
eq(L.verdictFor(s).word, "Not inspected yet");

s = L.scoreInspection({display:"pass"});
eq(s.done,1); eq(s.score,100); eq(s.coverage,13);
eq(L.verdictFor(s).word, "Inspection in progress");

const allPass = {}; L.TESTS.forEach(t=>allPass[t.id]="pass");
s = L.scoreInspection(allPass);
eq(s.score,100); eq(s.failed,[]); eq(L.verdictFor(s).word,"Buy it"); eq(L.verdictFor(s).stamp,"BUY");

const someFail = {...allPass, speakers:"fail", vibration:"fail"}; // 100-12-8=80
s = L.scoreInspection(someFail);
eq(s.score,80); eq(s.failed,["Speakers L / R","Vibration motor"]);
eq(L.verdictFor(s).word,"Negotiate hard");
ok(L.verdictFor(s).line.includes("Speakers L / R"), "negotiate line names faults");

const manyFail = {...allPass, display:"fail", touch:"fail", battery:"fail"}; // 100-48=52
s = L.scoreInspection(manyFail);
eq(s.score,52); eq(L.verdictFor(s).word,"Walk away");

const edge90 = {...allPass, sensors:"fail"}; // 90 exactly
eq(L.scoreInspection(edge90).score,90);
eq(L.verdictFor(L.scoreInspection(edge90)).word,"Buy it");
const edge70 = {...allPass, display:"fail", vibration:"fail", camera:"fail"}; // 100-36=64
eq(L.verdictFor(L.scoreInspection(edge70)).word,"Walk away");
const edge70b = {...allPass, display:"fail", speakers:"fail"}; // 70 exactly
eq(L.scoreInspection(edge70b).score,70);
eq(L.verdictFor(L.scoreInspection(edge70b)).word,"Negotiate hard");

eq(L.gridCoverage(0,8,14),0);
eq(L.gridCoverage(112,8,14),100);
eq(L.gridCoverage(56,8,14),50);
eq(L.gridCoverage(999,8,14),100, "clamped");
eq(L.gridCoverage(10,0,0),0, "zero grid safe");

eq(L.formatBytes(0),"0 B");
eq(L.formatBytes(512),"512 B");
eq(L.formatBytes(1024),"1.0 KB");
eq(L.formatBytes(1536*1024),"1.5 MB");
eq(L.formatBytes(2.5*1024**3),"2.5 GB");
eq(L.formatBytes(-5),"unknown");
eq(L.formatBytes(NaN),"unknown");

const report = L.buildReport(someFail, {imei:true}, {touch:"Touch coverage 100%"}, "2027-01-02");
ok(report.includes("[PASS] Display colours"), "report pass line");
ok(report.includes("[FAIL] Speakers L / R"), "report fail line");
ok(report.includes("[x] IMEI matches"), "report checklist ticked");
ok(report.includes("[ ] PTA approval"), "report checklist unticked");
ok(report.includes("Health score: 80/100"), "report score");
ok(report.includes("Verdict: NEGOTIATE HARD"), "report verdict");
ok(report.includes("Touch coverage 100%"), "report note kept");
const empty = L.buildReport({}, {}, {}, "2027-01-02");
ok(empty.includes("not scored"), "empty report honest");

// offline / safety invariants in the shipped file
ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g,"")), "no external URLs");
ok(!/api[_-]?key|secret|password/i.test(html), "no secrets wording");
ok(html.includes("Built by Abyaan Basit with AI assistance while learning"), "honest credit");
ok(html.includes("[hidden]{display:none!important}"), "hidden guard");
ok(html.includes("prefers-reduced-motion"), "reduced motion");
ok(!html.includes("BS AI"), "no wrong degree");

console.log(`pocket-inspector: ${n}/${n} tests passed`);
