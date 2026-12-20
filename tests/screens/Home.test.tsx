import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { Home } from '../../src/screens/Home';
import { Place } from '../../src/screens/Place';
import { renderWithApp, testStore } from '../helpers';
import { localDay } from '../../src/progress/day';
import { useApp } from '../../src/app/AppContext';

describe('Home', () => {
  it('shows the ten places in order', async () => {
    await renderWithApp(<Home />);
    const titles = (await screen.findAllByRole('link')).map((a) => a.textContent ?? '');
    const placeLinks = titles.filter((t) => /Kafe|Yol tarifi|Otobüs|İşyeri|Havaalanı|Seyahat|Alışveriş|Telefon|Eczane|Sosyal/.test(t));
    expect(placeLinks).toHaveLength(10);
    expect(placeLinks[0]).toMatch(/Kafe ve restoran/);
    expect(placeLinks[9]).toMatch(/Sosyal ortam/);
  });

  it('counts fully finished dialogs, the streak and cards due', async () => {
    const store = await testStore();
    for (const s of ['read', 'listen', 'complete', 'roleplay'] as const) await store.markStep('cafe-01', s);
    await store.putStreak({ current: 3, best: 3, lastDay: localDay(new Date()) });
    const today = localDay(new Date());
    await store.putCard({ phraseId: 'in-a-sec', box: 1, due: today });
    await store.putCard({ phraseId: 'no-problem', box: 1, due: today });
    await store.putCard({ phraseId: 'thats-it', box: 2, due: '2999-01-01' });
    await renderWithApp(<Home />, { store });
    await waitFor(() => expect(screen.getByText(/🔥 3 gün/)).toBeInTheDocument());
    expect(screen.getByRole('link', { name: /Kafe ve restoran/ })).toHaveTextContent(/1\/\d+/);
    expect(screen.getByRole('link', { name: /Tekrar: 2 kalıp/ })).toBeInTheDocument();
  });

  it('has no review link when nothing is due', async () => {
    await renderWithApp(<Home />);
    await waitFor(() => expect(screen.getByText('Tekrar: 0 kalıp')).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: /Tekrar/ })).toBeNull();
  });
});

describe('Place', () => {
  it('lists the place’s dialogs with level and steps done', async () => {
    const store = await testStore();
    await store.markStep('cafe-01', 'read');
    await store.markStep('cafe-01', 'listen');
    await renderWithApp(<Place placeId="cafe" />, { store });
    const link = await screen.findByRole('link', { name: /Götürmek için kahve/ });
    expect(link).toHaveTextContent('A2');
    await waitFor(() => expect(link).toHaveTextContent('2/4'));
  });
});

describe('completeStep', () => {
  it('saves the step and counts today in the streak', async () => {
    const store = await testStore();
    let api: ReturnType<typeof useApp> | null = null;
    const Grab = () => { api = useApp(); return null; };
    await renderWithApp(<Grab />, { store });
    await api!.completeStep('cafe-01', 'read');
    expect((await store.getProgress('cafe-01')).done.read).toBe(true);
    expect((await store.getStreak()).current).toBe(1);
  });
});
