import type { Word } from './types';

/** Grammar words: short Turkish meaning shown when tapped. */
export const FUNCTION_WORDS: Record<string, string> = {
  a: 'bir (belirsiz tanımlık)', an: 'bir (sesli harften önce)', the: 'belirli tanımlık (o, bu)',
  and: 've', or: 'veya', but: 'ama', so: 'bu yüzden / o kadar', because: 'çünkü', if: 'eğer', than: '…den (karşılaştırma)',
  then: 'sonra / o zaman', as: 'olarak / gibi / iken', while: 'iken / -ken', although: 'rağmen', though: 'yine de / rağmen', yet: 'henüz / ama',
  of: '-in, -ın (ait olma)', to: '-e, -a / -mek', in: 'içinde / -de', on: 'üstünde / -de', at: '-de (yer, saat)', for: 'için / -dir (süre)',
  with: 'ile', without: 'olmadan', from: '-den', by: 'tarafından / yanında / -e kadar', about: 'hakkında / yaklaşık', into: 'içine',
  onto: 'üstüne', over: 'üzerinde / bitmiş', under: 'altında', up: 'yukarı', down: 'aşağı', out: 'dışarı', off: 'kapalı / ayrılmış',
  through: 'içinden / boyunca', after: 'sonra', before: 'önce', until: '-e kadar', since: '-den beri / madem', during: 'sırasında',
  between: 'arasında', against: 'karşı', around: 'etrafında / civarında', across: 'karşısında / boyunca', behind: 'arkasında',
  near: 'yakın', like: 'gibi / sevmek', per: 'başına', via: 'aracılığıyla', among: 'arasında',
  i: 'ben', me: 'beni / bana', my: 'benim', mine: 'benimki', myself: 'kendim',
  you: 'sen / siz', your: 'senin / sizin', yours: 'seninki', yourself: 'kendin',
  he: 'o (erkek)', him: 'onu / ona (erkek)', his: 'onun (erkek)', himself: 'kendisi (erkek)',
  she: 'o (kadın)', her: 'onu / onun (kadın)', hers: 'onunki (kadın)', herself: 'kendisi (kadın)',
  it: 'o (cansız)', its: 'onun (cansız)', itself: 'kendisi (cansız)',
  we: 'biz', us: 'bizi / bize', our: 'bizim', ours: 'bizimki', ourselves: 'kendimiz',
  they: 'onlar', them: 'onları / onlara', their: 'onların', theirs: 'onlarınki', themselves: 'kendileri',
  this: 'bu', that: 'şu / o / ki', these: 'bunlar', those: 'şunlar', there: 'orada / (vardır yapısı)', here: 'burada',
  what: 'ne', which: 'hangi / ki', who: 'kim / ki', whom: 'kimi', whose: 'kimin', when: 'ne zaman / -dığında', where: 'nerede',
  why: 'neden', how: 'nasıl', whatever: 'her ne', whoever: 'her kim',
  be: 'olmak', am: '(ben) -im', is: '-dir / -dır', are: '-dir (çoğul)', was: 'idi (tekil)', were: 'idi (çoğul)', been: 'olmuş', being: 'olan / olarak',
  do: 'yapmak / (soru yardımcısı)', does: '(soru yardımcısı, tekil)', did: 'yaptı / (geçmiş zaman yardımcısı)', done: 'yapılmış / bitmiş',
  have: 'sahip olmak / (yardımcı fiil)', has: 'sahip / (yardımcı fiil, tekil)', had: 'sahipti / (yardımcı fiil, geçmiş)', having: 'sahip olmak',
  will: '-ecek (gelecek)', would: '-erdi / -ecekti', can: '-ebilir', could: '-ebilirdi', may: '-ebilir (olasılık/izin)', might: 'belki -ebilir',
  must: 'zorunda / -meli', shall: '-ecek (resmî)', should: '-meli', ought: '-meli',
  not: 'değil', no: 'hayır / hiç', yes: 'evet', nor: 'ne de', neither: 'hiçbiri', either: 'ikisinden biri / de',
  all: 'hepsi', some: 'biraz / bazı', any: 'herhangi / hiç', each: 'her biri', every: 'her', both: 'ikisi de', few: 'az', many: 'çok (sayılabilen)',
  much: 'çok (sayılamayan)', more: 'daha', most: 'en / çoğu', less: 'daha az', least: 'en az', other: 'diğer', another: 'başka bir',
  such: 'öyle / böyle', own: 'kendi', same: 'aynı', only: 'sadece', also: 'ayrıca / de', too: 'de / çok (fazla)', very: 'çok', just: 'sadece / az önce',
  even: 'bile', still: 'hâlâ', already: 'zaten / çoktan', again: 'tekrar', ever: 'hiç / şimdiye kadar', never: 'asla', always: 'her zaman',
  often: 'sık sık', sometimes: 'bazen', now: 'şimdi', not_: '', one: 'bir / biri', ones: 'olanlar', something: 'bir şey', anything: 'herhangi bir şey',
  nothing: 'hiçbir şey', everything: 'her şey', someone: 'biri', somebody: 'biri', anyone: 'herhangi biri', everyone: 'herkes', nobody: 'hiç kimse',
  oh: 'ah / oh', well: 'şey / iyi', okay: 'tamam', ok: 'tamam', hey: 'hey / selam', hi: 'selam', hello: 'merhaba', please: 'lütfen', thanks: 'teşekkürler',
  "don't": 'yapma / değil (do not)', "doesn't": 'değil (does not)', "didn't": 'yapmadı (did not)', "isn't": 'değil (is not)', "aren't": 'değil (are not)',
  "wasn't": 'değildi', "weren't": 'değildi (çoğul)', "can't": '-emez (cannot)', cannot: '-emez', "couldn't": '-emedi / -emezdi', "won't": '-meyecek (will not)',
  "wouldn't": '-mezdi', "shouldn't": '-memeli', "haven't": '-medim (have not)', "hasn't": '-medi (has not)', "hadn't": '-memişti', "mustn't": '-memeli',
  "i'm": 'ben -im (I am)', "you're": 'sen -sin (you are)', "he's": 'o -dir / o -miş (he is/has)', "she's": 'o -dir / -miş (she is/has)', "it's": 'o -dir (it is/has)',
  "we're": 'biz -iz', "they're": 'onlar -dir', "i've": 'ben -dim (I have)', "you've": 'sen -din', "we've": 'biz -dik', "they've": 'onlar -di',
  "i'll": 'ben -eceğim', "you'll": 'sen -eceksin', "he'll": 'o -ecek', "she'll": 'o -ecek', "it'll": 'o -ecek', "we'll": 'biz -eceğiz', "they'll": 'onlar -ecek',
  "i'd": 'ben -erdim / -mıştım', "you'd": 'sen -erdin', "he'd": 'o -erdi', "she'd": 'o -erdi', "we'd": 'biz -erdik', "they'd": 'onlar -erdi',
  "that's": 'bu -dir (that is)', "there's": '… var (there is)', "what's": 'ne (what is)', "let's": 'hadi …-elim', "who's": 'kim (who is)', "here's": 'işte',
};

