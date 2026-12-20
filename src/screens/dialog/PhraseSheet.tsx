import { useApp, useStored } from '../../app/AppContext';
import { KIND_TR, type Phrase } from '../../content/types';
import { localDay } from '../../progress/day';
import { newCard } from '../../progress/srs';
import { speak } from '../../speech/tts';

export function PhraseSheet({ phrase, voice, onClose }: { phrase: Phrase; voice: SpeechSynthesisVoice | null; onClose: () => void }) {
  const { store, settings, refresh } = useApp();
  const inList = useStored(async () => (await store.getCards()).some((c) => c.phraseId === phrase.id), [phrase.id]);

  const add = async () => {
    await store.putCard(newCard(phrase.id, localDay(new Date())));
    refresh();
  };

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <section class="sheet" role="dialog" aria-label={phrase.text} onClick={(e) => e.stopPropagation()}>
        <div class="spread">
          <h2>{phrase.text}</h2>
          <button aria-label="Kapat" onClick={onClose}>✕</button>
        </div>
        <span class="badge">{KIND_TR[phrase.kind]}</span>
        <p class="meaning">{phrase.meaningTr}</p>
        <p>{phrase.noteTr}</p>
        <div class="card example">
          <div class="spread">
            <p lang="en"><strong>{phrase.example.en}</strong></p>
            <button aria-label="Örneği dinle" onClick={() => speak(phrase.example.en, { voice, rate: settings.rate })}>▶</button>
          </div>
          <p class="muted">{phrase.example.tr}</p>
        </div>
        {inList ? <p class="ok">Listede ✓</p> : <button class="primary" onClick={add}>Tekrar listeme ekle</button>}
      </section>
    </div>
  );
}
