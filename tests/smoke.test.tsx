import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { App } from '../src/app/App';

describe('App', () => {
  it('shows the app name', () => {
    render(<App />);
    expect(screen.getByText('Gündelik İngilizce')).toBeInTheDocument();
  });
});
