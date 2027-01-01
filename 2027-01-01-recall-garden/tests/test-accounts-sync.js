'use strict';
/* Accounts / duplicate-notes / long-press / Supabase merge tests.
   Pure CORE functions only — fake storage + fake Supabase rows, no network. */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const gardenSrc = fs.readFileSync(path.join(__dirname, '..', 'garden3d.src.js'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const api = new Function(core + `;return {USER_DATA_KEYS,userStorageKey,migrateLegacyToGuest,
  normalizeForHash,contentHash,questionIdentity,dedupeQuestions,deckQuestionHash,deckContentHash,
  withDeckHashes,findDuplicateDeck,createLongPressTracker,deckToRow,rowToDeck,
  progressToRow,rowToProgress,mergeDecks,mergeProgress,safeColour,safeHttpsUrl,
  sanitizeQuestion,sanitizeDeck,sanitizeDecks,sanitizeMastery,sanitizeProgress,escapeHtml};`)();

let pass = 0, fail = 0;
const ok = (name, cond) => { console.log((cond ? '  ok  ' : 'FAIL  ') + name); cond ? pass++ : fail++; };

function fakeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
    _map: map
  };
}
const q = (text, ans) => ({ q: text, o: [ans, 'wrong one', 'wrong two', 'wrong three'], a: 0, d: 'Easy', e: 'Because ' + ans });
const deckA = { id: 'custom-1', name: 'Biology — My Notes', icon: '🧬', colour: '#2e8b57', soft: '#e7f6ec',
  blurb: 'notes', questions: [q('What is DNA?', 'Genetic molecule'), q('What is a cell?', 'Smallest unit')],
  createdAt: '2027-01-01T10:00:00.000Z', updatedAt: '2027-01-01T10:00:00.000Z' };

/* ---- guest migration: no data loss ---- */
{
  const legacyDecks = JSON.stringify([deckA]);
  const st = fakeStorage({
    'recall-garden:customDecks': legacyDecks,
    'recall-garden:xp': '420',
    'recall-garden:mastery': '{"logic":90}',
    'recall-garden:deck': '"custom-1"'
  });
  const migrated = api.migrateLegacyToGuest(st);
  ok('migration copies legacy decks to guest namespace',
    st.getItem(api.userStorageKey('guest', 'customDecks')) === legacyDecks);
  ok('migration copies xp/mastery/deck', st.getItem(api.userStorageKey('guest', 'xp')) === '420'
    && st.getItem(api.userStorageKey('guest', 'mastery')) === '{"logic":90}');
  ok('migration removes legacy only after safe copy',
    st.getItem('recall-garden:customDecks') === null && migrated.includes('customDecks'));
  ok('migration is idempotent', api.migrateLegacyToGuest(st).length === 0
    && st.getItem(api.userStorageKey('guest', 'customDecks')) === legacyDecks);
}
{
  /* existing guest data is never overwritten by an older legacy copy */
  const st = fakeStorage({
    'recall-garden:xp': '10',
    [api.userStorageKey('guest', 'xp')]: '999'
  });
  api.migrateLegacyToGuest(st);
  ok('migration never overwrites existing guest data',
    st.getItem(api.userStorageKey('guest', 'xp')) === '999');
}
{
  /* storage failure leaves the legacy copy untouched */
  const st = fakeStorage({ 'recall-garden:customDecks': '[]' });
  st.setItem = () => { throw new Error('quota'); };
  api.migrateLegacyToGuest(st);
  ok('migration failure keeps legacy data (no loss)', st.getItem('recall-garden:customDecks') === '[]');
}

/* ---- per-user namespace isolation ---- */
{
  const st = fakeStorage();
  st.setItem(api.userStorageKey('guest', 'customDecks'), JSON.stringify([deckA]));
  st.setItem(api.userStorageKey('google:user-123', 'customDecks'), JSON.stringify([]));
  st.setItem(api.userStorageKey('google:user-123', 'xp'), '77');
  ok('guest decks do not leak into google namespace',
    JSON.parse(st.getItem(api.userStorageKey('google:user-123', 'customDecks'))).length === 0);
  ok('google xp does not leak into guest namespace',
    st.getItem(api.userStorageKey('guest', 'xp')) === null);
  ok('namespace keys are distinct per user',
    api.userStorageKey('guest', 'xp') !== api.userStorageKey('google:user-123', 'xp'));
  /* sign-out returns to guest: guest data still exactly there */
  ok('sign-out (back to guest) restores guest data',
    JSON.parse(st.getItem(api.userStorageKey('guest', 'customDecks')))[0].id === 'custom-1');
}

