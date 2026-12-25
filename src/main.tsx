import { render } from 'preact';
import { App } from './app/App';
import { startUpdates } from './app/update';
import './app/styles.css';

startUpdates();
render(<App />, document.getElementById('app')!);
