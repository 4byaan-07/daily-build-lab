/* Notes-import tests: extract CORE from index.html and exercise pure functions. */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const api = new Function(core + ';return {classifyNotes,extractFacts,makeMcqs,validateMcq,parseExistingMcqs,parseMcqBlocks,pdfTextFromRaw,pdfExtractText,notesReadability,escapeHtml,DECKS,pickAnswerByEvidence,extractPending,knowledgeFor};')();
let pass = 0, fail = 0;
const ok = (name, cond) => { console.log((cond ? 'ok  ' : 'FAIL') + ' ' + name); cond ? pass++ : fail++; };

const sample = fs.readFileSync(path.join(__dirname, '..', 'sample-notes.txt'), 'utf8');
const res = api.makeMcqs(sample, 20);
ok('classifies sample as Biology', res.category.name === 'Biology');
ok('confidence > 0', res.category.confidence > 0);
ok('extracts >=10 facts', res.facts >= 10);
ok('generates >=10 MCQs', res.questions.length >= 10);
ok('all MCQs pass quality checks', res.questions.every(q => !api.validateMcq(q)));
ok('options unique + answer present', res.questions.every(q => new Set(q.o.map(x=>x.toLowerCase())).size===4 && q.o[q.a]));
ok('explanations cite notes', res.questions.every(q => q.e.startsWith('From your notes:')));
ok('deterministic for same notes', JSON.stringify(api.makeMcqs(sample,20).questions) === JSON.stringify(res.questions));

const cyber = 'Malware is malicious software designed to harm a computer system.\n' +
 'Phishing: a fraudulent attempt to steal passwords by pretending to be a trusted sender.\n' +
 'Encryption is the process of converting readable data into coded form.\n' +
 'A firewall is a security system that monitors and controls network traffic.';
ok('classifies cyber notes', api.classifyNotes(cyber).name === 'Cyber Security');
ok('cyber MCQs generated', api.makeMcqs(cyber, 20).questions.length >= 3);
ok('unknown notes -> General Studies', api.classifyNotes('hello world this is plain text').name === 'General Studies');
ok('short notes -> no crash, few/no MCQs', api.makeMcqs('hi', 20).questions.length === 0);

const existing = 'Q1: What is 2+2?\nA) 3\nB) 4\nC) 5\nD) 6\nAnswer: B\n';
const parsed = api.parseExistingMcqs(existing);
ok('parses existing MCQ from notes', parsed.length === 1 && parsed[0].a === 1 && parsed[0].o[1] === '4');

ok('validator rejects duplicate options', !!api.validateMcq({q:'A valid question here?',o:['x','x','y','z'],a:0}));
ok('validator rejects answer leak', !!api.validateMcq({q:'Is the answer mitochondria?',o:['mitochondria','a','b','c'],a:0}));
ok('validator rejects bad index', !!api.validateMcq({q:'A valid question here?',o:['a','b','c','d'],a:9}));

const pdfRaw = 'BT (Photosynthesis is the process plants use) Tj [(Chlorophyll) 20 ( is a pigment)] TJ ET';
const pdfText = api.pdfTextFromRaw(pdfRaw);
ok('pdf Tj/TJ text extracted', /Photosynthesis/.test(pdfText) && /Chlorophyll/.test(pdfText));

ok('escapeHtml neutralizes markup', api.escapeHtml('<img onerror="x">') === '&lt;img onerror=&quot;x&quot;&gt;');
ok('no API key persisted to storage', !/store\.set\('[^']*key/i.test(html)
  && !/localStorage\.setItem\([^)]*ai-key/i.test(html)
  && !/setItem\([^)]*\bkey\b\s*\)/.test(html));
