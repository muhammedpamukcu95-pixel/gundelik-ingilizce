// Compact authoring format for dialogs and phrases (content/src/<placeId>.txt).
//
//   @ id | kind | text | meaningTr | noteTr | example en = example tr [| extra, places]
//   == dialog-id | level | titleTr | speaker A | speaker B
//   A: English with [[phrase-id|marked phrase]] = Türkçesi
//   ? Soru | yanlış | *doğru | yanlış
//
// kind: pattern | idiom | slang | phrasal. Lines starting with # are comments.

const KINDS = { pattern: 'pattern', idiom: 'idiom', slang: 'slang', phrasal: 'phrasal_verb' };

export function parseContentText(text, placeId) {
  const phrases = [];
  const dialogs = [];
  let dialog = null;
  const fail = (n, msg) => { throw new Error(`${placeId}.txt line ${n}: ${msg}`); };
  const splitTr = (s, n) => {
    const i = s.lastIndexOf(' = ');
    if (i < 0) fail(n, 'missing " = " between English and Turkish');
    return [s.slice(0, i).trim(), s.slice(i + 3).trim()];
  };

  text.split('\n').forEach((raw, idx) => {
    const n = idx + 1;
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@')) {
      const parts = line.slice(1).split(' | ').map((s) => s.trim());
      if (parts.length < 6) fail(n, 'phrase needs: id | kind | text | meaningTr | noteTr | example en = tr');
      const [id, kind, ptext, meaningTr, noteTr, ex, extra] = parts;
      if (!KINDS[kind]) fail(n, `unknown kind "${kind}"`);
      const [en, tr] = splitTr(ex, n);
      const more = extra ? extra.split(',').map((s) => s.trim()).filter(Boolean) : [];
      phrases.push({ id, kind: KINDS[kind], text: ptext, meaningTr, noteTr, example: { en, tr }, placeIds: [placeId, ...more.filter((p) => p !== placeId)] });
    } else if (line.startsWith('==') || line.startsWith('=P')) {
      const parts = line.slice(2).split(' | ').map((s) => s.trim());
      if (parts.length !== 5) fail(n, 'dialog header needs: id | level | titleTr | speaker A | speaker B');
      const [id, level, titleTr, A, B] = parts;
      dialog = line.startsWith('=P')
        ? { id, kind: 'podcast', placeId, titleTr, level, speakers: { A, B }, lines: [], questions: [] }
        : { id, placeId, titleTr, level, speakers: { A, B }, lines: [], questions: [] };
      dialogs.push(dialog);
    } else if (/^[AB]:/.test(line)) {
      if (!dialog) fail(n, 'line outside a dialog');
      const [en, tr] = splitTr(line.slice(2).trim(), n);
      dialog.lines.push({ speaker: line[0], en, tr });
    } else if (line.startsWith('?')) {
      if (!dialog) fail(n, 'question outside a dialog');
      const parts = line.slice(1).split(' | ').map((s) => s.trim());
      const opts = parts.slice(1);
      const answerIndex = opts.findIndex((o) => o.startsWith('*'));
      if (opts.length < 2 || answerIndex < 0) fail(n, 'question needs options with one marked *');
      dialog.questions.push({ promptTr: parts[0], options: opts.map((o) => o.replace(/^\*/, '')), answerIndex });
    } else {
      fail(n, `cannot read "${line.slice(0, 40)}"`);
    }
  });
  return { phrases, dialogs };
}

const parseQuestion = (line, n, fail) => {
  const parts = line.slice(1).split(' | ').map((s) => s.trim());
  const opts = parts.slice(1);
  const answerIndex = opts.findIndex((o) => o.startsWith('*'));
  if (opts.length < 2 || answerIndex < 0) fail(n, 'question needs options with one marked *');
  return { promptTr: parts[0], options: opts.map((o) => o.replace(/^\*/, '')), answerIndex };
};

