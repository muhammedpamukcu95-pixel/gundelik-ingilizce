import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { STEPS } from '../storage/db';

export function Place({ placeId }: { placeId: string }) {
  const { content, store } = useApp();
  const place = content.places.find((p) => p.id === placeId);
  const all = content.dialogs.filter((d) => d.placeId === placeId);
  const dialogs = all.filter((d) => d.kind !== 'podcast');
  const podcasts = all.filter((d) => d.kind === 'podcast');
  const readings = content.readings.filter((r) => r.placeId === placeId);
  const progress = useStored(() => store.allProgress(), [placeId]);
  if (!place) return <main class="screen"><p>Bulunamadı.</p><a href="#/">Ana ekran</a></main>;
  const stepsDone = (id: string) => {
    const p = progress?.find((x) => x.dialogId === id);
    return p ? STEPS.filter((s) => p.done[s]).length : 0;
  };
  return (
    <main class="screen">
      <a class="back" href="#/">‹ Ana ekran</a>
      <h1>{`${place.icon} ${place.titleTr}`}</h1>
      {all.length === 0 && readings.length === 0 && <p class="muted">Bu mekân için diyaloglar yakında.</p>}
      {(podcasts.length > 0 || readings.length > 0) && dialogs.length > 0 && <h2>Diyaloglar</h2>}
      {dialogs.map((d) => (
        <a class="card dialog-link" href={toHash({ name: 'dialog', dialogId: d.id, step: 'read' })} key={d.id}>
          <span class="title">{d.titleTr}</span>
          <span class="row">
            <span class="badge">{d.level}</span>
            <span class="muted">{`${stepsDone(d.id)}/4`}</span>
          </span>
        </a>
      ))}
      {podcasts.length > 0 && <h2>🎧 Podcast</h2>}
      {podcasts.map((d) => (
        <a class="card dialog-link" href={toHash({ name: 'podcast', dialogId: d.id })} key={d.id}>
          <span class="title">{d.titleTr}</span>
          <span class="row"><span class="badge">{d.level}</span><span class="muted">{progress?.find((x) => x.dialogId === d.id)?.done.listen ? '✓' : `${d.lines.length} satır`}</span></span>
        </a>
      ))}
      {readings.length > 0 && <h2>📖 Okuma</h2>}
      {readings.map((r) => (
        <a class="card dialog-link" href={toHash({ name: 'reading', readingId: r.id })} key={r.id}>
          <span class="title">{r.titleTr}<br /><span class="muted" lang="en">{r.titleEn}</span></span>
          <span class="row"><span class="badge">{r.level}</span><span class="muted">{progress?.find((x) => x.dialogId === r.id)?.done.read ? '✓' : ''}</span></span>
        </a>
      ))}
    </main>
  );
}
