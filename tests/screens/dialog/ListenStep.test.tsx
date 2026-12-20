import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ttsState = { available: true };
vi.mock('../../../src/speech/tts', () => ({
  isTtsAvailable: () => ttsState.available,
  getVoices: () => Promise.resolve(ttsState.available ? [{ name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Alex', lang: 'en-US', localService: true }] : []),
  pickVoices: (v: any[]) => ({ A: v[0] ?? null, B: v[1] ?? v[0] ?? null }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import * as tts from '../../../src/speech/tts';
import { DialogScreen } from '../../../src/screens/dialog/DialogScreen';
import { renderWithApp } from '../../helpers';

beforeEach(() => {
  ttsState.available = true;
  vi.mocked(tts.speak).mockClear();
});

describe('Listen step', () => {
  it('plays all lines in order with each speaker’s voice at the chosen speed', async () => {
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    fireEvent.click(screen.getByRole('button', { name: '0.75×' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Baştan oynat/ })).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: /Baştan oynat/ }));
    await waitFor(() => expect(tts.speak).toHaveBeenCalledTimes(9));
    const calls = vi.mocked(tts.speak).mock.calls;
    expect(calls[0][0]).toBe('Hi there! What can I get you?');
    expect((calls[0][1].voice as any).name).toBe('Samantha');
    expect((calls[1][1].voice as any).name).toBe('Alex');
    expect(calls.every((c) => c[1].rate === 0.75)).toBe(true);
  });

  it('stops playback', async () => {
    vi.mocked(tts.speak).mockImplementation(() => new Promise(() => {}));
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Baştan oynat/ })).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: /Baştan oynat/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Durdur/ }));
    expect(tts.cancelSpeech).toHaveBeenCalled();
    vi.mocked(tts.speak).mockImplementation(() => Promise.resolve());
  });

  it('can hide the phrases or the whole text', async () => {
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    expect(screen.getByText(/in a sec/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Kalıplar gizli' }));
    expect(screen.queryByText(/in a sec/)).toBeNull();
    expect(screen.getAllByText('____').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Gizli' }));
    expect(screen.queryByText(/It'll be ready/)).toBeNull();
  });

  it('marks the step done after the questions', async () => {
    const { store } = await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    fireEvent.click(screen.getByRole('button', { name: 'Yanında götürecek' }));
    fireEvent.click(screen.getByRole('button', { name: 'Normal süt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Birazdan' }));
    await waitFor(() => expect(screen.getByText('3 sorudan 2 doğru')).toBeInTheDocument());
    await waitFor(async () => expect((await store.getProgress('cafe-01')).done.listen).toBe(true));
  });

  it('warns when there is no English voice but keeps the questions', async () => {
    ttsState.available = false;
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    await waitFor(() => expect(screen.getByText(/Bu cihazda İngilizce ses bulunamadı/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Baştan oynat/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Birazdan' })).toBeEnabled();
  });
});

describe('Listen quiz options', () => {
  it('are shuffled so the right answer is not always in the same place', async () => {
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0);
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="listen" />);
    const firstCard = screen.getByText('Deniz kahvesini nerede içecek?').closest('.card')!;
    const shown = [...firstCard.querySelectorAll('button.option')].map((b) => b.textContent);
    expect(shown).toEqual(['Yanında götürecek', 'Eve sipariş verdi', 'Kafede oturup']);
    rnd.mockRestore();
  });
});
