import { Dispatch, SetStateAction } from 'react';
import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useThrottledState } from './useThrottledState.ts';

function actions<T>(result: { current: [T, Dispatch<SetStateAction<T>>] }) {
  function getValue() {
    return result.current[0];
  }

  function setValue(value: SetStateAction<T>) {
    act(() => {
      result.current[1](value);
    });
  }

  return { getValue, setValue };
}

describe('useThrottledState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('is safe on server side rendering', () => {
    const result = renderHookSSR.serverOnly(() => useThrottledState('a', { throttleMs: 100 }));

    expect(result.current[0]).toBe('a');
  });

  it('should return the initial value', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100 }));
    const { getValue } = actions(result);
    expect(getValue()).toBe('a');
  });

  it('should skip the leading edge when leading is false', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100, leading: false }));
    const { getValue, setValue } = actions(result);

    setValue('b');
    expect(getValue()).toBe('a');

    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(getValue()).toBe('a');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(getValue()).toBe('b');
  });

  it('should throttle continuous state updates', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100 }));
    const { getValue, setValue } = actions(result);

    setValue('b');
    expect(getValue()).toBe('b');

    act(() => vi.advanceTimersByTime(40));
    setValue('c');
    expect(getValue()).toBe('b');

    act(() => vi.advanceTimersByTime(40));
    setValue('d');
    expect(getValue()).toBe('b');

    act(() => vi.advanceTimersByTime(40));
    expect(getValue()).toBe('d');

    setValue('e');
    expect(getValue()).toBe('d');

    act(() => vi.advanceTimersByTime(80));
    expect(getValue()).toBe('e');
  });

  it('should update on leading and trailing edges by default throttle options', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100 }));
    const { getValue, setValue } = actions(result);

    setValue('b');
    expect(getValue()).toBe('b');

    act(() => {
      vi.advanceTimersByTime(50);
    });
    setValue('c');

    act(() => {
      vi.advanceTimersByTime(49);
    });
    expect(getValue()).toBe('b');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(getValue()).toBe('c');
  });

  it('should skip the trailing edge when trailing is false', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100, leading: true, trailing: false }));
    const { getValue, setValue } = actions(result);

    setValue('b');
    expect(getValue()).toBe('b');

    act(() => {
      vi.advanceTimersByTime(50);
    });
    setValue('c');
    expect(getValue()).toBe('b');

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(getValue()).toBe('b');

    setValue('d');
    expect(getValue()).toBe('d');
  });

  it('should not update when both edges are disabled', () => {
    const { result } = renderHookSSR(() =>
      useThrottledState('a', { throttleMs: 100, leading: false, trailing: false })
    );
    const { getValue, setValue } = actions(result);

    setValue('b');
    expect(getValue()).toBe('a');

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(getValue()).toBe('a');
  });

  it('should discard a pending value when returning to the current state', () => {
    const valueLog: string[] = [];
    const { result } = renderHookSSR(() => {
      const state = useThrottledState('a', { throttleMs: 100, leading: false });
      valueLog.push(state[0]);
      return state;
    });
    const { getValue, setValue } = actions(result);

    setValue('b');
    act(() => {
      vi.advanceTimersByTime(50);
    });
    setValue('a');

    act(() => {
      vi.advanceTimersByTime(50);
    });
    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(getValue()).toBe('a');
    expect(valueLog).not.toContain('b');
  });

  it('should support updater functions followed by direct value updates', () => {
    const { result } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100 }));
    const { getValue, setValue } = actions(result);

    setValue(prev => prev + 'b');
    expect(getValue()).toBe('ab');

    act(() => vi.advanceTimersByTime(50));
    setValue('c');
    expect(getValue()).toBe('ab');

    act(() => vi.advanceTimersByTime(100));
    expect(getValue()).toBe('c');
  });

  it('should apply only the last updater function during continuous updates when leading is false', () => {
    const { result } = renderHookSSR(() => useThrottledState('z', { throttleMs: 100, leading: false }));
    const { getValue, setValue } = actions(result);

    setValue(prev => prev + 'b');
    act(() => vi.advanceTimersByTime(99));
    expect(getValue()).toBe('z');

    setValue(prev => prev + 'c');
    act(() => vi.advanceTimersByTime(100));
    expect(getValue()).toBe('zc');
  });

  it('should apply a direct value after an updater without a render in between', () => {
    const { result } = renderHookSSR(() => useThrottledState(0, { throttleMs: 100, leading: true }));
    const { getValue, setValue } = actions(result);

    act(() => {
      setValue(prev => prev + 1);
      setValue(0);
      vi.advanceTimersByTime(100);
    });

    expect(getValue()).toBe(0);
  });

  it('should store a function initial value without calling it', () => {
    const fn = vi.fn(() => 'result');
    const { result } = renderHookSSR(() => useThrottledState(fn, { throttleMs: 100 }));

    expect(result.current[0]).toBe(fn);
    expect(fn).not.toHaveBeenCalled();
  });

  it('should store a function update without calling it', () => {
    const initialFn = () => 'initial';
    const nextFn = vi.fn(() => 'next');
    const { result } = renderHookSSR(() => useThrottledState(initialFn, { throttleMs: 100 }));

    const { getValue, setValue } = actions(result);

    setValue(() => nextFn);

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(getValue()).toBe(nextFn);
    expect(nextFn).not.toHaveBeenCalled();
  });

  it('should reset throttling when throttleMs changes', () => {
    const { result, rerender } = renderHookSSR(
      ({ throttleMs }) => useThrottledState('a', { throttleMs, leading: false }),
      {
        initialProps: { throttleMs: 100 },
      }
    );
    const { getValue, setValue } = actions(result);

    setValue('b');
    rerender({ throttleMs: 200 });
    act(() => vi.advanceTimersByTime(200));
    expect(getValue()).toBe('a');

    setValue('c');
    act(() => vi.advanceTimersByTime(199));
    expect(getValue()).toBe('a');
    act(() => vi.advanceTimersByTime(1));
    expect(getValue()).toBe('c');
  });

  it('should reset throttling when throttle options changes', () => {
    const { result, rerender } = renderHookSSR(({ leading }) => useThrottledState('a', { throttleMs: 100, leading }), {
      initialProps: { leading: false },
    });
    const { getValue, setValue } = actions(result);

    setValue('b');
    rerender({ leading: true });
    act(() => vi.advanceTimersByTime(100));
    expect(getValue()).toBe('a');

    setValue('c');
    expect(getValue()).toBe('c');
  });

  it('should cancel pending updates on unmount', () => {
    const { result, unmount } = renderHookSSR(() => useThrottledState('a', { throttleMs: 100, leading: false }));
    const { setValue } = actions(result);

    setValue('b');
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
