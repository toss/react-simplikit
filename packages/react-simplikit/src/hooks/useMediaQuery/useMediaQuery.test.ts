import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useMediaQuery } from './useMediaQuery.ts';

type Listener = () => void;

function mockMatchMedia(initialMatches: Record<string, boolean> = {}, { legacy = false } = {}) {
  const matches = new Map(Object.entries(initialMatches));
  const listeners = new Map<string, Set<Listener>>();

  function getListeners(query: string) {
    if (!listeners.has(query)) {
      listeners.set(query, new Set());
    }

    return listeners.get(query)!;
  }

  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return matches.get(query) ?? false;
      },
      media: query,
      ...(legacy
        ? {
            addListener: (listener: Listener) => getListeners(query).add(listener),
            removeListener: (listener: Listener) => getListeners(query).delete(listener),
          }
        : {
            addEventListener: (_type: string, listener: Listener) => getListeners(query).add(listener),
            removeEventListener: (_type: string, listener: Listener) => getListeners(query).delete(listener),
          }),
    }))
  );

  return {
    setMatches(query: string, value: boolean) {
      matches.set(query, value);
      getListeners(query).forEach(listener => listener());
    },
    listenerCount: (query: string) => getListeners(query).size,
  };
}

const MOBILE = '(max-width: 768px)';
const DARK = '(prefers-color-scheme: dark)';

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('server side rendering', () => {
    it('returns false by default', () => {
      const result = renderHookSSR.serverOnly(() => useMediaQuery(MOBILE));

      expect(result.current).toBe(false);
    });

    it('returns the given defaultValue', () => {
      const result = renderHookSSR.serverOnly(() => useMediaQuery(MOBILE, { defaultValue: true }));

      expect(result.current).toBe(true);
    });

    it('returns defaultValue while hydrating, then the real value', () => {
      mockMatchMedia({ [MOBILE]: true });
      const renders: boolean[] = [];

      const { result, onRecoverableError } = renderHookSSR.hydrated(() => {
        const matches = useMediaQuery(MOBILE);
        renders.push(matches);
        return matches;
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(renders.slice(0, 2)).toEqual([false, false]);
      expect(result.current).toBe(true);
    });
  });

  describe('browser environment', () => {
    let media: ReturnType<typeof mockMatchMedia>;

    beforeEach(() => {
      media = mockMatchMedia({ [MOBILE]: true, [DARK]: false });
    });

    it('returns true from the first render when the query matches', () => {
      const renders: boolean[] = [];

      renderHook(() => {
        const matches = useMediaQuery(MOBILE, { defaultValue: false });
        renders.push(matches);
        return matches;
      });

      expect(renders[0]).toBe(true);
    });

    it('returns false when the query does not match', () => {
      const { result } = renderHook(() => useMediaQuery(DARK, { defaultValue: true }));

      expect(result.current).toBe(false);
    });

    it('updates when the match result changes', () => {
      const { result } = renderHook(() => useMediaQuery(DARK));

      act(() => media.setMatches(DARK, true));
      expect(result.current).toBe(true);

      act(() => media.setMatches(DARK, false));
      expect(result.current).toBe(false);
    });

    it('subscribes to the new query when the query changes', () => {
      const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
        initialProps: { query: MOBILE },
      });

      expect(result.current).toBe(true);

      rerender({ query: DARK });

      expect(result.current).toBe(false);
      expect(media.listenerCount(MOBILE)).toBe(0);
      expect(media.listenerCount(DARK)).toBe(1);

      act(() => media.setMatches(DARK, true));
      expect(result.current).toBe(true);
    });

    it('removes the listener on unmount', () => {
      const { unmount } = renderHook(() => useMediaQuery(MOBILE));

      expect(media.listenerCount(MOBILE)).toBe(1);

      unmount();

      expect(media.listenerCount(MOBILE)).toBe(0);
    });
  });

  describe('with a MediaQueryList that only has addListener', () => {
    it('updates on change and removes the listener on unmount', () => {
      const media = mockMatchMedia({ [MOBILE]: false }, { legacy: true });
      const { result, unmount } = renderHook(() => useMediaQuery(MOBILE));

      expect(result.current).toBe(false);
      expect(media.listenerCount(MOBILE)).toBe(1);

      act(() => media.setMatches(MOBILE, true));
      expect(result.current).toBe(true);

      unmount();

      expect(media.listenerCount(MOBILE)).toBe(0);
    });
  });

  describe('without window.matchMedia', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', undefined);
    });

    it('returns false by default', () => {
      const { result, unmount } = renderHook(() => useMediaQuery(MOBILE));

      expect(result.current).toBe(false);
      expect(() => unmount()).not.toThrow();
    });

    it('returns the given defaultValue', () => {
      const { result } = renderHook(() => useMediaQuery(MOBILE, { defaultValue: true }));

      expect(result.current).toBe(true);
    });
  });
});
