import { useState } from 'preact/hooks';
import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import type { Reading } from '../content/types';
import { AddDocument } from '../docs/AddDocument';

const words = (r: Reading) => r.paragraphs.join(' ').split(/\s+/).length;

export function Readings() {
  const { content, store, refresh } = useApp();
  const progress = useStored(() => store.allProgress());
  const [removing, setRemoving] = useState('');
  const done = new Set((progress ?? []).filter((p) => p.done.read).map((p) => p.dialogId));
  const mine = content.readings.filter((r) => r.source.kind === 'mine');
  const row = (r: Reading) => (
    <div class="card exam" key={r.id}>
      <a href={toHash({ name: 'reading', readingId: r.id })}>
        <span class="title" lang="en">{r.titleEn}</span>
        <span class="muted">{[r.titleTr, `${words(r)} kelime`, done.has(r.id) && 'okundu'].filter(Boolean).join(', ')}</span>
      </a>
      {r.level && <span class="badge">{r.level}</span>}
      {r.source.kind === 'mine' && (removing === r.id
        ? <button class="mini bad" onClick={async () => { await store.deleteMyReading(r.id); setRemoving(''); refresh(); }}>Evet, sil</button>
        : <button class="mini" aria-label={`${r.titleEn} metnini sil`} onClick={() => setRemoving(r.id)}>Sil</button>)}
    </div>
  );
  return (
    <main class="screen">
      <h1>Okuma</h1>
      <p class="muted">Bilmediğin kelimeye dokun, anlamı çıksın.</p>
      {mine.length > 0 && <><h2>Eklediklerim</h2>{mine.map(row)}</>}
      {(['B1', 'B2', 'C1'] as const).map((l) => <section key={l}><h2>{l}</h2>{content.readings.filter((r) => r.level === l).map(row)}</section>)}
      <AddDocument />
    </main>
  );
}
