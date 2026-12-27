/**
 * @vitest-environment node
 */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { useResizeObserver } from './useResizeObserver.ts';

describe('useResizeObserver SSR environment', () => {
  it('renders without touching ResizeObserver or calling onResize', () => {
    const onResize = vi.fn();

    function Component() {
      const ref = useResizeObserver<HTMLDivElement>({ onResize });
      return createElement('div', { ref });
    }

    expect(typeof window).toBe('undefined');
    expect(renderToString(createElement(Component))).toBe('<div></div>');
    expect(onResize).not.toHaveBeenCalled();
  });
});
