import { useEffect, useState } from 'preact/hooks';
import { STEPS, type StepName } from '../storage/db';

export type Route =
  | { name: 'home' }
  | { name: 'yds' }
  /** set: exam id, 'all' or 'mistakes'; type: question type or 'all'. */
  | { name: 'solve'; set: string; type: string }
  | { name: 'listen' }
  | { name: 'practice' }
  | { name: 'words' }
  | { name: 'readings' }
  | { name: 'place'; placeId: string }
  | { name: 'dialog'; dialogId: string; step: StepName }
  | { name: 'podcast'; dialogId: string }
  | { name: 'reading'; readingId: string }
  | { name: 'review' }
  | { name: 'glossary' }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'device-check' };

const SIMPLE = ['yds', 'listen', 'practice', 'words', 'readings', 'review', 'glossary', 'settings', 'about', 'device-check'] as const;

export function parseHash(h: string): Route {
  const parts = h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [head, a, b] = parts;
  if (head === 'place' && a) return { name: 'place', placeId: a };
  if (head === 'solve' && a) return { name: 'solve', set: a, type: b ?? 'all' };
  if (head === 'podcast' && a) return { name: 'podcast', dialogId: a };
  if (head === 'reading' && a) return { name: 'reading', readingId: a };
  if (head === 'dialog' && a) return { name: 'dialog', dialogId: a, step: STEPS.includes(b as StepName) ? (b as StepName) : 'read' };
  if ((SIMPLE as readonly string[]).includes(head)) return { name: head as (typeof SIMPLE)[number] };
  return { name: 'home' };
}

export function toHash(r: Route): string {
  switch (r.name) {
    case 'home': return '#/';
    case 'place': return `#/place/${encodeURIComponent(r.placeId)}`;
    case 'dialog': return `#/dialog/${encodeURIComponent(r.dialogId)}/${r.step}`;
    case 'solve': return `#/solve/${encodeURIComponent(r.set)}/${encodeURIComponent(r.type)}`;
    case 'podcast': return `#/podcast/${encodeURIComponent(r.dialogId)}`;
    case 'reading': return `#/reading/${encodeURIComponent(r.readingId)}`;
    default: return `#/${r.name}`;
  }
}

export function navigate(r: Route): void {
  location.hash = toHash(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(location.hash));
      window.scrollTo?.(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}