//   == id | level | titleTr | titleEn | adapted|original | author | year | note
//   N: Name, Other Name
//   P: paragraph
//   ? Soru | a | *b
export function parseReadingsText(text, placeId) {
  const out = [];
  let r = null;
  const fail = (n, msg) => { throw new Error(`readings/${placeId}.txt line ${n}: ${msg}`); };
  text.split('\n').forEach((raw, idx) => {
    const n = idx + 1;
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('==')) {
      const p = line.slice(2).split(' | ').map((s) => s.trim());
      if (p.length !== 8) fail(n, 'header needs: id | level | titleTr | titleEn | adapted|original | author | year | note');
      r = { id: p[0], placeId, level: p[1], titleTr: p[2], titleEn: p[3], source: { kind: p[4], author: p[5], year: p[6], note: p[7] }, names: [], paragraphs: [], questions: [] };
      out.push(r);
    } else if (!r) {
      fail(n, 'line outside a reading');
    } else if (line.startsWith('N:')) {
      r.names.push(...line.slice(2).split(',').map((s) => s.trim()).filter(Boolean));
    } else if (line.startsWith('P:')) {
      r.paragraphs.push(line.slice(2).trim());
    } else if (line.startsWith('?')) {
      r.questions.push(parseQuestion(line, n, fail));
    } else {
      fail(n, `cannot read "${line.slice(0, 40)}"`);
    }
  });
  return out;
}

//   @ lemma | pos | forms, … or - | gündelik | resmî or - | teknik or - | example en = tr or -
export function parseWordsText(text) {
  const none = (s) => (s === '-' ? null : s);
  return text.split('\n').flatMap((raw, idx) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return [];
    if (!line.startsWith('@')) throw new Error(`words.txt line ${idx + 1}: expected "@ lemma | …"`);
    const p = line.slice(1).split(' | ').map((s) => s.trim());
    if (p.length !== 7) throw new Error(`words.txt line ${idx + 1}: needs 7 fields, has ${p.length}`);
    const [lemma, pos, forms, everyday, formal, technical, ex] = p;
    let example = null;
    if (ex !== '-') {
      const i = ex.lastIndexOf(' = ');
      if (i < 0) throw new Error(`words.txt line ${idx + 1}: example needs " = "`);
      example = { en: ex.slice(0, i).trim(), tr: ex.slice(i + 3).trim() };
    }
    return [{ lemma, pos, forms: forms === '-' ? [] : forms.split(',').map((s) => s.trim()).filter(Boolean), everyday, formal: none(formal), technical: none(technical), example }];
  });
}

const EXAM_KINDS = ['isim', 'fiil', 'sıfat', 'zarf', 'phrasal verb', 'kalıp', 'bağlaç'];

//   exam-words.txt:  text | kind | meaning | synonyms | example = çeviri
//   evidence: text → [times the correct answer, times an option, times in exam texts]
export function parseExamWords(own, evidence) {
  const rows = (t) => t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(' | ').map((s) => s.trim()));
  const make = (text, rest, source) => {
    const [answered = 0, offered = 0, inTexts = 0] = evidence[text] ?? [];
    return { id: text.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), text, ...rest, answered, offered, inTexts, source };
  };
  const a = rows(own).map((r) => {
    const [text, kind, meaningTr, syn, ex = ''] = r;
    const i = ex.lastIndexOf(' = ');
    if (r.length !== 5 || i < 0 || !EXAM_KINDS.includes(kind)) throw new Error(`exam-words.txt: cannot read "${text}"`);
    return make(text, { kind, meaningTr, synonyms: syn.split(/[,;]/).map((s) => s.trim()).filter(Boolean), example: { en: ex.slice(0, i), tr: ex.slice(i + 3) } }, 'mpeng');
  });
  // Most useful first: real correct answers, then frequent options, then words frequent in exam texts.
  const score = (w) => w.answered * 1000 + w.offered * 50 + Math.min(w.inTexts, 49);
  return a.sort((x, y) => score(y) - score(x) || x.text.localeCompare(y.text, 'en'));
}
