import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/speech/tts', () => ({
  isTtsAvailable: () => true,
  getVoices: () => Promise.resolve([]),
  pickVoices: () => ({ A: null, B: null }),
  speak: vi.fn(() => Promise.resolve()),
  cancelSpeech: vi.fn(),
}));

import { DialogScreen } from '../../../src/screens/dialog/DialogScreen';
import { loadContent } from '../../../src/content';
import { blanksOf } from '../../../src/practice/blanks';
import { renderWithApp, testStore } from '../../helpers';
import { localDay } from '../../../src/progress/day';

const answers = blanksOf(loadContent().dialogs.find((d) => d.id === 'cafe-01')!).map((b) => b.answer);

describe('Complete step', () => {
  it('runs a choice round then a typing round and saves mistakes for review', async () => {
    const store = await testStore();
    await store.putCard({ phraseId: 'in-a-sec', box: 3, due: '2999-01-01' });
    await renderWithApp(<DialogScreen dialogId="cafe-01" step="complete" />, { store });

    // Round 1: first answer wrong, the rest right.
    expect(screen.getByText(`1/${answers.length}`)).toBeInTheDocument();
    const wrong = screen.getAllByRole('button', { name: /.+/ }).find((b) => b.classList.contains('option') && b.textContent !== answers[0])!;
    fireEvent.click(wrong);
    expect(await screen.findByText(`Doğrusu: ${answers[0]}`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Devam' }));
    for (let i = 1; i < answers.length; i++) {
      fireEvent.click(await screen.findByRole('button', { name: answers[i] }));
      fireEvent.click(await screen.findByRole('button', { name: 'Devam' }));
    }

    // Round 2: typing. Last one ("in a sec") wrong, one with a typo.
    expect(await screen.findByText('2. tur: Yazarak doldurun')).toBeInTheDocument();
    for (let i = 0; i < answers.length; i++) {
      const typed = i === answers.length - 1 ? 'later' : i === 1 ? answers[i].replace('get', 'gett') : answers[i];
      fireEvent.input(screen.getByRole('textbox'), { target: { value: typed } });
      fireEvent.click(screen.getByRole('button', { name: 'Kontrol et' }));
      if (i === 1) expect(await screen.findByText(`Neredeyse: ${answers[1]}`)).toBeInTheDocument();
      if (i === answers.length - 1) expect(await screen.findByText(`Yanlış: ${answers[i]}`)).toBeInTheDocument();
      fireEvent.click(await screen.findByRole('button', { name: 'Devam' }));
    }

    await waitFor(async () => expect((await store.getProgress('cafe-01')).done.complete).toBe(true));
    const cards = await store.getCards();
    const today = localDay(new Date());
    expect(cards.find((c) => c.phraseId === 'what-can-i-get-you')).toEqual({ phraseId: 'what-can-i-get-you', box: 1, due: today });
    // Existing card goes back to box 1, due tomorrow.
    expect(cards.find((c) => c.phraseId === 'in-a-sec')?.box).toBe(1);
    expect(cards.find((c) => c.phraseId === 'can-i-get')).toBeUndefined();
  });
});
