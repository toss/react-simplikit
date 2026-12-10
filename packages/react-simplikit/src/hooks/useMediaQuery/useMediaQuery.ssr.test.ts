/**
 * @vitest-environment node
 */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useMediaQuery } from './useMediaQuery.ts';

function renderOnServer(options?: { defaultValue?: boolean }) {
  let value: boolean | undefined;

  function Component() {
    value = useMediaQuery('(max-width: 768px)', options);
    return null;
  }

  renderToString(createElement(Component));

  return value;
}

describe('useMediaQuery SSR environment', () => {
  it('returns false without touching window', () => {
    expect(typeof window).toBe('undefined');
    expect(renderOnServer()).toBe(false);
  });

  it('returns the given defaultValue', () => {
    expect(renderOnServer({ defaultValue: true })).toBe(true);
  });
});
