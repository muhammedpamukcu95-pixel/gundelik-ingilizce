import { render } from 'preact';
import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-600.css';
import '@fontsource/overpass/latin-800.css';
import '@fontsource/overpass/latin-ext-400.css';
import '@fontsource/overpass/latin-ext-600.css';
import '@fontsource/overpass/latin-ext-800.css';
import './stil.css';
import { App } from './App';
import { openStore } from './depo';
import { startUpdates } from './guncelle';

if (!import.meta.env.VITE_ONIZLEME) void startUpdates();
void openStore().then(() => render(<App />, document.getElementById('app')!));
