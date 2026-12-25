// Takes a new version without interrupting: once the app is in use, the reload waits for a change of screen or a return to the app.
let waiting = false;
let touched = false;
const reload = () => { if (waiting) location.reload(); };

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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    reload();
    reg?.update().catch(() => {});
  });
}
