/**
 * @vitest-environment node
 *
 * SSR environment tests - runs in Node.js where window is truly undefined
 */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useBodyScrollLock } from './useBodyScrollLock.ts';

describe('useBodyScrollLock SSR environment', () => {
  it('should be safe on server side rendering', () => {
    expect(typeof window).toBe('undefined');

    // Should not throw during module evaluation
    expect(() => useBodyScrollLock).not.toThrow();
  });

  it('should not throw when imported in SSR', () => {
    // In Node environment, window is undefined
    expect(typeof window).toBe('undefined');

    // Just verify the hook can be called (doesn't actually run without React context)
    expect(typeof useBodyScrollLock).toBe('function');
  });

  it('should render on the server with the enabled option', () => {
    function Drawer() {
      useBodyScrollLock({ enabled: true });
      return createElement('aside', null, 'Drawer content');
    }

    expect(renderToString(createElement(Drawer))).toBe('<aside>Drawer content</aside>');
  });
});
