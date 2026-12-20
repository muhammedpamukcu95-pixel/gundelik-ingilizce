import { useApp, useStored } from '../../app/AppContext';
import { toHash } from '../../app/router';
import type { StepName } from '../../storage/db';
import { ReadStep } from './ReadStep';
import { ListenStep } from './ListenStep';
import { CompleteStep } from './CompleteStep';
import { RolePlayStep } from './RolePlayStep';

const TABS: [StepName, string][] = [['read', 'Oku'], ['listen', 'Dinle'], ['complete', 'Tamamla'], ['roleplay', 'Rol yap']];

export function DialogScreen({ dialogId, step }: { dialogId: string; step: StepName }) {
  const { content, store } = useApp();
  const dialog = content.dialogs.find((d) => d.id === dialogId);
  const progress = useStored(() => store.getProgress(dialogId), [dialogId]);
  if (!dialog) return <main class="screen"><p>Diyalog bulunamadı.</p><a href="#/">Ana ekran</a></main>;
  const place = content.places.find((p) => p.id === dialog.placeId);

  return (
    <main class="screen">
      <a class="back" href={toHash({ name: 'place', placeId: dialog.placeId })}>{`‹ ${place?.titleTr ?? 'Geri'}`}</a>
      <div class="spread">
        <h1>{dialog.titleTr}</h1>
        <span class="badge">{dialog.level}</span>
      </div>
      <nav class="tabs" role="tablist">
        {TABS.map(([s, label]) => (
          <a role="tab" aria-selected={s === step} class={s === step ? 'active' : ''} href={toHash({ name: 'dialog', dialogId, step: s })} key={s}>
            {progress?.done[s] ? `${label} ✓` : label}
          </a>
        ))}
      </nav>
      {step === 'read' && <ReadStep dialog={dialog} key={dialogId} />}
      {step === 'listen' && <ListenStep dialog={dialog} key={dialogId} />}
      {step === 'complete' && <CompleteStep dialog={dialog} key={dialogId} />}
      {step === 'roleplay' && <RolePlayStep dialog={dialog} key={dialogId} />}
    </main>
  );
}
