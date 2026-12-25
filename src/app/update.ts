// Takes a new version without interrupting the user. A reload in the middle of choosing a file would
// silently drop the file, so once the app is in use the reload waits for a change of screen or a return to the app.

let busy = 0;
let waiting = false;
let touched = false;

const reload = () => { if (waiting && !busy) location.reload(); };

/** Call before work that a reload would lose; call the returned function when it is over. */
export function holdUpdate(): () => void {
  busy++;
  let done = false;
  return () => { if (!done) { done = true; busy--; } };
}

export async function startUpdates(): Promise<void> {
  const sw = navigator.serviceWorker;
  if (!sw || !import.meta.env.PROD) return;
  let controlled = !!sw.controller; // the very first install is not an update
  addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
  addEventListener('hashchange', reload);
  sw.addEventListener('controllerchange', () => {
    if (!controlled) { controlled = true; return; }
    waiting = true;
    if (!touched) reload();
  });
  const reg = await sw.register('./sw.js', { scope: './' }).catch(() => null);
  // An app on the home screen can stay open for days, so it also looks for a new version when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    reload();
    reg?.update().catch(() => {});
  });
}
