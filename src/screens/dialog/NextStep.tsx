import { toHash } from '../../app/router';
import type { StepName } from '../../storage/db';

const LABEL: Record<StepName, string> = { read: 'Oku', listen: 'Dinle', complete: 'Tamamla', roleplay: 'Rol yap' };

/** Shown after a step is finished: link to the next one (or back to the place). */
export function NextStep({ dialogId, step, placeId }: { dialogId: string; step: StepName | null; placeId?: string }) {
  return (
    <div class="card done-box">
      <p class="ok">Tamamlandı ✓</p>
      {step ? (
        <a class="button primary block" href={toHash({ name: 'dialog', dialogId, step })}>{`Sonraki: ${LABEL[step]} ›`}</a>
      ) : (
        <a class="button primary block" href={toHash({ name: 'place', placeId: placeId ?? '' })}>Diyaloglara dön ›</a>
      )}
    </div>
  );
}
