import { useMemo, useState } from 'preact/hooks';
import { useApp, useStored } from '../app/AppContext';
import { useVoices } from '../app/useVoices';
import { KIND_TR, type Phrase, type PhraseKind } from '../content/types';
import { PhraseSheet } from './dialog/PhraseSheet';

const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

export function Glossary() {
  const { content, store } = useApp();
  const voices = useVoices();
  const [q, setQ] = useState('');
  const [place, setPlace] = useState('');
  const [kind, setKind] = useState<'' | PhraseKind>('');
  const [open, setOpen] = useState<Phrase | null>(null);
  const cards = useStored(() => store.getCards());
  const hard = useMemo(() => new Set((cards ?? []).filter((c) => c.box <= 2).map((c) => c.phraseId)), [cards]);

  const list = content.phrases
    .filter((p) => !q || fold(p.text).includes(fold(q)) || fold(p.meaningTr).includes(fold(q)))
    .filter((p) => !place || p.placeIds.includes(place))
    .filter((p) => !kind || p.kind === kind)
    .sort((a, b) => Number(hard.has(b.id)) - Number(hard.has(a.id)) || a.text.localeCompare(b.text, 'en'));

  return (
    <main class="screen">
      <a class="back" href="#/">‹ Ana ekran</a>
      <h1>Sözlük</h1>
      <input type="search" aria-label="Ara" placeholder="İngilizce ya da Türkçe ara" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} style="width:100%" />
      <div class="row" style="margin:8px 0">
        <select aria-label="Mekân" value={place} onChange={(e) => setPlace((e.target as HTMLSelectElement).value)} style="flex:1">
          <option value="">Tüm mekânlar</option>
          {content.places.map((p) => <option value={p.id} key={p.id}>{p.titleTr}</option>)}
        </select>
        <select aria-label="Tür" value={kind} onChange={(e) => setKind((e.target as HTMLSelectElement).value as PhraseKind | '')} style="flex:1">
          <option value="">Tüm türler</option>
          {(Object.keys(KIND_TR) as PhraseKind[]).map((k) => <option value={k} key={k}>{KIND_TR[k]}</option>)}
        </select>
      </div>
      <p class="muted">{`${list.length} ifade`}</p>
      {list.map((p) => (
        <button class="card gloss-item" onClick={() => setOpen(p)} key={p.id}>
          <span class="spread"><strong lang="en">{p.text}</strong>{hard.has(p.id) && <span class="badge warn-badge">zor</span>}</span>
          <span class="muted">{p.meaningTr}</span>
        </button>
      ))}
      {open && <PhraseSheet phrase={open} voice={voices.A} onClose={() => setOpen(null)} />}
    </main>
  );
}
