import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/speech/tts', () => ({
  isTtsAvailable: () => true,
  getVoices: () => Promise.resolve([
    { name: 'Samantha', lang: 'en-US', localService: true },
    { name: 'Daniel', lang: 'en-GB', localService: true },
    { name: 'Yelda', lang: 'tr-TR', localService: true },
  ]),
  pickVoices: (v: any[]) => ({ A: v[0], B: v[1] }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import { DeviceCheck } from '../../src/screens/DeviceCheck';
import * as tts from '../../src/speech/tts';
import { SpeechRecognizer } from '../../src/speech/stt';

const fakeRecognizer = () => new SpeechRecognizer(() => ({ postMessage() {}, terminate() {} }) as unknown as Worker);

describe('DeviceCheck', () => {
  it('lists the checks', async () => {
    render(<DeviceCheck recognizer={fakeRecognizer()} />);
    expect(screen.getByText('Çevrimdışı hazır')).toBeInTheDocument();
    expect(screen.getByText('Ana ekrandan açıldı')).toBeInTheDocument();
    expect(screen.getByText('Mikrofon')).toBeInTheDocument();
    expect(screen.getByText('Konuşma modeli (tiny)')).toBeInTheDocument();
    expect(screen.getByText('Konuşma modeli (base)')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('İngilizce sesler: 2')).toBeInTheDocument());
  });

  it('reads a sample sentence aloud', async () => {
    render(<DeviceCheck recognizer={fakeRecognizer()} />);
    await waitFor(() => screen.getByText('İngilizce sesler: 2'));
    fireEvent.click(screen.getByRole('button', { name: 'Sesli oku' }));
    expect(tts.speak).toHaveBeenCalled();
  });
});