/* ---- duplicate detection ---- */
{
  const saved = api.withDeckHashes(deckA, 'DNA is the genetic molecule. A cell is the smallest unit.');
  const sameNotes = { name: 'Biology — My Notes', questions: deckA.questions,
    sourceHash: api.contentHash(api.normalizeForHash('DNA is the genetic molecule. A cell is the smallest unit.')) };
  ok('duplicate: same source notes detected', api.findDuplicateDeck([saved], sameNotes) === saved);
  const sameQuestionsDiffName = { name: 'Renamed deck', questions: deckA.questions.slice().reverse() };
  ok('duplicate: same question set (any order/name) detected',
    api.findDuplicateDeck([saved], sameQuestionsDiffName) === saved);
  const sameNameDiffQuestions = { name: 'Biology — My Notes',
    questions: [q('What is osmosis?', 'Water movement'), q('What is an enzyme?', 'Protein catalyst')] };
  ok('same name + different questions is NOT a duplicate',
    api.findDuplicateDeck([saved], sameNameDiffQuestions) === null);
  ok('no decks -> no duplicate', api.findDuplicateDeck([], sameNotes) === null);
  const dd = api.dedupeQuestions([deckA.questions[0], deckA.questions[0],
    Object.assign({}, deckA.questions[0], { q: '  WHAT IS DNA? ' }), deckA.questions[1]]);
  ok('dedupe within one import removes identical MCQs + counts skipped',
    dd.questions.length === 2 && dd.skipped === 2);
  ok('hash is stable + content-sensitive',
    api.contentHash('abc') === api.contentHash('abc') && api.contentHash('abc') !== api.contentHash('abd'));
}

/* ---- long-press logic ---- */
{
  const t = api.createLongPressTracker(550, 12);
  t.down(100, 100, 1000);
  ok('long-press does not fire early', t.poll(1400) === false);
  ok('long-press fires at 550ms', t.poll(1550) === true);
  ok('long-press fires only once', t.poll(2000) === false);
  ok('long-press up reports it fired (click suppressed)', t.up() === true);

  const t2 = api.createLongPressTracker(550, 12);
  t2.down(0, 0, 0); t2.move(30, 0); /* scroll/move cancels */
  ok('long-press cancelled by movement', t2.poll(1000) === false && t2.up() === false);

  const t3 = api.createLongPressTracker(550, 12);
  t3.down(0, 0, 0); t3.move(5, 5);
  ok('small jitter does not cancel long-press', t3.poll(600) === true);

  const t4 = api.createLongPressTracker(550, 12);
  t4.down(0, 0, 0); t4.cancel();
  ok('long-press cancel (pointercancel/leave)', t4.poll(1000) === false);
}

/* ---- Supabase row mapping with fake responses ---- */
{
  const row = api.deckToRow('user-uuid-1', api.withDeckHashes(deckA, 'notes text'));
  ok('deck row carries user_id + hashes for RLS/merge',
    row.user_id === 'user-uuid-1' && !!row.content_hash && !!row.question_hash && !!row.source_hash);
  const back = api.rowToDeck(row);
  ok('deck row round-trips', back.id === deckA.id && back.questions.length === 2 && back.name === deckA.name);
  const prow = api.progressToRow('user-uuid-1',
    { xp: 120, bestStreak: 9, mastery: { logic: 80 }, deck: 'logic', mode: 'calm', sound: false, motion: true });
  const pback = api.rowToProgress(prow);
  ok('progress row round-trips', pback.xp === 120 && pback.bestStreak === 9 && pback.mode === 'calm' && pback.sound === false);
  ok('null cloud progress -> null (first sign-in)', api.rowToProgress(null) === null);
}

