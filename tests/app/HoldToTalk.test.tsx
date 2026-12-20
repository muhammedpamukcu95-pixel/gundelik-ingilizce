import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

const stop = vi.fn(() => Promise.resolve(new Blob(['x'])));
const startRecording = vi.fn(() => Promise.resolve({ stop }));
vi.mock('../../src/speech/recorder', async (orig) => ({
  ...(await orig<typeof import('../../src/speech/recorder')>()),
  startRecording: () => startRecording(),
}));

import { HoldToTalk } from '../../src/app/HoldToTalk';
import { MicError } from '../../src/speech/recorder';

describe('HoldToTalk', () => {
  it('records while held and hands over the recording on release', async () => {
    const onRecorded = vi.fn();
    render(<HoldToTalk onRecorded={onRecorded} />);
    const btn = screen.getByRole('button', { name: /Basılı tut ve söyle/ });
    fireEvent.pointerDown(btn);
    await waitFor(() => expect(startRecording).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: /Dinliyorum/ })).toBeInTheDocument());
    fireEvent.pointerUp(btn);
    await waitFor(() => expect(onRecorded).toHaveBeenCalledWith(expect.any(Blob)));
  });

  it('reports a refused microphone', async () => {
    startRecording.mockImplementationOnce(() => Promise.reject(new MicError('denied')));
    const onError = vi.fn();
    render(<HoldToTalk onRecorded={() => {}} onError={onError} />);
    fireEvent.pointerDown(screen.getByRole('button'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ reason: 'denied' })));
  });
});
