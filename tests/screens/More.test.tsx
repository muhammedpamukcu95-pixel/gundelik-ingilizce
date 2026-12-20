import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/speech/tts', () => ({
  isTtsAvailable: () => true,
  getVoices: () => Promise.resolve([]),
  pickVoices: () => ({ A: null, B: null }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import { Review } from '../../src/screens/Review';
import { Glossary } from '../../src/screens/Glossary';
import { Settings } from '../../src/screens/Settings';
import { About } from '../../src/screens/About';
import { DEFAULT_SETTINGS } from '../../src/storage/db';
import { localDay } from '../../src/progress/day';
import { renderWithApp, testStore } from '../helpers';
import { loadContent } from '../../src/content';

const today = () => localDay(new Date());

describe('Review', () => {
  it('shows the meaning, reveals the phrase and moves the card on', async () => {
    const store = await testStore();
    await store.putCard({ phraseId: 'in-a-sec', box: 1, due: today() });
    await renderWithApp(<Review />, { store });
    expect(await screen.findByText('Birazdan / hemen')).toBeInTheDocument();
    expect(screen.queryByText('in a sec')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Göster' }));
    expect(screen.getByText('in a sec')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bildim' }));
    expect(await screen.findByText('Bugünlük bitti!')).toBeInTheDocument();
    expect((await store.getCards())[0].box).toBe(2);
    await waitFor(async () => expect((await store.getStreak()).current).toBe(1));
  });

  it('sends a missed card back to box 1', async () => {
    const store = await testStore();
    await store.putCard({ phraseId: 'in-a-sec', box: 3, due: today() });
    await renderWithApp(<Review />, { store });
    fireEvent.click(await screen.findByRole('button', { name: 'Göster' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bilemedim' }));
    await screen.findByText('Bugünlük bitti!');
    expect((await store.getCards())[0].box).toBe(1);
  });

  it('says when nothing is due', async () => {
    await renderWithApp(<Review />);
    expect(await screen.findByText('Bugün tekrar edilecek kalıp yok.')).toBeInTheDocument();
  });
});

describe('Glossary', () => {
  it('searches in English and Turkish, case-insensitively', async () => {
    await renderWithApp(<Glossary />);
    fireEvent.input(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'SEC' } });
    expect(screen.getByRole('button', { name: /in a sec/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /No problem/ })).toBeNull();
    fireEvent.input(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'hesap' } });
    expect(screen.queryByRole('button', { name: /in a sec/ })).toBeNull();
  });

  it('filters by kind', async () => {
    await renderWithApp(<Glossary />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Tür' }), { target: { value: 'slang' } });
    const items = screen.getAllByRole('button', { name: /./ }).filter((b) => b.classList.contains('gloss-item'));
    const slang = loadContent().phrases.filter((p) => p.kind === 'slang');
    expect(items).toHaveLength(slang.length);
    expect(items.some((b) => b.textContent?.includes('in a sec'))).toBe(true);
    expect(items.some((b) => b.textContent?.includes('No problem'))).toBe(false);
  });

  it('puts hard phrases first', async () => {
    const store = await testStore();
    await store.putCard({ phraseId: 'thats-it', box: 1, due: today() });
    await renderWithApp(<Glossary />, { store });
    await waitFor(() => {
      const first = screen.getAllByRole('button').find((b) => b.classList.contains('gloss-item'))!;
      expect(first).toHaveTextContent("That's it");
      expect(first).toHaveTextContent('zor');
    });
  });
});

describe('Settings', () => {
  afterEach(() => vi.restoreAllMocks());

  it('saves the accent and speed', async () => {
    const { store } = await renderWithApp(<Settings />);
    fireEvent.click(screen.getByRole('radio', { name: /İngiliz/ }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Konuşma hızı' }), { target: { value: '0.75' } });
    await waitFor(async () => expect(await store.getSettings()).toMatchObject({ accent: 'en-GB', rate: 0.75 }));
  });

  it('exports progress as a dated file', async () => {
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
    await renderWithApp(<Settings />);
    fireEvent.click(screen.getByRole('button', { name: 'İlerlemeyi dışa aktar' }));
    await waitFor(() => expect(names).toEqual([`gundelik-ingilizce-yedek-${today()}.json`]));
  });

  it('explains a rejected import', async () => {
    await renderWithApp(<Settings />);
    const file = new File([JSON.stringify({ app: 'baska', version: 1 })], 'x.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('İçe aktar'), { target: { files: [file] } });
    expect(await screen.findByText('Bu dosya bu uygulamaya ait değil.')).toBeInTheDocument();
  });

  it('deletes the speech model', async () => {
    const del = vi.fn(() => Promise.resolve(true));
    (globalThis as any).caches = { delete: del };
    const store = await testStore();
    await store.putSettings({ ...DEFAULT_SETTINGS, sttModelReady: 'base' });
    const recognizer = { unload: vi.fn(), state: 'ready', size: 'base' } as any;
    await renderWithApp(<Settings />, { store, recognizer });
    fireEvent.click(screen.getByRole('button', { name: 'Modeli sil' }));
    await waitFor(async () => expect((await store.getSettings()).sttModelReady).toBeNull());
    expect(recognizer.unload).toHaveBeenCalled();
    expect(del).toHaveBeenCalledWith('transformers-cache');
    delete (globalThis as any).caches;
  });

  it('links to the device check and about pages', async () => {
    await renderWithApp(<Settings />);
    expect(screen.getByRole('link', { name: 'Cihaz testi' })).toHaveAttribute('href', '#/device-check');
    expect(screen.getByRole('link', { name: 'Hakkında ve lisanslar' })).toHaveAttribute('href', '#/about');
  });
});

describe('About', () => {
  it('states the privacy promise and licenses', async () => {
    await renderWithApp(<About />);
    expect(screen.getByText(/Bu uygulama hiçbir veri toplamaz/)).toBeInTheDocument();
    expect(screen.getAllByText(/MIT/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/CC BY 4\.0/).length).toBeGreaterThan(0);
  });
});
