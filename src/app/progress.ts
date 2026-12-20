import type { ContentBundle } from '../content/types';
import { STEPS, type DialogProgress } from '../storage/db';

/** Items of a place and how many are finished (dialog: all 4 steps; podcast: listened; reading: read). */
export function placeProgress(content: ContentBundle, placeId: string, progress: DialogProgress[] | undefined) {
  const byId = new Map((progress ?? []).map((p) => [p.dialogId, p]));
  const dialogs = content.dialogs.filter((d) => d.placeId === placeId);
  const readings = content.readings.filter((r) => r.placeId === placeId);
  let done = 0;
  for (const d of dialogs) {
    const p = byId.get(d.id);
    if (p && (d.kind === 'podcast' ? p.done.listen : STEPS.every((s) => p.done[s]))) done++;
  }
  for (const r of readings) if (byId.get(r.id)?.done.read) done++;
  return { done, total: dialogs.length + readings.length };
}
