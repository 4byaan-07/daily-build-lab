'use strict';
/* Node tests: extract the pure CORE block from index.html and assert quiz logic. */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const { DECKS, MODES, clamp, makeRng, shuffled, deckById, createRun, currentItem,
        answer, runSummary, masteryAfter } =
  new Function(core + ';return {DECKS,MODES,clamp,makeRng,shuffled,deckById,createRun,currentItem,answer,runSummary,masteryAfter};')();

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name); }
}
const right = (run) => deckById(run.deckId).questions[currentItem(run).qi].a;
const wrong = (run) => (right(run) + 1) % 4;

/* catalogue */
ok('5 decks', DECKS.length === 5);
ok('deck ids unique', new Set(DECKS.map(d => d.id)).size === 5);
ok('60 questions total', DECKS.reduce((n, d) => n + d.questions.length, 0) === 60);
ok('every deck has 12 questions', DECKS.every(d => d.questions.length === 12));
ok('every question has 4 options', DECKS.every(d => d.questions.every(q => q.o.length === 4)));
ok('every answer index in range', DECKS.every(d => d.questions.every(q => q.a >= 0 && q.a < 4)));
ok('options unique within a question', DECKS.every(d => d.questions.every(q => new Set(q.o).size === 4)));
ok('every question has an explanation', DECKS.every(d => d.questions.every(q => q.e.length > 15)));
ok('every question has a difficulty', DECKS.every(d => d.questions.every(q => ['Easy','Medium','Hard'].includes(q.d))));
ok('answer positions are spread (no deck all-A)', DECKS.every(d => new Set(d.questions.map(q => q.a)).size >= 3));
ok('no duplicate questions anywhere', (() => {
  const all = DECKS.flatMap(d => d.questions.map(q => q.q));
  return new Set(all).size === all.length;
})());
ok('unknown deck falls back to first', deckById('nope').id === DECKS[0].id);

/* rng + shuffle */
const r1 = makeRng(42), r2 = makeRng(42);
ok('seeded rng deterministic', r1() === r2() && r1() === r2());
ok('shuffle keeps all elements', shuffled([1,2,3,4,5], makeRng(7)).sort().join() === '1,2,3,4,5');
ok('shuffle does not mutate input', (() => { const a=[1,2,3]; shuffled(a, makeRng(1)); return a.join()==='1,2,3'; })());

/* modes */
ok('run mode: 10 questions, 20s, requeue', MODES.run.count === 10 && MODES.run.seconds === 20 && MODES.run.requeue);
ok('survival: 3 hearts, no requeue', MODES.survival.hearts === 3 && !MODES.survival.requeue);
ok('calm: no timer', MODES.calm.seconds === 0);

/* a clean Garden Run */
let run = createRun('logic', 'run', 1234);
ok('run queue has 10 unique questions', run.queue.length === 10 && new Set(run.queue.map(i => i.qi)).size === 10);
while (!run.finished) answer(run, right(run), 20);
let sum = runSummary(run);
ok('perfect run: 10/10, 100%', sum.correct === 10 && sum.accuracy === 100);
ok('perfect run: best streak 10', sum.bestStreak === 10);
ok('perfect run: grade Full bloom', sum.grade === 'Full bloom');
ok('perfect run xp = 10*(10+5 speed) + streak bonuses 0+1+2+3+4*6 = 180', sum.xp === 180);
ok('answering a finished run returns null', answer(run, 0, 0) === null);

/* missed question returns after exactly 3 others, once, at half base XP */
run = createRun('calculus', 'run', 99);
const firstQi = currentItem(run).qi;
let res = answer(run, wrong(run), 10);
ok('wrong answer reported', res.right === false && res.gained === 0);
ok('queue grew by one (requeue)', run.queue.length === 11 && run.requeued === 1);
ok('missed question sits 3 places later', run.queue[4].qi === firstQi && run.queue[4].again === true);
ok('missed list holds it', run.missed.includes(firstQi));
/* answer the next three correctly, then the returned one correctly */
answer(run, right(run), 10); answer(run, right(run), 10); answer(run, right(run), 10);
ok('returned question is now current', currentItem(run).qi === firstQi && currentItem(run).again === true);
res = answer(run, right(run), 0);
ok('second-chance correct = 5 base + streak bonus 3 = 8 xp', res.gained === 8);
ok('missed list cleared after second chance', !run.missed.includes(firstQi));
while (!run.finished) answer(run, right(run), 10);
sum = runSummary(run);
ok('one-miss run accuracy 10/11 = 91%', sum.accuracy === 91);

