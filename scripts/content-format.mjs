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
    } else if (line.startsWith('==')) {
      const parts = line.slice(2).split(' | ').map((s) => s.trim());
      if (parts.length !== 5) fail(n, 'dialog header needs: id | level | titleTr | speaker A | speaker B');
      const [id, level, titleTr, A, B] = parts;
      dialog = { id, placeId, titleTr, level, speakers: { A, B }, lines: [], questions: [] };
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
