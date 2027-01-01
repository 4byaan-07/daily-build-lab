/* Notes-import tests: extract CORE from index.html and exercise pure functions. */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const api = new Function(core + ';return {classifyNotes,extractFacts,makeMcqs,validateMcq,parseExistingMcqs,pdfTextFromRaw,escapeHtml,DECKS};')();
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
ok('no API key persisted to storage', !/store\.set\('[^']*key/i.test(html) && !/localStorage\.setItem\([^)]*key/i.test(html));
ok('BYO fetch only to Gemini/OpenAI', (html.match(/await fetch\(/g)||[]).length === 2
  && html.includes('generativelanguage.googleapis.com') && html.includes('api.openai.com'));
ok('import UI present', html.includes('id="dropzone"') && html.includes('id="btn-save-play"') && html.includes('id="preview-list"'));
ok('custom decks in localStorage', html.includes("store.get('customDecks'") && html.includes("store.set('customDecks'"));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