/* missing the returned question does not requeue again */
run = createRun('english', 'calm', 5);
answer(run, wrong(run), 0);
ok('calm requeues too', run.queue.length === 11);
while (!run.finished) answer(run, wrong(run), 0);
ok('each question requeued at most once (queue capped at 20)', run.queue.length === 20);
sum = runSummary(run);
ok('all-wrong run: 0% accuracy, grade Fresh seeds', sum.accuracy === 0 && sum.grade === 'Fresh seeds');
ok('all-wrong run keeps 10 missed for review', sum.missed.length === 10);

/* survival hearts */
run = createRun('earth', 'survival', 3);
ok('survival queue is the whole deck (12)', run.queue.length === 12);
answer(run, wrong(run), 10);
ok('heart lost, still playing', run.hearts === 2 && !run.finished);
answer(run, right(run), 10);
ok('correct answer keeps hearts', run.hearts === 2);
answer(run, wrong(run), 10); answer(run, wrong(run), 10);
ok('third miss ends survival early', run.finished && run.hearts === 0);
ok('survival never requeues', run.queue.length === 12);

/* timeout counts as a miss (choice -1) */
run = createRun('computers', 'run', 8);
res = answer(run, -1, 0);
ok('timeout (-1) is a miss and requeues', res.right === false && run.queue.length === 11);

/* speed bonus bounds */
run = createRun('logic', 'run', 1);
res = answer(run, right(run), 999);
ok('speed bonus clamped at +5 (first correct = 15 xp)', res.gained === 15);
run = createRun('logic', 'run', 1);
res = answer(run, right(run), 0);
ok('no time left = base 10 xp', res.gained === 10);

/* retry-missed run uses only the given indices */
run = createRun('logic', 'calm', 1, [2, 5, 9]);
ok('retry run queue = missed only', run.queue.map(i => i.qi).join() === '2,5,9' && run.total === 3);

/* mastery never goes backwards */
ok('mastery keeps the best', masteryAfter(80, 60) === 80 && masteryAfter(80, 95) === 95 && masteryAfter(undefined, 40) === 40);
ok('clamp works', clamp(5, 0, 3) === 3 && clamp(-1, 0, 3) === 0);

