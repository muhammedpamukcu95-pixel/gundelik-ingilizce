import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/speech/tts', () => ({
  unlockSpeech: vi.fn(),
  isTtsAvailable: () => true,
  isNovelty: () => false,
  getVoices: () => Promise.resolve([{ name: 'Samantha', voiceURI: 's', lang: 'en-US', localService: true }, { name: 'Alex', voiceURI: 'a', lang: 'en-US', localService: true }]),
  pickVoices: (v: any[]) => ({ A: v[0] ?? null, B: v[1] ?? null }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import * as tts from '../../src/speech/tts';
import { Practice } from '../../src/screens/Practice';
import { Place } from '../../src/screens/Place';
import { PodcastScreen } from '../../src/screens/PodcastScreen';
import { ReadingScreen } from '../../src/screens/ReadingScreen';
import { Review } from '../../src/screens/Review';
import { advancedContent } from '../fixtures';
import { renderWithApp, testStore } from '../helpers';
import { localDay } from '../../src/progress/day';

const content = advancedContent();

describe('Home and topic screens', () => {
  it('shows advanced topics in their own section', async () => {
    await renderWithApp(<Practice />, { content });
    expect(screen.getByRole('heading', { name: 'İleri seviye (B1–C1)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Deneme konusu/ })).toHaveTextContent('0/2');
  });

  it('lists dialogs, podcasts and readings of a topic', async () => {
    await renderWithApp(<Place placeId="fixture" />, { content });
    expect(screen.getByRole('heading', { name: '🎧 Podcast' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Maaş pazarlığı/ })).toHaveAttribute('href', '#/podcast/fixture-p1');
    expect(screen.getByRole('link', { name: /Dedektif/ })).toHaveAttribute('href', '#/reading/fixture-r1');
  });
});

describe('Podcast', () => {
  it('plays every line in order', async () => {
    vi.mocked(tts.speak).mockClear();
    await renderWithApp(<PodcastScreen dialogId="fixture-p1" />, { content });
    await waitFor(() => expect(screen.getByRole('button', { name: /Baştan oynat/ })).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: /Baştan oynat/ }));
    await waitFor(() => expect(tts.speak).toHaveBeenCalledTimes(30));
    expect(vi.mocked(tts.speak).mock.calls[0][0]).toBe('Welcome back, and in a sec we start.');
  });

  it('hides the transcript and explains phrases', async () => {
    await renderWithApp(<PodcastScreen dialogId="fixture-p1" />, { content });
    fireEvent.click(screen.getByRole('button', { name: 'in a sec' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Birazdan / hemen');
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Metni gizle' }));
    expect(screen.queryByText('Line number 2.')).toBeNull();
  });

  it('stops speaking when leaving the screen', async () => {
    const { unmount } = await renderWithApp(<PodcastScreen dialogId="fixture-p1" />, { content });
    vi.mocked(tts.cancelSpeech).mockClear();
    unmount();
    expect(tts.cancelSpeech).toHaveBeenCalled();
  });

  it('marks the episode done after the questions', async () => {
    const { store } = await renderWithApp(<PodcastScreen dialogId="fixture-p1" />, { content });
    fireEvent.click(screen.getByRole('button', { name: 'Maaş' }));
    fireEvent.click(screen.getByRole('button', { name: 'İki' }));
    await waitFor(async () => expect((await store.getProgress('fixture-p1')).done.listen).toBe(true));
  });
});

describe('Reading', () => {
  it('shows every-day, formal and technical meanings of a tapped word', async () => {
    await renderWithApp(<ReadingScreen readingId="fixture-r1" />, { content });
    expect(screen.getByText(/Arthur Conan Doyle/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'detective' })[0]);
    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveTextContent('Gündelik');
    expect(sheet).toHaveTextContent('dedektif');
    expect(sheet).toHaveTextContent('Resmî');
    expect(sheet).toHaveTextContent('soruşturmacı');
    expect(sheet).toHaveTextContent('Teknik');
    expect(sheet).toHaveTextContent('Hukuk: polis müfettişi');
  });

  it('finds inflected forms, grammar words and names', async () => {
    await renderWithApp(<ReadingScreen readingId="fixture-r1" />, { content });
    fireEvent.click(screen.getByRole('button', { name: 'runs' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('koşmak');
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    fireEvent.click(screen.getByRole('button', { name: 'was' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('idi');
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Holmes' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Özel isim');
  });

  it('adds words to the review list and marks the text read', async () => {
    const { store } = await renderWithApp(<ReadingScreen readingId="fixture-r1" />, { content });
    fireEvent.click(screen.getAllByRole('button', { name: 'detective' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar listeme ekle' }));
    await waitFor(async () => expect((await store.getCards()).map((c) => c.phraseId)).toEqual(['w:detective']));
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dedektif' }));
    fireEvent.click(screen.getByRole('button', { name: 'Koşuyor' }));
    fireEvent.click(screen.getByRole('button', { name: 'Okudum' }));
    await waitFor(async () => expect((await store.getProgress('fixture-r1')).done.read).toBe(true));
  });

  it('reviews word cards', async () => {
    const store = await testStore();
    await store.putCard({ phraseId: 'w:detective', box: 1, due: localDay(new Date()) });
    await renderWithApp(<Review />, { store, content });
    expect(await screen.findByText('dedektif')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Göster' }));
    expect(screen.getByRole('heading', { name: 'detective' })).toBeInTheDocument();
  });
});