/* ---- merge: no data loss on sign-in ---- */
{
  const localOnly = Object.assign({}, deckA, { id: 'custom-local', name: 'Local only',
    questions: [q('Local question one?', 'Local answer')] });
  const cloudOnly = Object.assign({}, deckA, { id: 'custom-cloud', name: 'Cloud only',
    questions: [q('Cloud question one?', 'Cloud answer')] });
  const merged = api.mergeDecks([localOnly], [cloudOnly], []);
  ok('merge unions local + cloud decks (nothing lost)', merged.length === 2);

  const older = Object.assign({}, deckA, { name: 'Old name', updatedAt: '2027-01-01T09:00:00.000Z' });
  const newer = Object.assign({}, deckA, { name: 'New name', updatedAt: '2027-01-01T12:00:00.000Z' });
  ok('merge conflict: newer updatedAt wins',
    api.mergeDecks([older], [newer], [])[0].name === 'New name'
    && api.mergeDecks([newer], [older], [])[0].name === 'New name');

  const dupCloud = api.withDeckHashes(Object.assign({}, deckA, { id: 'custom-other-device' }));
  ok('merge dedupes same content from another device',
    api.mergeDecks([api.withDeckHashes(deckA)], [dupCloud], []).length === 1);

  const tomb = [{ id: deckA.id, contentHash: api.deckContentHash(deckA), sourceHash: '',
    deletedAt: '2027-01-02T00:00:00.000Z' }];
  ok('offline delete tombstone beats older cloud copy (no resurrection)',
    api.mergeDecks([], [deckA], tomb).length === 0);
  const recreated = Object.assign({}, deckA, { updatedAt: '2027-01-03T00:00:00.000Z' });
  ok('deck recreated after delete survives tombstone',
    api.mergeDecks([recreated], [], tomb).length === 1);

  const prog = api.mergeProgress(
    { xp: 500, bestStreak: 4, mastery: { logic: 90 }, deck: 'logic', mode: 'run', sound: true, motion: true, updatedAt: '2027-01-01T10:00:00.000Z' },
    { xp: 200, bestStreak: 12, mastery: { logic: 60, calculus: 70 }, deck: 'calculus', mode: 'calm', sound: false, motion: true, updatedAt: '2027-01-01T12:00:00.000Z' });
  ok('progress merge: xp/streak/mastery take max (never backwards)',
    prog.xp === 500 && prog.bestStreak === 12 && prog.mastery.logic === 90 && prog.mastery.calculus === 70);
  ok('progress merge: settings from most recent side',
    prog.deck === 'calculus' && prog.mode === 'calm' && prog.sound === false);
}

/* ---- config / security surface ---- */
ok('Supabase config empty placeholders (guest mode only, Abyaan 2027-01-02: Google login only for Hackers Drawer)',
  html.includes("var SUPABASE_URL = '';") && html.includes("var SUPABASE_ANON_KEY = '';")
  && !/sb_publishable_[A-Za-z0-9_-]+/.test(html));
