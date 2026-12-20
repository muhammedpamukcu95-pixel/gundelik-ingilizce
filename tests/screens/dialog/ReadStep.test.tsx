import { fireEvent, screen, waitFor, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/speech/tts', () => ({
  isTtsAvailable: () => true,
  getVoices: () => Promise.resolve([{ name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Alex', lang: 'en-US', localService: true }]),
  pickVoices: (v: any[]) => ({ A: v[0], B: v[1] }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import * as tts from '../../../src/speech/tts';
import { DialogScreen } from '../../../src/screens/dialog/DialogScreen';
import { DEFAULT_SETTINGS } from '../../../src/storage/db';
import { renderWithApp, testStore } from '../../helpers';

describe('Read step', () => {
  it('opens the phrase explanation when a phrase is tapped', async () => {
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />);
    fireEvent.click(screen.getByRole('button', { name: 'in a sec' }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText('Birazdan / hemen')).toBeInTheDocument();
    expect(within(sheet).getByText('Argo')).toBeInTheDocument();
    expect(within(sheet).getByText('I’ll be there in a sec!'.replace('’', "'"))).toBeInTheDocument();
  });

  it('adds a phrase to the review list', async () => {
    const { store } = await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />);
    fireEvent.click(screen.getByRole('button', { name: 'in a sec' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar listeme ekle' }));
    await waitFor(() => expect(screen.getByText('Listede ✓')).toBeInTheDocument());
    expect((await store.getCards()).map((c) => c.phraseId)).toEqual(['in-a-sec']);
  });

  it('hides Turkish by default and shows it on request', async () => {
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />);
    expect(screen.queryByText('Merhaba! Ne alırsınız?')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Türkçesini göster' })[0]);
    expect(screen.getByText('Merhaba! Ne alırsınız?')).toBeInTheDocument();
  });

  it('shows Turkish when the setting says so', async () => {
    const store = await testStore();
    await store.putSettings({ ...DEFAULT_SETTINGS, showTr: true });
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />, { store });
    expect(screen.getByText('Merhaba! Ne alırsınız?')).toBeInTheDocument();
  });

  it('reads a line with that speaker’s voice', async () => {
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />);
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Satırı dinle' })[1]).not.toBeDisabled());
    fireEvent.click(screen.getAllByRole('button', { name: 'Satırı dinle' })[1]);
    await waitFor(() => expect(tts.speak).toHaveBeenCalledWith(
      'Hi. Can I get a medium latte, please?', expect.objectContaining({ voice: expect.objectContaining({ name: 'Alex' }) }),
    ));
  });

  it('marks the step done', async () => {
    const { store } = await renderWithApp(<DialogScreen dialogId="cafe-01" step="read" />);
    fireEvent.click(screen.getByRole('button', { name: 'Okudum' }));
    await waitFor(async () => expect((await store.getProgress('cafe-01')).done.read).toBe(true));
    await waitFor(() => expect(screen.getByRole('tab', { name: /Oku ✓/ })).toBeInTheDocument());
  });
});
