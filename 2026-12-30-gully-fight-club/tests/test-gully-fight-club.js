'use strict';
/* Node tests: extract the pure CORE block from index.html and assert combat maths. */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const { CFG, clamp, comboScale, resolveHit, roundWinner, aiChoose, hitConnects, strikeCurve } =
  new Function(core + ';return {CFG,clamp,lerp,comboScale,resolveHit,roundWinner,aiChoose,hitConnects,strikeCurve};')();

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name); }
}
const seq = arr => { let i = 0; return () => arr[i++ % arr.length]; };

// config sanity
ok('arena bounds ordered', CFG.MIN_X < CFG.MAX_X && CFG.MAX_X <= CFG.W);
ok('best of three = 2 rounds to win', CFG.ROUNDS_TO_WIN === 2);
ok('special costs half the meter', CFG.SPECIAL_COST === CFG.METER_MAX / 2);
ok('kick hits harder and slower than punch',
  CFG.MOVES.kick.dmg > CFG.MOVES.punch.dmg && CFG.MOVES.kick.startup > CFG.MOVES.punch.startup);
ok('hitstop scales with move weight (research: light 2-3f, heavy 8-12f)',
  CFG.MOVES.punch.hitstop >= 33 && CFG.MOVES.kick.hitstop > CFG.MOVES.punch.hitstop);

// combo scaling
ok('first combo hit full damage', comboScale(1) === 1);
ok('combo scaling decreases', comboScale(2) < 1 && comboScale(3) < comboScale(2));
ok('combo scaling floors at 0.45', comboScale(99) === 0.45);

// resolveHit
const punch = resolveHit('punch', {});
ok('clean punch = 6 dmg, not blocked', punch.damage === 6 && !punch.blocked);
const blockedKick = resolveHit('kick', { blocking: true, grounded: true });
ok('blocked kick chips for 1', blockedKick.damage === 1 && blockedKick.blocked);
ok('blocking in the air does not block', !resolveHit('kick', { blocking: true, grounded: false }).blocked);
ok('blocked hit has less knockback', blockedKick.knockback < resolveHit('kick', {}).knockback);
ok('combo hit deals less than opener',
  resolveHit('punch', { combo: 4 }).damage < resolveHit('punch', { combo: 1 }).damage);
ok('hard CPU damage multiplier applies',
  resolveHit('kick', { dmgMul: CFG.DIFF.hard.dmg }).damage > resolveHit('kick', {}).damage);
ok('easy CPU damage multiplier softens',
  resolveHit('kick', { dmgMul: CFG.DIFF.easy.dmg }).damage < resolveHit('kick', {}).damage);
ok('damage never below 1', resolveHit('punch', { combo: 99, dmgMul: 0.1 }).damage >= 1);

// round winner
ok('KO wins the round', roundWinner(40, 0, 30) === 'player' && roundWinner(0, 40, 30) === 'cpu');
ok('double KO is a draw', roundWinner(0, 0, 30) === 'draw');
ok('time over: healthier fighter wins', roundWinner(70, 30, 0) === 'player');
ok('time over tied is a draw', roundWinner(50, 50, 0) === 'draw');
ok('mid-round has no winner', roundWinner(80, 80, 30) === null);

// AI decisions
ok('AI approaches from far', aiChoose(500, 'normal', seq([0.5]), {}) === 'approach');
ok('AI sometimes jump-ins from far', aiChoose(500, 'normal', seq([0.05]), {}) === 'jump-in');
ok('AI blocks incoming on hard (high roll-under)',
  aiChoose(120, 'hard', seq([0.3]), { incoming: true }) === 'block');
ok('AI on easy rarely blocks (same roll passes through)',
  aiChoose(120, 'easy', seq([0.3, 0.3]), { incoming: true }) !== 'block');
ok('AI uses tray at range with meter',
  aiChoose(400, 'normal', seq([0.1]), { meter: 60 }) === 'special');
ok('AI never trays without meter',
  aiChoose(400, 'normal', seq([0.1]), { meter: 10 }) !== 'special');
