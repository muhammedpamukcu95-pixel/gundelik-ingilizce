import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../app/AppContext';
import { useVoices } from '../app/useVoices';
import { KIND_TR } from '../content/types';
import { localDay } from '../progress/day';
import { dueCards, review, type PhraseCard } from '../progress/srs';
import { speak } from '../speech/tts';
import { cardIdOf } from '../words/exam';

export function Review() {
  const { content, store, settings, recordToday } = useApp();
  const voices = useVoices();
  const [queue, setQueue] = useState<PhraseCard[] | null>(null);
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [known, setKnown] = useState(0);

  useEffect(() => {
    store.getCards().then((c) => setQueue(dueCards(c, localDay(new Date()))));
  }, []);

  if (!queue) return <main class="screen"><p class="muted">Yükleniyor…</p></main>;

  const back = <a class="back" href="#/">‹ Ana ekran</a>;
  if (queue.length === 0) return <main class="screen">{back}<h1>Tekrar</h1><p>Bugün tekrar edilecek kart yok.</p></main>;
  if (i >= queue.length) {
    return (
      <main class="screen">
        {back}
        <h1>Tekrar</h1>
        <p class="score">Bugünlük bitti!</p>
        <p class="muted" style="text-align:center">{`${queue.length} karttan ${known} tanesini bildiniz.`}</p>
        <a class="button primary block" href="#/">Ana ekrana dön</a>
      </main>
    );
  }

  const card = queue[i];
  const word = card.phraseId.startsWith('w:') ? content.words.find((w) => `w:${w.lemma}` === card.phraseId) : undefined;
  const exam = card.phraseId.startsWith('y:') ? content.examWords.find((w) => cardIdOf(w) === card.phraseId) : undefined;
  const phrase = exam
    ? { kind: null, kindLabel: exam.kind ?? 'YDS kelimesi', meaningTr: exam.meaningTr, text: exam.text, example: exam.example ?? { en: '', tr: '' } }
    : word
    ? { kind: null, kindLabel: word.pos, meaningTr: word.everyday, text: word.lemma, example: word.example ?? { en: '', tr: word.formal ?? '' } }
    : (() => { const p = content.phrases.find((x) => x.id === card.phraseId); return p && { kind: p.kind, kindLabel: KIND_TR[p.kind], meaningTr: p.meaningTr, text: p.text, example: p.example }; })();
  const answer = async (correct: boolean) => {
    await store.putCard(review(card, correct, localDay(new Date())));
    if (correct) setKnown((k) => k + 1);
    setRevealed(false);
    if (i + 1 >= queue.length) await recordToday();
    setI(i + 1);
  };

  return (
    <main class="screen">
      {back}
      <div class="spread"><h1>Tekrar</h1><span class="muted">{`${i + 1}/${queue.length}`}</span></div>
      {!phrase ? (
        <button onClick={() => setI(i + 1)}>Geç</button>
      ) : (
        <section class="card flash">
          <span class="badge">{phrase.kindLabel}</span>
          <p class="meaning">{phrase.meaningTr}</p>
          <p class="muted">İngilizcesi neydi?</p>
          {revealed ? (
            <>
              <div class="spread">
                <h2 lang="en">{phrase.text}</h2>
                <button aria-label="Dinle" onClick={() => speak(phrase.text.replace('…', ''), { voice: voices.A, rate: settings.rate })}>▶</button>
              </div>
              {phrase.example.en && <p lang="en">{phrase.example.en}</p>}
              <p class="muted">{phrase.example.tr}</p>
              <div class="row">
                <button style="flex:1" onClick={() => answer(false)}>Bilemedim</button>
                <button class="primary" style="flex:1" onClick={() => answer(true)}>Bildim</button>
              </div>
            </>
          ) : (
            <button class="primary block" onClick={() => setRevealed(true)}>Göster</button>
          )}
        </section>
      )}
    </main>
  );
}
