/**
 * @vitest-environment node
 */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { useCopyToClipboard } from './useCopyToClipboard.ts';

describe('useCopyToClipboard SSR environment', () => {
  it('renders with isCopied false without touching navigator or document', () => {
    let isCopied: boolean | undefined;

    function Component() {
      isCopied = useCopyToClipboard().isCopied;
      return null;
    }

    expect(typeof document).toBe('undefined');
    renderToString(createElement(Component));

    expect(isCopied).toBe(false);
  });
});