ok('fetch only BYO AI + keyless answer lookup endpoints', (html.match(/await fetch\(/g)||[]).length === 4
  && html.includes('generativelanguage.googleapis.com') && html.includes('api.openai.com')
  && html.includes('en.wikipedia.org/api/rest_v1/page/summary/')
  && html.includes('en.wikipedia.org/w/api.php'));
ok('online lookup is user-triggered only', html.includes('btn-find-answers')
  && /Find answers \+ make MCQs/.test(html));
const missing = api.makeMcqs('What is ransomware?\nQ1: Which planet is closest to the Sun?\nA) Venus\nB) Mercury\nC) Mars\nD) Earth', 20);
ok('answer missing from notes resolved from built-in knowledge',
  missing.questions.some(q => /ransomware/i.test(q.q) && q.src && !api.validateMcq(q)));
ok('unanswered existing MCQ queued for online lookup',
  missing.pending.some(x => x.kind === 'mcq' && x.o.length === 4));
ok('evidence picker chooses supported option, refuses weak evidence',
  api.pickAnswerByEvidence(['Venus','Mercury','Mars','Earth'],
    'Mercury is the smallest planet and the closest planet to the Sun.') === 1
  && api.pickAnswerByEvidence(['Venus','Mercury','Mars','Earth'], 'Some unrelated text.') === -1);
ok('sticky save bar above dock', /#save-row\{position:sticky/.test(html));
ok('save+play has error surface + quota guard',
  html.includes('quiz screen did not open') && html.includes('storage full tha'));
ok('import UI present', html.includes('id="dropzone"') && html.includes('id="btn-save-play"') && html.includes('id="preview-list"'));
ok('custom decks in per-user localStorage namespace', html.includes("store.get('customDecks'")
  && html.includes("userStorageKey(currentUser.id,'customDecks')"));


/* block-aware MCQ parsing: numbered, multi-line options, unlabelled answer */
const stressLike = [
 'Multiple Choice Questions',
 '1. Which function is safe to call in C++?',
 'A) Returning',
 'int& bound to a local variable',
 'B) Returning std::string_view from a temporary',
 'C) Returning std::unique_ptr<int> allocated with new inside the function',
 'D) delete[] on a single-object new pointer',
 'Returning std::unique_ptr<int> allocated with new inside the function',
 '2. Let f(x) = x2/3. Which statement is true at x = 0?',
 'A) f is differentiable',
 'B) f is continuous, and the tangent line is vertical',
 'C) f is discontinuous due to a removable singularity',
 'D) f prime exists and equals infinity',
 'f is continuous, and the tangent line is vertical',
 'Page 1 of 2'].join('\n');
const sb = api.parseMcqBlocks(stressLike);
ok('block parser keeps multi-line options together', sb.blocks.length===2
  && sb.blocks[0].o[0]==='Returning int& bound to a local variable');
ok('unlabelled answer line matched to option (answer_index)',
  sb.blocks[0].a===2 && sb.blocks[0].answer_index===2 && sb.blocks[1].a===1);
ok('no A-D labels leak into options/questions',
  sb.blocks.every(b=>!b.o.some(o=>/^[A-D]\)/.test(o)) && !/\s[A-D]\)\s/.test(b.q)));
ok('MCQ blocks removed from residual (distractors never become facts)',
  !/removable singularity/.test(sb.residual) && api.makeMcqs(stressLike,20).facts===0);
ok('existing MCQs not forced into reverse-flashcard templates',
  api.makeMcqs(stressLike,20).questions.length===2
  && api.makeMcqs(stressLike,20).questions.every(q=>!/Which term means|What is [A-D]\)/.test(q.q)));
ok('validator rejects leaked label + truncated fragment options',
  !!api.validateMcq({q:'Which term means: :unique_ptr<int> allocated?',o:['B) f','x y','z w','v u'],a:0})
  && !!api.validateMcq({q:'What is B) On?',o:['aa bb','cc dd','ee ff','gg hh'],a:0}));
ok('validator verifies source_span + answer_index',
  (()=>{const q=api.parseExistingMcqs(stressLike)[0];
    return !api.validateMcq(q) && !!api.validateMcq({...q,a:(q.a+1)%4});})());

