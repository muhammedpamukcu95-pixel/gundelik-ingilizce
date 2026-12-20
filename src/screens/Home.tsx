import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { localDay } from '../progress/day';
import { dueCards } from '../progress/srs';
import { placeProgress } from '../app/progress';
import type { Place } from '../content/types';
import { InstallGuide } from '../app/InstallGuide';

export function Home() {
  const { content, store } = useApp();
  const data = useStored(async () => {
    const [progress, cards, streak] = await Promise.all([store.allProgress(), store.getCards(), store.getStreak()]);
    return { progress, due: dueCards(cards, localDay(new Date())).length, streak };
  });

  const card = (p: Place) => {
    const { done, total } = placeProgress(content, p.id, data?.progress);
    return (
      <a class="card place" href={toHash({ name: 'place', placeId: p.id })} key={p.id}>
        <span class="icon" aria-hidden="true">{p.icon}</span>
        <span class="title">{p.titleTr}</span>
        <span class="muted">{`${done}/${total}`}</span>
      </a>
    );
  };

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
      <nav class="places">{content.places.filter((p) => p.group !== 'advanced').map(card)}</nav>
      {content.places.some((p) => p.group === 'advanced') && (
        <>
          <h2>İleri seviye (B1–C1)</h2>
          <p class="muted">Zor diyaloglar, podcast bölümleri ve kelime sözlüklü okuma metinleri.</p>
          <nav class="places">{content.places.filter((p) => p.group === 'advanced').map(card)}</nav>
        </>
      )}
      <nav class="row bottom-nav">
        <a class="button" href={toHash({ name: 'glossary' })}>Sözlük</a>
        <a class="button" href={toHash({ name: 'settings' })}>Ayarlar</a>
      </nav>
    </main>
  );
}
