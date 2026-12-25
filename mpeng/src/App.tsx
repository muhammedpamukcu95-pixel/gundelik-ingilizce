import { useEffect, useState } from 'preact/hooks';
import { Yds, Words, Questions, Osym } from './ekran/Yds';
import { Work } from './ekran/Calis';
import { Daily, Patterns, PatternScreen, Dialogs, DialogScreen } from './ekran/Gunluk';
import { Settings } from './ekran/Ayarlar';

const parse = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);

export function App() {
  const [[page, arg], setRoute] = useState(parse);
  useEffect(() => {
    const go = () => { setRoute(parse()); scrollTo(0, 0); };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  switch (page) {
    case 'kelimeler': return <Words />;
    case 'sorular': return <Questions />;
    case 'osym': return <Osym />;
    case 'calis': return <Work />;
    case 'gunluk': return <Daily />;
    case 'kaliplar': return <Patterns />;
    case 'kalip': return <PatternScreen key={arg} id={arg} />;
    case 'diyaloglar': return <Dialogs />;
    case 'diyalog': return <DialogScreen key={arg} id={arg} />;
    case 'ayarlar': return <Settings />;
    default: return <Yds />;
  }
}
