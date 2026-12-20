import { useApp } from './AppContext';

function isIos(ua: string) {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}

/** On iPhone in Safari, explains how to add the app to the home screen (needed to keep data and work offline). */
export function InstallGuide() {
  const { settings, setSettings } = useApp();
  if (settings.installGuideDismissed || isStandalone() || !isIos(navigator.userAgent)) return null;
  return (
    <aside class="card install">
      <strong>Uygulamayı ana ekrana ekleyin</strong>
      <p>Metroda internetsiz çalışması ve ilerlemenizin silinmemesi için:</p>
      <ol>
        <li>Safari'nin altındaki <span class="kbd" aria-label="Paylaş">⬆︎ Paylaş</span> düğmesine dokunun.</li>
        <li>Listeden <strong>Ana Ekrana Ekle</strong>'yi seçin.</li>
        <li>Uygulamayı bundan sonra ana ekrandaki simgeden açın.</li>
      </ol>
      <button onClick={() => setSettings({ ...settings, installGuideDismissed: true })}>Anladım</button>
    </aside>
  );
}
