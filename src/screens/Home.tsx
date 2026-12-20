import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { localDay } from '../progress/day';
import { dueCards } from '../progress/srs';
import { STEPS } from '../storage/db';
import { InstallGuide } from '../app/InstallGuide';

export function Home() {
  const { content, store } = useApp();
  const data = useStored(async () => {
    const [progress, cards, streak] = await Promise.all([store.allProgress(), store.getCards(), store.getStreak()]);
    const finished = new Set(progress.filter((p) => STEPS.every((s) => p.done[s])).map((p) => p.dialogId));
    return { finished, due: dueCards(cards, localDay(new Date())).length, streak };
  });

  return (
    <main class="screen">
      <div class="spread">
        <h1>Gündelik İngilizce</h1>
        <span class="streak">{`🔥 ${data?.streak.current ?? 0} gün`}</span>
      </div>
      <InstallGuide />
      {data && data.due > 0 ? (
        <a class="button primary block" href={toHash({ name: 'review' })}>{`Tekrar: ${data.due} kalıp ▶`}</a>
      ) : (
        <div class="button block disabled">{`Tekrar: ${data?.due ?? 0} kalıp`}</div>
      )}
      <nav class="places">
        {content.places.map((p) => {
          const dialogs = content.dialogs.filter((d) => d.placeId === p.id);
          const done = dialogs.filter((d) => data?.finished.has(d.id)).length;
          return (
            <a class="card place" href={toHash({ name: 'place', placeId: p.id })} key={p.id}>
              <span class="icon" aria-hidden="true">{p.icon}</span>
              <span class="title">{p.titleTr}</span>
              <span class="muted">{`${done}/${dialogs.length}`}</span>
            </a>
          );
        })}
      </nav>
      <nav class="row bottom-nav">
        <a class="button" href={toHash({ name: 'glossary' })}>Sözlük</a>
        <a class="button" href={toHash({ name: 'settings' })}>Ayarlar</a>
      </nav>
    </main>
  );
}