const norm = (w: string) => w.toLowerCase().replace(/[’‘]/g, "'");

/** Words of a text, apostrophes inside words kept ("didn't", "Holmes’s"). */
export function tokenize(text: string): string[] {
  return text.match(/\p{L}+(?:['’]\p{L}+)*/gu) ?? [];
}

export type Lookup = { kind: 'word'; word: Word } | { kind: 'function'; meaning: string } | { kind: 'name' } | null;

const indexCache = new WeakMap<Word[], Map<string, Word>>();
function indexOf(words: Word[]): Map<string, Word> {
  let m = indexCache.get(words);
  if (!m) {
    m = new Map();
    for (const w of words) for (const f of [w.lemma, ...w.forms]) m.set(norm(f), w);
    indexCache.set(words, m);
  }
  return m;
}

export function lookupWord(token: string, words: Word[], names: string[]): Lookup {
  const t = norm(token);
  const tryOne = (x: string): Lookup => {
    if (names.some((n) => norm(n) === x)) return { kind: 'name' };
    const w = indexOf(words).get(x);
    if (w) return { kind: 'word', word: w };
    if (x in FUNCTION_WORDS) return { kind: 'function', meaning: FUNCTION_WORDS[x] };
    return null;
  };
  return tryOne(t) ?? (t.endsWith("'s") ? tryOne(t.slice(0, -2)) : null) ?? (t.endsWith("s'") ? tryOne(t.slice(0, -1)) : null);
}