/* offline / safety surface */
ok('no external http(s) resources', !/(src|href)\s*=\s*"https?:/i.test(html));
ok('fetch only BYO AI + keyless lookup endpoints', (html.match(/await fetch\(/g)||[]).length===4 && !/XMLHttpRequest/.test(html));
ok('honest credit present', html.includes('Built by Abyaan Basit with AI assistance while learning'));
ok('no API key shaped strings', !/sk-[A-Za-z0-9]{16,}|api[_-]?key\s*[:=]/i.test(html));

/* 3D garden surface (Abyaan feedback pass) */
const gardenSrc = fs.readFileSync(path.join(__dirname, '..', 'garden3d.src.js'), 'utf8');
ok('3D canvas present with SVG fallback', html.includes('id="garden3d"') && html.includes('id="garden"'));
const species = ['sunflower','tulip','daisy','rose','lavender','hibiscus','marigold','bluebell','poppy','lily'];
ok('10 varied flower species modelled', species.every(s => gardenSrc.includes("'"+s+"'")));
ok('instanced grass + soil/grass/petal textures', /InstancedMesh/.test(gardenSrc) && /soilTex/.test(gardenSrc) && /grassTex/.test(gardenSrc) && /petalTex/.test(gardenSrc));
ok('sun with rays', /rays/.test(gardenSrc) && /sunGroup/.test(gardenSrc));
ok('adaptive resolution + pause when hidden', /pixelRatio/.test(gardenSrc) && /visibilitychange/.test(gardenSrc));
ok('mobile two-row bigger flowers', /two rows/.test(gardenSrc) && /front \? 1\.3/.test(gardenSrc));
ok('3D bundle embedded offline (gzip loader)', html.includes('DecompressionStream'));

/* 60/120fps + sound pass (graphics unchanged) */
ok('uncapped rAF scheduled first in loop', /raf = requestAnimationFrame\(loop\);\s+\/\* schedule first/.test(gardenSrc));
ok('refresh-rate aware budget (60/90/120/144)', /\[30,60,90,120,144,165,240\]/.test(gardenSrc) && /budgetMs/.test(gardenSrc));
ok('delta-time frame-rate independent easing', /1 - Math\.exp\(-dt\*3\.2\)/.test(gardenSrc));
ok('frozen static matrices + cached materials', /freezeStatic/.test(gardenSrc) && /matCache/.test(gardenSrc) && /allPlants/.test(gardenSrc));
ok('shadow refresh deterministic by frame count', /shadowMap\.autoUpdate = false/.test(gardenSrc) && /frameNo % \(refreshHz > 90 \? 3 : refreshHz > 60 \? 2 : 1\)/.test(gardenSrc));
ok('no per-frame concat allocation', !/plants\.concat\(bgFlowers\)\.forEach/.test(gardenSrc));
['sndClick','sndSelect','sndNext','sndStart','sndRight','sndWrong','sndTimeout','sndTick','sndBloom','startAmbient','sndBird']
  .forEach(n=>ok('sound present: '+n, html.includes('function '+n)));
ok('ambient stops when sound off / tab hidden', /stopAmbient/.test(html) && /visibilitychange/.test(html));
ok('no channel audio files embedded (procedural only)', !/\.mp3|\.wav|\.ogg/i.test(html));

/* premium mobile UI pass (original CSS/JS, no libs) */
ok('premium glass topbar + hero panel', /premium mobile UI/.test(html) && /backdrop-filter:blur\(8px\) saturate/.test(html));
ok('thumb-zone bottom dock', /\.dock\{left:12px;right:12px/.test(html) && /min-height:56px/.test(html));
ok('snap-scroll mode carousel', /scroll-snap-type:x mandatory/.test(html));
ok('selected check badge + spring micro-interactions', /checkpop/.test(html) && /--spring:cubic-bezier/.test(html));
ok('haptic tap feedback guarded', /navigator\.vibrate\(8\)/.test(html));
ok('no external UI library added', !/<link[^>]+href=|src="https?:/i.test(html));

/* flicker fix (2027-01-01 mobile) */
ok('no desynchronized canvas (Android flicker)', !/desynchronized:true/.test(gardenSrc));
ok('pixel ratio monotonic step-down with hysteresis', /slowScore >= 40/.test(gardenSrc) && /ratioChanges < 4/.test(gardenSrc) && !/pixelRatio \+/.test(gardenSrc));
ok('URL-bar height-only resize ignored + debounced', /Math\.abs\(h-cssH\) <= 140/.test(gardenSrc) && /setTimeout\(\(\)=>resize\(false\), 180\)/.test(gardenSrc));
ok('refresh rate locks after sampling', /refreshLocked = true/.test(gardenSrc));
ok('scene height stable 100svh', /\.scene\{[^}]*height:100svh/.test(html));
ok('mobile backdrop blur lightened', !/blur\((1[246]|20)px\)/.test(html));

ok('scroll pauses 3D render, resumes after idle', /scrollPaused/.test(gardenSrc) && /140/.test(gardenSrc));
ok('modest hardware starts at lower pixel ratio', /modestHW/.test(gardenSrc) && /1\.25/.test(gardenSrc));
ok('content-visibility for long lists', /content-visibility:auto/.test(html));
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