ok('no service_role key anywhere', !/service_role\s*[:=]\s*['"][^'"]+/.test(html));
ok('no Google client id / secret invented', !/apps\.googleusercontent\.com/.test(html));
ok('Supabase CDN loads only via dynamic import when configured',
  html.includes("import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm')")
  && !/<script[^>]+src="https?:/i.test(html));
ok('google sign-in uses Supabase OAuth provider',
  html.includes("signInWithOAuth({provider:'google'"));
ok('sync queue + offline retry wired',
  html.includes('syncQueue') && html.includes("window.addEventListener('online'"));
ok('account chip + sheets present',
  ['account-chip', 'account-sheet', 'delete-sheet', 'duplicate-sheet', 'btn-google', 'btn-signout']
    .every(id => html.includes('id="' + id + '"')));
ok('long-press wired on custom decks + haptic',
  html.includes('attachLongPress(el') && html.includes('navigator.vibrate(25)'));
ok('duplicate message text present', html.includes('These notes are already added'));
ok('modal pause pauses 3D (graphics unchanged)',
  /setPaused/.test(gardenSrc) && /modalPaused/.test(gardenSrc) && html.includes('setGardenPaused'));
ok('schema + setup docs exist', (() => {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
  const setup = fs.readFileSync(path.join(__dirname, '..', 'SUPABASE-SETUP.md'), 'utf8');
  return /enable row level security/i.test(schema)
    && /auth\.uid\(\) = user_id/.test(schema)
    && /service_role/.test(setup);
})());

/* ---- security audit: untrusted storage / cloud / import data ---- */
{
  const evil = { id: '__proto__', name: '<img src=x onerror=alert(1)>',
    icon: 'x'.repeat(50), colour: 'red;position:fixed;inset:0', soft: 'url(javascript:alert(1))',
    blurb: 'b'.repeat(500),
    questions: [q('What is DNA?', 'Genetic molecule'),
      { q: 'Bad options type here?', o: 'not-an-array', a: 0, d: 'Easy', e: 'x' },
      { q: 'String answer index here?', o: ['one','two','three','four'], a: '1', d: 'Easy', e: 'x' }] };
  const clean = api.sanitizeDeck(evil);
  ok('sanitize: proto id replaced with safe custom id', !!clean && /^custom-/.test(clean.id));
  ok('sanitize: CSS injection colours fall back to hex', clean.colour === '#1d5fa8' && clean.soft === '#eaf4ff');
  ok('sanitize: icon/blurb capped', clean.icon.length <= 8 && clean.blurb.length <= 160);
  ok('sanitize: malformed questions dropped, valid kept', clean.questions.length === 1);
  ok('escapeHtml neutralises markup in deck names',
    !api.escapeHtml(clean.name).includes('<img'));
  ok('avatar URL scheme checked (https only)',
    api.safeHttpsUrl('javascript:alert(1)') === ''
    && api.safeHttpsUrl('data:image/svg+xml,<svg onload=alert(1)>') === ''
    && api.safeHttpsUrl('https://lh3.googleusercontent.com/a/x') !== '');
  const many = api.sanitizeDecks(Array.from({length: 40}, (_, i) =>
    ({...deckA, id: 'custom-' + i, name: 'Deck ' + i})));
  ok('sanitize: deck list capped at 10', many.length === 10);
  const bigQ = api.sanitizeDeck({...deckA,
    questions: Array.from({length: 500}, (_, i) => q('Question number ' + i + '?', 'Answer ' + i))});
  ok('sanitize: questions capped at 60', bigQ.questions.length === 60);
  const mastery = api.sanitizeMastery(JSON.parse('{"__proto__":{"polluted":1},"logic":"90%;}x","evil":"NaN","ok":150}'));
  ok('sanitize: mastery numeric-clamped, proto key dropped',
    mastery.logic === 90 && mastery.ok === 100 && !('evil' in mastery) && !({}).polluted);
  const prog = api.sanitizeProgress({xp: '99999999999', bestStreak: -5, deck: 'x";drop', mode: 'hack'});
  ok('sanitize: progress clamped + enums enforced',
    prog.xp === 10000000 && prog.bestStreak === 0 && prog.deck === 'logic' && prog.mode === 'run');
  const merged = api.mergeDecks([evil], [], []);
  ok('merge: evil local deck sanitized, no proto pollution',
    merged.length === 1 && merged[0].colour === '#1d5fa8' && !({}).polluted);
  ok('autotest/shot tools are local-only (live data cannot be mutated by link)',
    html.includes('localOnlyTools') && /autotest.*localOnlyTools/.test(html));
  ok('no eval anywhere (3D bundle via blob script)', !/[^a-zA-Z]eval\(/.test(html));
  ok('CSP + referrer meta present',
    html.includes('Content-Security-Policy') && html.includes('strict-origin-when-cross-origin'));
  ok('supabase CDN pinned to exact version', /supabase-js@2\.45\.4/.test(html));
  ok('file upload size + type limits present',
    html.includes('MAX_FILE') && html.includes('max 15 MB'));
  const schema = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
  ok('schema: RLS forced + authenticated-only policies + size checks',
    /force row level security/i.test(schema) && /to authenticated/.test(schema)
    && /jsonb_array_length\(questions\) between 1 and 60/.test(schema)
    && !/using \(true\)/i.test(schema));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