(async () => {
  /* synthetic Chrome/Skia-style CID PDF: hex Tj + ToUnicode CMap + Flate */
  const zlib = require('zlib');
  const cmap = '/CIDInit begin begincmap 1 begincodespacerange <0000> <FFFF> endcodespacerange ' +
    '2 beginbfchar <0003> <0020> <002E> <002E> endbfchar ' +
    '2 beginbfrange <0024> <003C> <0041> <0044> <005C> <0061> endbfrange endcmap end';
  const enc = t => [...t].map(c => c===' ' ? '0003' : c==='.' ? '002E' :
    (c>='A'&&c<='Z' ? (0x24 + c.charCodeAt(0)-65) : 0x44 + c.charCodeAt(0)-97).toString(16).padStart(4,'0').toUpperCase())
    .map(h => '<'+h+'> Tj').join('\n');
  const content = 'BT /F5 14 Tf 1 0 0 -1 60 100 Tm\n' +
    enc('Malware is malicious software designed to harm a computer system.') + '\nET\n' +
    'BT /F5 14 Tf 1 0 0 -1 60 140 Tm\n' +
    enc('Phishing is a fraudulent attempt to steal passwords from users.') + '\nET';
  const stream = body => { const z = zlib.deflateSync(Buffer.from(body));
    return {dict:`<</Length ${z.length} /Filter /FlateDecode>>`, data:z}; };
  const objs = [
    `<</Type /Catalog /Pages 2 0 R>>`,
    `<</Type /Pages /Kids [3 0 R] /Count 1>>`,
    `<</Type /Page /Parent 2 0 R /Resources <</Font <</F5 5 0 R>>>> /Contents 4 0 R>>`,
    stream(content),
    `<</Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 6 0 R>>`,
    stream(cmap),
  ];
  let pdf = '%PDF-1.4\n'; const chunks=[Buffer.from(pdf)];
  objs.forEach((o,i)=>{ chunks.push(Buffer.from(`${i+1} 0 obj\n`));
    if (typeof o==='string') chunks.push(Buffer.from(o+'\n'));
    else { chunks.push(Buffer.from(o.dict+'\nstream\n')); chunks.push(o.data); chunks.push(Buffer.from('\nendstream\n')); }
    chunks.push(Buffer.from('endobj\n')); });
  const cidText = await api.pdfExtractText(new Uint8Array(Buffer.concat(chunks)));
  ok('CID hex Tj + ToUnicode extracted readable', /Malware is malicious software/.test(cidText) && /Phishing is/.test(cidText));
  ok('CID PDF readability high', api.notesReadability(cidText) > 0.9);
  ok('CID PDF -> Cyber MCQs', api.makeMcqs(cidText,20).questions.length >= 2);
  ok('garbled binary readability low', api.notesReadability('eÑtd`àú=|±Y,~&ÖHËhÚàÈd-kdQÖ3FÚŽjÑNÖ¼') < 0.75);

  /* paste flow: plain definitions pasted into textbox */
  const paste = 'Photosynthesis is the process by which green plants make food using sunlight.\n' +
    'Chlorophyll: the green pigment in leaves that absorbs sunlight.\n' +
    'Mitochondria is the organelle that releases energy from glucose.\n' +
    'DNA is the molecule that stores genetic instructions.';
  ok('paste text generates MCQs', api.makeMcqs(paste,20).questions.length >= 3);
  ok('paste auto-extract wired', html.includes("addEventListener('paste'"));
  ok('mobile import buttons full width', /\.import-row\{flex-direction:column/.test(html));

  /* Abyaan's real PDF regression — local only, never committed/published */
  const realPdf = process.env.RECALL_GARDEN_REAL_PDF || '';
  if (realPdf && fs.existsSync(realPdf)) {
    const t = await api.pdfExtractText(new Uint8Array(fs.readFileSync(realPdf)));
    const r = api.makeMcqs(t, 20);
    ok('real PDF readable text >5000 chars', t.length > 5000 && api.notesReadability(t) > 0.9);
    ok('real PDF classified Cyber Security', r.category.name === 'Cyber Security');
    ok('real PDF generates >=10 MCQs', r.questions.length >= 10);
    console.log('  real PDF:', t.length, 'chars,', r.category.name, r.category.confidence+'%,', r.questions.length, 'MCQs');
  } else console.log('  (real PDF fixture not present, skipped)');


  /* Abyaan stress-test PDF regression — local only, never published */
  const stressPdf = process.env.RECALL_GARDEN_STRESS_PDF || '';
  if (stressPdf && fs.existsSync(stressPdf)) {
    const t = await api.pdfExtractText(new Uint8Array(fs.readFileSync(stressPdf)));
    const r = api.makeMcqs(t, 20);
    const expected = ['B','B','B','C','C','C','C','B','C','B'];
    ok('stress PDF: exactly 10 existing MCQs, 0 mined facts', r.questions.length===10 && r.facts===0);
    ok('stress PDF: all answer mappings match PDF answer lines',
      r.questions.every((q,i)=>'ABCD'[q.a]===expected[i]));
    ok('stress PDF: no label leaks / truncated options',
      r.questions.every(q=>!api.validateMcq(q) && !q.o.some(o=>/^[A-D]\)|^:/.test(o))));
    console.log('  stress PDF:', r.questions.length, 'MCQs, answers',
      r.questions.map(q=>'ABCD'[q.a]).join(''));
  } else console.log('  (stress PDF fixture not present, skipped)');

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
