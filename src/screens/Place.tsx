import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';
import { STEPS } from '../storage/db';

export function Place({ placeId }: { placeId: string }) {
  const { content, store } = useApp();
  const place = content.places.find((p) => p.id === placeId);
  const dialogs = content.dialogs.filter((d) => d.placeId === placeId);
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
      {dialogs.length === 0 && <p class="muted">Bu mekân için diyaloglar yakında.</p>}
      {dialogs.map((d) => (
        <a class="card dialog-link" href={toHash({ name: 'dialog', dialogId: d.id, step: 'read' })} key={d.id}>
          <span class="title">{d.titleTr}</span>
          <span class="row">
            <span class="badge">{d.level}</span>
            <span class="muted">{`${stepsDone(d.id)}/4`}</span>
          </span>
        </a>
      ))}
    </main>
  );
}
