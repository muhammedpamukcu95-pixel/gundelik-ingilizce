import { useEffect, useState } from 'preact/hooks';
import { loadContent } from '../content';
import { openStore, type Settings, type Store } from '../storage/db';
import { AppProvider } from './AppContext';
import { getRecognizer } from './recognizer';
import { useRoute, type Route } from './router';
import { Home } from '../screens/Home';
import { Place } from '../screens/Place';
import { DeviceCheck } from '../screens/DeviceCheck';
import { DialogScreen } from '../screens/dialog/DialogScreen';

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home': return <Home />;
    case 'place': return <Place placeId={route.placeId} />;
    case 'dialog': return <DialogScreen dialogId={route.dialogId} step={route.step} />;
    case 'device-check': return <main><a class="back screen" href="#/settings">‹ Ayarlar</a><DeviceCheck recognizer={getRecognizer()} /></main>;
    default: return <Home />;
  }
}

export function App() {
  const route = useRoute();
  const [ready, setReady] = useState<{ store: Store; settings: Settings } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    openStore()
      .then(async (store) => setReady({ store, settings: await store.getSettings() }))
      .catch(() => setError('Veriler açılamadı. Gizli sekmede ya da depolama kapalıyken uygulama ilerlemenizi kaydedemez.'));
  }, []);

  if (!ready) {
    return (
      <main class="screen">
        <h1>Gündelik İngilizce</h1>
        <p class={error ? 'bad' : 'muted'}>{error || 'Yükleniyor…'}</p>
      </main>
    );
  }
  return (
    <AppProvider store={ready.store} content={loadContent()} initialSettings={ready.settings} recognizer={getRecognizer()}>
      <Screen route={route} />
    </AppProvider>
  );
}