ok('AI attacks in range on hard', ['punch', 'kick'].includes(aiChoose(100, 'hard', seq([0.2]), {})));
ok('AI retreats when crowded sometimes', aiChoose(50, 'normal', seq([0.1]), {}) === 'retreat');
ok('hard reacts faster than easy', CFG.DIFF.hard.react < CFG.DIFF.normal.react && CFG.DIFF.normal.react < CFG.DIFF.easy.react);
ok('clamp works', clamp(5, 0, 3) === 3 && clamp(-1, 0, 3) === 0 && clamp(2, 0, 3) === 2);

// hit places: punch/kick connect at honest fighting distances, whiff far
for (const d of [78, 90, 120, 150, 178])
  ok('punch connects at ' + d + 'px', hitConnects('punch', d, 0));
ok('punch whiffs at 220px', !hitConnects('punch', 220, 0));
ok('punch connects point-blank/cross-up', hitConnects('punch', -10, 0) && hitConnects('punch', 40, 0));
ok('punch misses rival far behind', !hitConnects('punch', -80, 0));
ok('punch misses rival high above', !hitConnects('punch', 120, 220));
for (const d of [100, 160, 198]) ok('kick connects at ' + d + 'px', hitConnects('kick', d, 0));
ok('kick whiffs at 240px', !hitConnects('kick', 240, 0));
ok('kick outranges punch', CFG.MOVES.kick.range > CFG.MOVES.punch.range);
ok('step-in assist covers beyond range', CFG.MOVES.punch.assist > CFG.MOVES.punch.range);

// strike curve: anticipation, explosive extension, hold, retract
const pm = CFG.MOVES.punch;
ok('strike pulls back in anticipation', strikeCurve(pm.startup * .8, pm.startup, pm.active, pm.recover) < 0);
ok('strike reaches full extension in active', strikeCurve(pm.startup + pm.active * .6, pm.startup, pm.active, pm.recover) === 1);
ok('strike holds extension to end of active', strikeCurve(pm.startup + pm.active * .99, pm.startup, pm.active, pm.recover) === 1);
ok('strike retracts in recovery', strikeCurve(pm.startup + pm.active + pm.recover * .9, pm.startup, pm.active, pm.recover) < .2);

// file hygiene: offline, no secrets, no external requests
ok('no external URLs in game file', !/https?:\/\//.test(html));
ok('no API key / secret patterns', !/(api[_-]?key|secret|password|token)\s*[:=]/i.test(html));
ok('single file under 2 MB', Buffer.byteLength(html) < 2 * 1024 * 1024);
// embedded channel SFX + voices wiring
ok('six embedded audio samples', (html.match(/data:audio\/mpeg;base64/g) || []).length === 6);
for (const n of ['punch','kick','whoosh','block','bell','cheer'])
  ok('sample wired: ' + n, html.includes("playSample('" + n + "'"));
ok('announcer voice present', html.includes('SpeechSynthesisUtterance'));
ok('fighter grunt voice present', html.includes('function grunt'));
ok('3-2-1-FIGHT countdown present', html.includes("G.phaseT>2.0?'3'") && html.includes("speak('Fight!')"));
ok('background music loop present', html.includes('function startMusic') && html.includes('function stopMusic'));
ok('music respects mute', html.includes('musicMuted()'));

// declutter pass (Abyaan 2026-12-30: game felt big/crowded)
ok('fighters drawn smaller (scale < 1)', CFG.FIGHTER_SCALE > 0.7 && CFG.FIGHTER_SCALE < 1);
ok('arena bounds widened for open space', CFG.MIN_X <= 72 && CFG.MAX_X >= 1208);
ok('splatter pushed to edges, calm centre', html.includes('function edgeX'));
ok('soft halo shadow behind fighters', html.includes('halo behind the fighter'));
ok('touch buttons clean (no splatter bg)', !/#stick\{background-image/.test(html) && !/\.abtn\{background-image/.test(html));

console.log('\n' + pass + '/' + (pass + fail) + ' tests passed');
process.exit(fail ? 1 : 0);
