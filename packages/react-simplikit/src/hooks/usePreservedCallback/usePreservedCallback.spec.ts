import { createElement, useEffect, useLayoutEffect } from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { usePreservedCallback } from './usePreservedCallback.ts';

describe('usePreservedCallback', () => {
  it('is safe on server side rendering', () => {
    const callback = vi.fn();
    renderHookSSR.serverOnly(() => usePreservedCallback({ callback }));

    expect(callback).not.toHaveBeenCalled();
  });

  it('should return the same callback instance initially', async () => {
    const callback = vi.fn();
    const { result } = await renderHookSSR(() => usePreservedCallback({ callback }));

    const preservedCallback = result.current;

    expect(typeof preservedCallback).toBe('function');
    preservedCallback();
    expect(callback).toHaveBeenCalled();
  });
  it('should always call the latest version of the callback', async () => {
    const initialCallback = vi.fn();
    const updatedCallback = vi.fn();

    const { result, rerender } = await renderHookSSR(({ callback }) => usePreservedCallback({ callback }), {
      initialProps: { callback: initialCallback },
    });

    // Call the preserved callback with the initial callback
    await act(async () => {
      result.current();
    });
    expect(initialCallback).toHaveBeenCalledTimes(1);

    // Update the callback
    rerender({ callback: updatedCallback });

    // Call the preserved callback with the updated callback
    await act(async () => {
      result.current();
    });
    expect(updatedCallback).toHaveBeenCalledTimes(1);
    expect(initialCallback).toHaveBeenCalledTimes(1); // Ensure the old callback is not called again
  });

  it('should call the latest callback from the effects of a child component', () => {
    const seenInEffect: number[] = [];
    const seenInLayoutEffect: number[] = [];

    function Child({ getValue, value }: { getValue: () => number; value: number }) {
      useLayoutEffect(
        function readInLayoutEffect() {
          seenInLayoutEffect.push(getValue());
        },
        [getValue, value]
      );
      useEffect(
        function readInEffect() {
          seenInEffect.push(getValue());
        },
        [getValue, value]
      );
      return null;
    }

    function Parent({ value }: { value: number }) {
      const getValue = usePreservedCallback({ callback: () => value });
      return createElement(Child, { getValue, value });
    }

    const { rerender } = render(createElement(Parent, { value: 1 }));
    rerender(createElement(Parent, { value: 2 }));
    rerender(createElement(Parent, { value: 3 }));

    expect(seenInEffect).toEqual([1, 2, 3]);
    expect(seenInLayoutEffect).toEqual([1, 2, 3]);
  });

  it('should correctly pass arguments to the callback', async () => {
    const callback = vi.fn((a: number, b: number) => a + b);
    const { result } = await renderHookSSR(() => usePreservedCallback({ callback }));

    await act(async () => {
      result.current(2, 3);
    });

    expect(callback).toHaveBeenCalledWith(2, 3);
    expect(callback).toHaveReturnedWith(5);
  });
  it('keeps the same function when a new options object is passed every render', async () => {
    const initialCallback = vi.fn(() => 1);
    const updatedCallback = vi.fn(() => 2);
    const { result, rerender } = await renderHookSSR(({ fn }) => usePreservedCallback({ callback: fn }), {
      initialProps: { fn: initialCallback },
    });

    const firstInstance = result.current;
    rerender({ fn: updatedCallback });

    expect(result.current).toBe(firstInstance);
    expect(result.current()).toBe(2);
    expect(updatedCallback).toHaveBeenCalledTimes(1);
    expect(initialCallback).not.toHaveBeenCalled();
  });

  it('should not create a new function instance unnecessarily', async () => {
    const callback = vi.fn();
    const { result, rerender } = await renderHookSSR(({ callback }) => usePreservedCallback({ callback }), {
      initialProps: { callback },
    });

    const firstInstance = result.current;

    // Rerender with the same callback
    rerender({ callback });

    const secondInstance = result.current;

    expect(firstInstance).toBe(secondInstance);
  });
});
