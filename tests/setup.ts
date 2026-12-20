import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/preact';
import { afterEach } from 'vitest';

afterEach(() => cleanup());

// jsdom has no usable object URLs.
(URL as any).createObjectURL = () => 'blob:test';
(URL as any).revokeObjectURL = () => {};
