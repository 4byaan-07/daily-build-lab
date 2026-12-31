'use strict';
/* Node tests: extract the pure CORE block from index.html and assert burst geometry + physics. */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const { CFG, clamp, lerp, makeRng, SHELLS, PALETTES, shellById, paletteById,
  heartPoint, makeBurst, stepStar, crossetteChildren, emptyShow, encodeShow,
  showStats, presetShow, msToMidnight, formatCountdown, easeOutCubic, easeInOut } =
  new Function(core + ';return {CFG,clamp,lerp,makeRng,SHELLS,PALETTES,shellById,paletteById,heartPoint,makeBurst,stepStar,crossetteChildren,emptyShow,encodeShow,showStats,presetShow,msToMidnight,formatCountdown,easeOutCubic,easeInOut};')();

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name); }
}

// catalogue sanity
ok('8 shell families', SHELLS.length === 8);
ok('shell ids unique', new Set(SHELLS.map(s => s.id)).size === 8);
ok('every shell has positive speed/life', SHELLS.every(s => s.speed > 0 && s.life > 0));
ok('6 palettes, each with chemistry label', PALETTES.length === 6 && PALETTES.every(p => /·/.test(p.chem)));
ok('palette colours are hex', PALETTES.every(p => p.colors.every(c => /^#[0-9a-f]{6}$/i.test(c))));
ok('unknown shell falls back to peony', shellById('nope').id === 'peony');
ok('unknown palette falls back', paletteById('nope').id === 'crimson');

// seeded RNG
const r1 = makeRng(42), r2 = makeRng(42);
ok('seeded rng is deterministic', r1() === r2() && r1() === r2());
const r3 = makeRng(7);
ok('rng stays in [0,1)', Array.from({length: 500}, () => r3()).every(v => v >= 0 && v < 1));

// burst geometry per family
ok('peony burst count = stars requested', makeBurst('peony', {seed: 1, stars: 120}).length === 120);
const ring = makeBurst('ring', {seed: 1, stars: 90});
const radii = ring.map(s => Math.hypot(s.vx, s.vy / 0.96));
ok('ring: all stars on one radius', Math.max(...radii) - Math.min(...radii) < 1.5);
ok('ring: stars spread all around', ring.some(s => s.vx > 150) && ring.some(s => s.vx < -150)
  && ring.some(s => s.vy > 150) && ring.some(s => s.vy < -150));
const heart = makeBurst('heart', {seed: 1, stars: 160});
ok('heart: lobes above, point below', heart.some(s => s.vy < -80) && heart.some(s => s.vy > 120));
ok('heartPoint top notch near centre', Math.abs(heartPoint(0).x) < 0.05);
const palm = makeBurst('palm', {seed: 3, stars: 120});
ok('palm: fronds thrown upward', palm.filter(s => s.vy < 0).length > 100);
const willow = makeBurst('willow', {seed: 1, stars: 60});
const peony = makeBurst('peony', {seed: 1, stars: 60});
ok('willow droops harder than peony', willow[0].droop > peony[0].droop);
ok('willow burns longer than peony', Math.min(...willow.map(s => s.life)) > Math.max(...peony.map(s => s.life)) * 0.9);
ok('chrysanthemum trails more than peony',
  makeBurst('chrysanthemum', {seed: 1, stars: 10})[0].trail > peony[0].trail * 5);
const cross = makeBurst('crossette', {seed: 1, stars: 120});
ok('crossette packs fewer, bigger, splitting stars',
  cross.length === 20 && cross.every(s => s.split && s.size > 3));
ok('strobe shell flags strobe stars', makeBurst('strobe', {seed: 1, stars: 20}).every(s => s.strobe));

// size scaling + determinism
const small = makeBurst('peony', {seed: 9, stars: 80, size: 0.6});
const big = makeBurst('peony', {seed: 9, stars: 80, size: 1.6});
const maxSp = a => Math.max(...a.map(s => Math.hypot(s.vx, s.vy)));
ok('burst size scales star speed', maxSp(big) > maxSp(small) * 2.2);
const a = makeBurst('chrysanthemum', {seed: 99, stars: 50});
const b = makeBurst('chrysanthemum', {seed: 99, stars: 50});
ok('same seed = identical burst', a.every((s, i) => s.vx === b[i].vx && s.color === b[i].color));
const c = makeBurst('chrysanthemum', {seed: 100, stars: 50});
ok('different seed = different burst', a.some((s, i) => s.vx !== c[i].vx));
ok('burst colours come from palette',
  makeBurst('peony', {seed: 2, stars: 200, paletteId: 'emerald'})
    .every(s => paletteById('emerald').colors.includes(s.color)));

// physics
const s = {x: 0, y: 0, vx: 0, vy: -200, age: 0, life: 5, droop: 1, drag: 1};
let minY = 0;
for (let i = 0; i < 240; i++) { stepStar(s, 1 / 60, 0); minY = Math.min(minY, s.y); }
ok('gravity: star rises then falls', minY < -80 && s.y > minY + 40);
const d = {x: 0, y: 0, vx: 300, vy: 0, age: 0, life: 5, droop: 0, drag: 1};
for (let i = 0; i < 60; i++) stepStar(d, 1 / 60, 0);
ok('drag bleeds ~14% speed in 1s', d.vx < 300 * 0.92 && d.vx > 300 * 0.78);
const w = {x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 5, droop: 0, drag: 0};
for (let i = 0; i < 60; i++) stepStar(w, 1 / 60, 40);
ok('wind pushes stars sideways', w.x > 10);
const dying = {x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0.5, droop: 1, drag: 1};
let alive = true;
for (let i = 0; i < 60 && alive; i++) alive = stepStar(dying, 1 / 60, 0);
ok('star dies when its burn ends', !alive && dying.age >= 0.5);
const heavy = {x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 9, droop: 1.35, drag: 0};
const light = {x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 9, droop: 0.5, drag: 0};
for (let i = 0; i < 120; i++) { stepStar(heavy, 1 / 60, 0); stepStar(light, 1 / 60, 0); }
ok('willow droop falls faster than peony droop', heavy.y > light.y * 2);

// crossette split
const kids = crossetteChildren({x: 10, y: 20, vx: 100, vy: 0, color: '#fff'});
ok('crossette splits into exactly 4', kids.length === 4);
ok('children fly at right angles', Math.abs(kids[0].vy) < 1 && Math.abs(kids[1].vx) < 1
  && kids[0].vx > 0 && kids[2].vx < 0);
ok('children inherit colour + position', kids.every(k => k.color === '#fff' && k.x === 10 && k.y === 20));
ok('children do not split again', kids.every(k => !k.split));

// show composer
ok('empty show has 12 beats', emptyShow().length === CFG.BEATS);
const cd = presetShow('countdown');
ok('countdown preset fills 10 beats', showStats(cd).filled === 10);
ok('countdown uses several shell kinds', showStats(cd).shells >= 5);
ok('full-ish show is finale-ready', showStats(cd).finaleReady);
ok('empty show is not finale-ready', !showStats(emptyShow()).finaleReady);
ok('encodeShow gives 12 tokens', encodeShow(cd).split('-').length === 12);
ok('encodeShow marks empty beats', encodeShow(emptyShow()).split('-').every(t => t === '..'));
ok('all presets valid shell/palette ids', ['countdown', 'harbour', 'rainbow'].every(name =>
  presetShow(name).filter(Boolean).every(b =>
    SHELLS.some(s => s.id === b.shell) && PALETTES.some(p => p.id === b.palette))));

// helpers + budget
ok('clamp bounds', clamp(5, 0, 3) === 3 && clamp(-1, 0, 3) === 0);
ok('lerp midpoint', lerp(0, 10, 0.5) === 5);
ok('particle budget is phone-safe', CFG.MAX_PARTICLES <= 3000);
ok('slow-mo factor is 0.35', CFG.SLOWMO === 0.35);

// midnight countdown + easing (APK midnight show)
ok('msToMidnight: 23:59 -> 60s', msToMidnight(new Date(2026,11,31,23,59,0)) === 60000);
ok('msToMidnight: exactly midnight -> full day', msToMidnight(new Date(2027,0,1,0,0,0)) === 86400000);
ok('msToMidnight: noon -> 12h', msToMidnight(new Date(2026,11,31,12,0,0)) === 43200000);
ok('formatCountdown hh:mm:ss', formatCountdown(3661000) === '01:01:01' && formatCountdown(0) === '00:00:00');
ok('easeOutCubic endpoints + fast start', easeOutCubic(0)===0 && easeOutCubic(1)===1 && easeOutCubic(0.5)>0.8);
ok('easeInOut symmetric midpoint', Math.abs(easeInOut(0.5)-0.5)<1e-9 && easeInOut(2)===1);

console.log('\n' + pass + '/' + (pass + fail) + ' tests passed');
process.exit(fail ? 1 : 0);
