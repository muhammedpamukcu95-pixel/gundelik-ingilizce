import { useState } from 'preact/hooks';
import { useApp } from '../../app/AppContext';
import { useVoices } from '../../app/useVoices';
import { parseLine, plainText } from '../../content/markup';
import type { Dialog, Phrase } from '../../content/types';
import { speak } from '../../speech/tts';
import { PhraseSheet } from './PhraseSheet';
import { NextStep } from './NextStep';

export function ReadStep({ dialog }: { dialog: Dialog }) {
  const { content, settings, completeStep } = useApp();
  const voices = useVoices();
  const [shownTr, setShownTr] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState<Phrase | null>(null);
  const [done, setDone] = useState(false);

  const toggleTr = (i: number) => setShownTr((s) => {
    const n = new Set(s);
    n.has(i) ? n.delete(i) : n.add(i);
    return n;
  });

  return (
    <section>
      <p class="muted">Vurgulu ifadelere dokunarak anlamını görün.</p>
      {dialog.lines.map((line, i) => {
        const showTr = settings.showTr || shownTr.has(i);
        return (
          <div class={`bubble ${line.speaker === 'B' ? 'me' : ''}`} key={i}>
            <div class="speaker">{dialog.speakers[line.speaker]}</div>
            <p lang="en" class="en">
              {parseLine(line.en).map((s, k) =>
                s.kind === 'text' ? (
                  <span key={k}>{s.text}</span>
                ) : (
                  <button class="phrase" key={k} onClick={() => setOpen(content.phrases.find((p) => p.id === s.phraseId) ?? null)}>
                    {s.text}
                  </button>
                ),
              )}
            </p>
            {showTr && <p class="tr">{line.tr}</p>}
            <div class="row line-tools">
              <button aria-label="Satırı dinle" disabled={!voices.available} onClick={() => speak(plainText(line.en), { voice: voices[line.speaker], rate: settings.rate })}>▶</button>
              {!settings.showTr && (
                <button aria-label={shownTr.has(i) ? 'Türkçesini gizle' : 'Türkçesini göster'} onClick={() => toggleTr(i)}>👁</button>
              )}
            </div>
          </div>
        );
      })}
      {open && <PhraseSheet phrase={open} voice={voices.A} onClose={() => setOpen(null)} />}
      {done ? (
        <NextStep dialogId={dialog.id} step="listen" />
      ) : (
        <button class="primary block" onClick={async () => { await completeStep(dialog.id, 'read'); setDone(true); }}>Okudum</button>
      )}
    </section>
  );
}
