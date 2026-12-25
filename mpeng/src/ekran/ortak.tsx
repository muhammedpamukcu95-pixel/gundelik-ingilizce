import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { onChange, save, state, type State } from '../depo';
import type { Step } from '../plan';
import { localDay } from '../gun';

export const today = () => localDay(new Date());

export function useStore(): State {
  const [, bump] = useState(0);
  useEffect(() => onChange(() => bump((n) => n + 1)), []);
  return state;
}

/** Starts a run of cards and questions; it is stored, so it can be left and taken up again. */
export async function start(steps: Step[], title: string, back: string) {
  if (!steps.length) return;
  await save('session', { steps, at: 0, good: 0, title, back });
  location.hash = '#/calis';
}

export function Bar() {
  return (
    <div class="bar">
      <span class="bold">MPenG</span>
      <a class="icon" href="#/ayarlar" aria-label="Ayarlar">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
      </a>
    </div>
  );
}

export function Nav({ side }: { side: 'yds' | 'gunluk' }) {
  return (
    <nav aria-label="Ana menü">
      <a href="#/" aria-current={side === 'yds' ? 'page' : undefined}>YDS</a>
      <a class="sun" href="#/gunluk" aria-current={side === 'gunluk' ? 'page' : undefined}>Günlük</a>
    </nav>
  );
}

/** A room inside one side: title, way back, content, the two tabs. */
export function Room({ side, title, children }: { side: 'yds' | 'gunluk'; title: string; children: ComponentChildren }) {
  return (
    <main class="page">
      <div class={`head ${side === 'yds' ? 'blue' : 'yellow'}`}>
        <div class="bar"><a class="semi" href={side === 'yds' ? '#/' : '#/gunluk'}>Geri</a></div>
        <h1>{title}</h1>
      </div>
      <div class="body stack">{children}</div>
      <Nav side={side} />
    </main>
  );
}
