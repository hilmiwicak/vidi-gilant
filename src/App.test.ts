import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { stops } from './hunt/data/stops';
import { storageKey, storageVersion } from './hunt/persistence';
import { screens } from './hunt/state';

function memoryStorage(seed: string): Storage {
  const values = new Map<string, string>([[storageKey, seed]]);
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => void values.delete(key),
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

/** Render the Hunt restored to one screen, the same way a reload would. */
function renderAt(at: number, boxes = 4): string {
  vi.stubGlobal('window', { localStorage: memoryStorage(JSON.stringify({ version: storageVersion, at, boxes })) });
  return renderToStaticMarkup(createElement(App));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Boxes counter visibility', () => {
  it('appears on every screen from the Mission onward, but not in the Welcome or "Your mission"', () => {
    screens(stops).forEach((screen, at) => {
      const expected = screen.kind !== 'welcome' && !(screen.kind === 'mission' && screen.stage === 'your-mission');

      expect(renderAt(at).includes('aria-label="One box less"'), `${screen.kind} at ${at}`).toBe(expected);
    });
  });

  it('shows the final total and the counter from the same saved count', () => {
    const final = renderAt(screens(stops).length - 1, 7);

    expect(final).toContain('7 boxes');
    expect(final).toContain('aria-label="One box less"');
  });
});
