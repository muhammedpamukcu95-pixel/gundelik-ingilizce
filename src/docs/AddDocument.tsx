import { useRef, useState } from 'preact/hooks';
import { useApp } from '../app/AppContext';
import { toHash } from '../app/router';
import { holdUpdate } from '../app/update';
import { VERSION } from '../app/version';
import { addDocument, problemText, type Added } from './add';

/** One entry for every kind of document; the content decides which section it goes to. */
export function AddDocument() {
  const { content, store, refresh } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const release = useRef(() => {});
  const [busy, setBusy] = useState('');
  const [results, setResults] = useState<Added[]>([]);
  const [text, setText] = useState('');

  const add = async (docs: { name: string; file: Blob | null; text?: string }[]) => {
    setResults([]);
    const out: Added[] = [];
    for (const d of docs) {
      setBusy('Belge inceleniyor…');
      try {
        const plain = d.file && /\.txt$/i.test(d.name) ? { name: d.name, file: null, text: await d.file.text() } : d;
        out.push(await addDocument(store, content.examWords, plain, setBusy));
      } catch (e) {
        out.push({ name: d.name, ok: false, to: null, text: problemText(e) });
      }
      setResults([...out]);
    }
    setBusy('');
    refresh();
  };

  return (
    <section class="card">
      <strong>Belge ekle</strong>
      <p class="muted">İçeriği incelenir ve yerine yerleşir: soru bankası Sorular'a, kelime listesi kelime kartlarına, İngilizce metin Okuma'ya.</p>
      <input ref={input} type="file" multiple accept="application/pdf,.pdf,text/plain,.txt" aria-label="Belge seç" class="visually-hidden" id="doc" disabled={!!busy}
        onClick={() => { release.current(); release.current = holdUpdate(); }}
        onCancel={() => release.current()}
        onChange={async (e) => {
          const files = [...((e.target as HTMLInputElement).files ?? [])];
          if (files.length) await add(files.map((f) => ({ name: f.name, file: f })));
          if (input.current) input.current.value = '';
          release.current();
        }} />
      <label class={`button primary block ${busy ? 'disabled' : ''}`} for="doc">{busy || 'Dosya seç'}</label>
      <details>
        <summary>Metin yapıştır</summary>
        <textarea aria-label="Yapıştırılan metin" rows={6} value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
        <button class="block" disabled={!!busy || !text.trim()} onClick={async () => { await add([{ name: 'Yapıştırılan metin', file: null, text }]); setText(''); }}>İncele ve ekle</button>
      </details>
      <p class="muted">{`Sürüm ${VERSION}`}</p>
      <ul class="added" role="status">
        {results.map((r, i) => (
          <li class={r.ok ? 'ok' : 'bad'} key={i}><strong>{r.name}</strong><span>{r.text}</span>{r.to && <a href={toHash(r.to)}>Aç</a>}</li>
        ))}
      </ul>
    </section>
  );
}
