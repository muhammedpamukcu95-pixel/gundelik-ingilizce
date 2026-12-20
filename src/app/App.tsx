import { useEffect, useState } from 'preact/hooks';
import { loadContent } from '../content';
import { openStore, type Settings, type Store } from '../storage/db';
import { AppProvider } from './AppContext';
import { getRecognizer } from './recognizer';
import { requestPersistence } from './persist';
import { useRoute, type Route } from './router';
import { Home } from '../screens/Home';
import { Place } from '../screens/Place';
import { DeviceCheck } from '../screens/DeviceCheck';
import { DialogScreen } from '../screens/dialog/DialogScreen';
import { Review } from '../screens/Review';
import { Glossary } from '../screens/Glossary';
import { Settings as SettingsScreen } from '../screens/Settings';
import { About } from '../screens/About';
import { PodcastScreen } from '../screens/PodcastScreen';
import { ReadingScreen } from '../screens/ReadingScreen';

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home': return <Home />;
    case 'place': return <Place placeId={route.placeId} />;
    case 'dialog': return <DialogScreen dialogId={route.dialogId} step={route.step} />;
    case 'podcast': return <PodcastScreen dialogId={route.dialogId} />;
    case 'reading': return <ReadingScreen readingId={route.readingId} />;
    case 'review': return <Review />;
    case 'glossary': return <Glossary />;
    case 'settings': return <SettingsScreen />;
    case 'about': return <About />;
    case 'device-check': return <main><a class="back screen" href="#/settings">‹ Ayarlar</a><DeviceCheck recognizer={getRecognizer()} /></main>;
  }
}

export function App() {
  const route = useRoute();
  const [ready, setReady] = useState<{ store: Store; settings: Settings } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    requestPersistence();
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
