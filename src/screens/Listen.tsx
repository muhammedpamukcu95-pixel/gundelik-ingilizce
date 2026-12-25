import { useApp, useStored } from '../app/AppContext';
import { toHash } from '../app/router';

export function Listen() {
  const { content, store } = useApp();
  const progress = useStored(() => store.allProgress());
  const done = new Set((progress ?? []).filter((p) => p.done.listen).map((p) => p.dialogId));
  return (
    <main class="screen">
      <h1>Dinle</h1>
      <p class="muted">İki kişilik podcast bölümleri, B2–C1.</p>
      <nav class="places">
        {content.dialogs.filter((d) => d.kind === 'podcast').map((d) => (
          <a class="card" href={toHash({ name: 'podcast', dialogId: d.id })} key={d.id}>
            <span class="title">{d.titleTr}</span>
            {done.has(d.id) && <span class="ok">Dinlendi</span>}
            <span class="badge">{d.level}</span>
          </a>
        ))}
      </nav>
    </main>
  );
}
