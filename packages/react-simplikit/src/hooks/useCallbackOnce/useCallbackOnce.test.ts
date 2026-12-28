/* eslint-disable @typescript-eslint/no-explicit-any */
import { createElement, DependencyList, useEffect, useLayoutEffect } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useCallbackOnce } from './useCallbackOnce.ts';
import { useCallbackOncePerRender } from './useCallbackOncePerRender.ts';

function useCaller(callback: (...args: any) => any, deps: DependencyList) {
  useEffect(() => {
    callback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

describe('useCallbackOnce', () => {
  it('is safe on server side rendering', () => {
    const mockFn = vi.fn();
    renderHookSSR.serverOnly(() => useCallbackOnce(mockFn, []));
  });

  it('should execute callback only once', async () => {
    const mockFn = vi.fn();
    const { rerender } = await renderHookSSR(({ effect }) => useCaller(useCallbackOnce(mockFn, []), [effect]), {
      initialProps: { effect: 0 },
    });

    rerender({ effect: 1 });
    rerender({ effect: 2 });
    rerender({ effect: 3 });

    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should reset and execute again when dependencies change', async () => {
    const mockFn = vi.fn();
    const { rerender } = await renderHookSSR(
      ({ effect, call }) => useCaller(useCallbackOnce(mockFn, [call]), [effect, call]),
      {
        initialProps: { effect: 0, call: 0 },
      }
    );
    rerender({ effect: 1, call: 0 });
    rerender({ effect: 2, call: 0 });
    expect(mockFn).toHaveBeenCalledTimes(1);

    rerender({ effect: 2, call: 1 });
    rerender({ effect: 3, call: 1 });
    rerender({ effect: 4, call: 1 });
    expect(mockFn).toHaveBeenCalledTimes(2);
  });

  it('should pass arguments to callback', async () => {
    const mockFn = vi.fn();
    const { result } = await renderHookSSR(() => useCallbackOnce(mockFn, []));
    result.current('test', 123);
    expect(mockFn).toHaveBeenCalledWith('test', 123);
  });

  it('should execute once per dependencies when a layout effect calls it', () => {
    const mockFn = vi.fn();
    const { rerender } = renderHookSSR(
      ({ id, tick }) => {
        const callOnce = useCallbackOnce(mockFn, [id]);

        useLayoutEffect(() => {
          callOnce(id);
        }, [callOnce, id, tick]);
      },
      { initialProps: { id: 'a', tick: 0 } }
    );

    rerender({ id: 'a', tick: 1 });
    expect(mockFn).toHaveBeenCalledTimes(1);

    rerender({ id: 'b', tick: 1 });
    expect(mockFn).toHaveBeenCalledTimes(2);
    expect(mockFn).toHaveBeenLastCalledWith('b');
  });

  it('should execute once per dependencies when the effect of a child component calls it', () => {
    const mockFn = vi.fn();

    function Child({ id, tick, onVisit }: { id: string; tick: number; onVisit: (id: string) => void }) {
      useEffect(() => {
        onVisit(id);
      }, [id, tick, onVisit]);

      return null;
    }

    function Parent({ id, tick }: { id: string; tick: number }) {
      const callOnce = useCallbackOnce(mockFn, [id]);

      return createElement(Child, { id, tick, onVisit: callOnce });
    }

    const { rerender } = render(createElement(Parent, { id: 'a', tick: 0 }));

    rerender(createElement(Parent, { id: 'a', tick: 1 }));
    expect(mockFn).toHaveBeenCalledTimes(1);

    rerender(createElement(Parent, { id: 'b', tick: 1 }));
    expect(mockFn).toHaveBeenCalledTimes(2);
    expect(mockFn).toHaveBeenLastCalledWith('b');
  });

  it('should not execute again when the callback calls the returned function', () => {
    const calls: number[] = [];
    const { result } = renderHookSSR(() => {
      const callOnce: (depth: number) => void = useCallbackOnce((depth: number) => {
        calls.push(depth);

        if (depth < 3) {
          callOnce(depth + 1);
        }
      }, []);

      return callOnce;
    });

    result.current(1);

    expect(calls).toEqual([1]);
  });

  it('should allow another call when the callback throws', () => {
    const mockFn = vi.fn().mockImplementationOnce(() => {
      throw new Error('failed');
    });
    const { result } = renderHookSSR(() => useCallbackOnce(mockFn, []));

    expect(() => result.current()).toThrow('failed');
    result.current();
    result.current();

    expect(mockFn).toHaveBeenCalledTimes(2);
  });

  it('is also exported under the deprecated name useCallbackOncePerRender', () => {
    expect(useCallbackOncePerRender).toBe(useCallbackOnce);
  });
});
