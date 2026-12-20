import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallGuide } from '../../src/app/InstallGuide';
import { requestPersistence } from '../../src/app/persist';
import { renderWithApp } from '../helpers';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';

function setUA(ua: string, standalone: boolean) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
  (navigator as any).standalone = standalone;
  window.matchMedia = ((q: string) => ({ matches: standalone && q.includes('standalone'), media: q, addEventListener() {}, removeEventListener() {} })) as any;
}

afterEach(() => { vi.restoreAllMocks(); delete (navigator as any).standalone; });

describe('InstallGuide', () => {
  it('shows the steps in Safari on iPhone', async () => {
    setUA(IPHONE, false);
    await renderWithApp(<InstallGuide />);
    expect(screen.getByText(/Ana Ekrana Ekle/)).toBeInTheDocument();
  });

  it('stays hidden once dismissed', async () => {
    setUA(IPHONE, false);
    const { store, unmount } = await renderWithApp(<InstallGuide />);
    fireEvent.click(screen.getByRole('button', { name: 'Anladım' }));
    await waitFor(async () => expect((await store.getSettings()).installGuideDismissed).toBe(true));
    unmount();
    await renderWithApp(<InstallGuide />, { store });
    expect(screen.queryByText(/Ana Ekrana Ekle/)).toBeNull();
  });

  it('is not shown when opened from the home screen', async () => {
    setUA(IPHONE, true);
    await renderWithApp(<InstallGuide />);
    expect(screen.queryByText(/Ana Ekrana Ekle/)).toBeNull();
  });

  it('is not shown on desktop browsers', async () => {
    setUA('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', false);
    await renderWithApp(<InstallGuide />);
    expect(screen.queryByText(/Ana Ekrana Ekle/)).toBeNull();
  });
});

describe('requestPersistence', () => {
  it('asks the browser to keep data', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist } });
    await requestPersistence();
    expect(persist).toHaveBeenCalled();
  });
  it('does nothing when unsupported', async () => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined });
    await expect(requestPersistence()).resolves.toBe(false);
  });
});
