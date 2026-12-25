import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { placeProgress } from '../app/progress';
import type { Place } from '../content/types';

export function Practice() {
  const { content, store } = useApp();
  const progress = useStored(() => store.allProgress());

  const card = (p: Place) => {
    const { done, total } = placeProgress(content, p.id, progress);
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
      <h1>Pratik</h1>
      <p class="muted">Günlük konuşma: oku, dinle, tamamla, rol yap.</p>
      <nav class="places">{content.places.filter((p) => p.group !== 'advanced').map(card)}</nav>
      {content.places.some((p) => p.group === 'advanced') && (
        <>
          <h2>İleri seviye (B1–C1)</h2>
          <p class="muted">Zor diyaloglar, podcast bölümleri ve kelime sözlüklü okuma metinleri.</p>
          <nav class="places">{content.places.filter((p) => p.group === 'advanced').map(card)}</nav>
        </>
      )}
      <nav class="row bottom-nav">
        <a class="button" href={toHash({ name: 'glossary' })}>İfade sözlüğü</a>
      </nav>
    </main>
  );
}
