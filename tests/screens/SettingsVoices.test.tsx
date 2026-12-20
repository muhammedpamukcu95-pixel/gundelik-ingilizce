import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/speech/tts', async (orig) => ({
  ...(await orig<typeof import('../../src/speech/tts')>()),
  getVoices: () => Promise.resolve([
    { name: 'Samantha', voiceURI: 'com.apple.samantha', lang: 'en-US', localService: true },
    { name: 'Whisper', voiceURI: 'com.apple.whisper', lang: 'en-US', localService: true },
    { name: 'Daniel', voiceURI: 'com.apple.daniel', lang: 'en-GB', localService: true },
    { name: 'Yelda', voiceURI: 'com.apple.yelda', lang: 'tr-TR', localService: true },
  ]),
  speak: vi.fn(() => Promise.resolve()),
  isTtsAvailable: () => true,
}));

import * as tts from '../../src/speech/tts';
import { Settings } from '../../src/screens/Settings';
import { renderWithApp } from '../helpers';

describe('Settings voices', () => {
  it('lets the user choose and try each speaker’s voice, without novelty voices', async () => {
    const { store } = await renderWithApp(<Settings />);
    const selectB = await screen.findByRole('combobox', { name: 'Sen (B) sesi' });
    const options = [...selectB.querySelectorAll('option')].map((o) => o.textContent);
    expect(options).toEqual(['Otomatik', 'Samantha (en-US)', 'Daniel (en-GB)']);
    fireEvent.change(selectB, { target: { value: 'com.apple.daniel' } });
    await waitFor(async () => expect((await store.getSettings()).voiceB).toBe('com.apple.daniel'));
    fireEvent.click(screen.getByRole('button', { name: 'Sen (B) sesini dene' }));
    await waitFor(() => expect(tts.speak).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ voice: expect.objectContaining({ name: 'Daniel' }) })));
  });
});
