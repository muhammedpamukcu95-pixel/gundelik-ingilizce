import { render } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { AppProvider } from '../src/app/AppContext';
import { loadContent } from '../src/content';
import type { ContentBundle } from '../src/content/types';
import { openStore, type Store } from '../src/storage/db';
import { SpeechRecognizer } from '../src/speech/stt';

let n = 0;
export async function testStore(): Promise<Store> {
  return openStore(`ui-test-${n++}-${Math.random()}`);
}

export const fakeRecognizer = () =>
  new SpeechRecognizer(() => ({ postMessage() {}, terminate() {} }) as unknown as Worker);

export async function renderWithApp(
  ui: ComponentChildren,
  opts: { store?: Store; content?: ContentBundle; recognizer?: SpeechRecognizer } = {},
) {
  const store = opts.store ?? (await testStore());
  const settings = await store.getSettings();
  const utils = render(
    <AppProvider store={store} content={opts.content ?? loadContent()} initialSettings={settings} recognizer={opts.recognizer ?? fakeRecognizer()}>
      {ui}
    </AppProvider>,
  );
  return { ...utils, store };
}
