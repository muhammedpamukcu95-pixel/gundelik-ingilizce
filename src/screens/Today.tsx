import { InstallGuide } from '../app/InstallGuide';
import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { daysUntil, localDay } from '../progress/day';
import { dueCards } from '../progress/srs';
import { AddDocument } from '../docs/AddDocument';
import { TYPE_TR } from '../yds/types';
import { byType, correctFor, isMistake } from '../yds/score';
import { todaysNew } from '../words/exam';

export function Today() {
  const { content, store, settings } = useApp();
  const today = localDay(new Date());
  const data = useStored(async () => {
    const [cards, streak, answers, started] = await Promise.all([
      store.getCards(), store.getStreak(), store.getAnswers(), store.newWordsOn(today),
    ]);
    return {
      due: dueCards(cards, today).length, streak: streak.current,
      fresh: todaysNew(content.examWords, cards, settings.newWordsPerDay, started).length,
      mistakes: answers.filter(isMistake).length, weak: byType(answers).filter((t) => t.asked >= 5)[0],
    };
  });
  const left = daysUntil(settings.examDate, today);

  return (
    <main class="screen">
      <div class="spread">
        <h1>MPenG</h1>
        <span class="row">
          <span class="streak">{`🔥 ${data?.streak ?? 0} gün`}</span>
          <a class="button" href={toHash({ name: 'settings' })}>Ayarlar</a>
        </span>
      </div>
      <InstallGuide />
      <section class="card countdown">
        {left >= 0 ? <p><strong>{left}</strong>{left === 0 ?  ' YDS bugün' : ' gün kaldı (YDS)'}</p> : <p>Sınav tarihi geçti. <a href="#/settings">Yeni sınav tarihi seç</a></p>}
        <p class="muted">{`Hedef ${settings.targetScore} puan: 80 soruda en az ${correctFor(settings.targetScore)} doğru.`}</p>
      </section>
      <nav class="places" aria-label="Bugünün işleri">
        <a class="card" href={toHash({ name: 'review' })}><span class="title">Tekrar</span><span class="muted">{`${data?.due ?? 0} kart`}</span></a>
        <a class="card" href={toHash({ name: 'words' })}><span class="title">Yeni kelimeler</span><span class="muted">{`${data?.fresh ?? 0} kelime`}</span></a>
        {!!data?.mistakes && <a class="card" href={toHash({ name: 'solve', set: 'mistakes', type: 'all' })}><span class="title">Yanlışlarım</span><span class="muted">{`${data.mistakes} soru`}</span></a>}
        {data?.weak && <a class="card" href={toHash({ name: 'solve', set: 'all', type: data.weak.type })}><span class="title">{`En zayıf tipin: ${TYPE_TR[data.weak.type]}`}</span><span class="muted">{`${data.weak.asked} soruda ${data.weak.correct} doğru`}</span></a>}
      </nav>
      <AddDocument />
    </main>
  );
}
