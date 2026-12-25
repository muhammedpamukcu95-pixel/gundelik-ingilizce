import { useApp, useStored } from '../app/AppContext';
import type { ExamWord } from '../content/types';
import { cardIdOf } from '../words/exam';
import type { Lookup } from '../content/words';
import { localDay } from '../progress/day';
import { newCard } from '../progress/srs';
import { speak } from '../speech/tts';

export function WordSheet({ token, found, exam = null, voice, onClose }: { token: string; found: Lookup; exam?: ExamWord | null; voice: SpeechSynthesisVoice | null; onClose: () => void }) {
  const { store, settings, refresh } = useApp();
  const word = found?.kind === 'word' ? found.word : null;
  // Words missing from the reading dictionary are looked up among the YDS cards.
  const card = !found && exam ? exam : null;
  const cardId = word ? `w:${word.lemma}` : card ? cardIdOf(card) : '';
  const inList = useStored(async () => !!cardId && (await store.getCards()).some((c) => c.phraseId === cardId), [cardId]);

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <section class="sheet" role="dialog" aria-label={token} onClick={(e) => e.stopPropagation()}>
        <div class="spread">
          <h2 lang="en">{token}</h2>
          <span class="row">
            <button aria-label="Telaffuzu dinle" onClick={() => speak(word?.lemma ?? token, { voice, rate: settings.rate })}>▶</button>
            <button aria-label="Kapat" onClick={onClose}>✕</button>
          </span>
        </div>
        {word && (
          <>
            <p><span class="badge">{word.pos}</span>{word.lemma.toLowerCase() !== token.toLowerCase().replace(/[’']s$/, '') && <span class="muted" lang="en">{` · kök: ${word.lemma}`}</span>}</p>
            <dl class="meanings">
              <dt>Gündelik</dt><dd>{word.everyday}</dd>
              {word.formal && <><dt>Resmî</dt><dd>{word.formal}</dd></>}
              {word.technical && <><dt>Teknik</dt><dd>{word.technical}</dd></>}
            </dl>
            {word.example && (
              <div class="card example">
                <p lang="en"><strong>{word.example.en}</strong></p>
                <p class="muted">{word.example.tr}</p>
              </div>
            )}
          </>
        )}
        {card && <><p>{card.kind && <span class="badge">{card.kind}</span>} <span lang="en">{card.text}</span></p><p class="meaning">{card.meaningTr}</p></>}
        {cardId && (inList ? <p class="ok">Listede ✓</p> : (
          <button class="primary" onClick={async () => { await store.putCard(newCard(cardId, localDay(new Date()))); refresh(); }}>Tekrar listeme ekle</button>
        ))}
        {found?.kind === 'function' && <p><span class="badge">Dilbilgisi kelimesi</span><br />{found.meaning}</p>}
        {found?.kind === 'name' && <p><span class="badge">Özel isim</span><br />Kişi, yer ya da kurum adı.</p>}
        {!found && !card && <p class="muted">Bu kelime için henüz açıklama yok.</p>}
      </section>
    </div>
  );
}
