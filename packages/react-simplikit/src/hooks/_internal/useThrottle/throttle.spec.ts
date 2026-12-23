import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { throttle } from './throttle.ts';

describe('throttle', () => {
  it('should throttle function calls', async () => {
    const func = vi.fn();
    const throttledFunc = throttle(func, 100);

    throttledFunc();
    throttledFunc();
    throttledFunc();

    expect(func).toHaveBeenCalledTimes(1);
  });

  it('should trigger a trailing call as soon as possible', async () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttleMs = 50;

    const throttled = throttle(func, throttleMs);

    throttled();
    throttled();
    expect(func).toBeCalledTimes(1);

    await vi.advanceTimersByTimeAsync(throttleMs + 1);
    expect(func).toBeCalledTimes(2);
  });

  it('should execute the function immediately if not called within the wait time', async () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttleMs = 500;
    const throttledFunc = throttle(func, throttleMs, { edges: ['leading'] });

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(throttleMs / 2);
    expect(func).toHaveBeenCalledTimes(1);

    throttledFunc(); // should be ignored
    expect(func).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(throttleMs / 2 + 1);
    expect(func).toHaveBeenCalledTimes(1);

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(throttleMs / 2 - 1);
    expect(func).toHaveBeenCalledTimes(2);

    throttledFunc(); // should be ignored
    expect(func).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(throttleMs / 2 + 1);
    expect(func).toHaveBeenCalledTimes(2);

    throttledFunc(); // should be executed
    expect(func).toHaveBeenCalledTimes(3);
  });

  it('should call the function with correct arguments', async () => {
    const func = vi.fn();
    const throttleMs = 50;
    const throttledFunc = throttle(func, throttleMs);

    throttledFunc('test', 123);

    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenCalledWith('test', 123);
  });

  it('should not trigger a trailing call when invoked once', async () => {
    const func = vi.fn();
    const throttleMs = 50;

    const throttled = throttle(func, throttleMs);

    throttled();
    expect(func).toBeCalledTimes(1);

    await vi.advanceTimersByTimeAsync(throttleMs + 1);
    expect(func).toBeCalledTimes(1);
  });

  it('should invoke once per window while calls keep coming with trailing edge only', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    for (let i = 1; i <= 10; i++) {
      throttled(i);
      vi.advanceTimersByTime(30);
    }
    expect(func.mock.calls.map(call => call[0])).toEqual([4, 7, 10]);

    vi.advanceTimersByTime(100);
    expect(func.mock.calls.map(call => call[0])).toEqual([4, 7, 10]);

    vi.useRealTimers();
  });

  it('should defer a call after an idle period with trailing edge only', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    throttled('a');
    expect(func).toHaveBeenCalledTimes(0);

    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(400);
    throttled('b');
    expect(func).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(2);
    expect(func).toHaveBeenLastCalledWith('b');

    vi.useRealTimers();
  });

  it('should invoke once per window while calls keep coming with leading edge only', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['leading'] });

    for (let i = 1; i <= 10; i++) {
      throttled(i);
      vi.advanceTimersByTime(30);
    }
    vi.advanceTimersByTime(200);

    expect(func.mock.calls.map(call => call[0])).toEqual([1, 5, 9]);

    vi.useRealTimers();
  });

  it('should forget the pending call on cancel', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    throttled('a');
    throttled.cancel();
    vi.advanceTimersByTime(500);

    throttled('b');
    expect(func).toHaveBeenCalledTimes(0);

    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenLastCalledWith('b');

    vi.useRealTimers();
  });

  it('should never invoke when edges is empty', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: [] });

    throttled('a');
    vi.advanceTimersByTime(100);
    throttled('b');
    vi.advanceTimersByTime(300);

    expect(func).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it('should keep deferring calls after an idle period until the reopened window elapses', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    throttled('a');
    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenLastCalledWith('a');

    vi.advanceTimersByTime(200);
    throttled('b');
    vi.advanceTimersByTime(10);
    throttled('c');
    expect(func).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(2);
    expect(func).toHaveBeenLastCalledWith('c');

    vi.useRealTimers();
  });

  it('should use the actual invocation time, not the call time, as the start of the next window', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    throttled('a');
    vi.advanceTimersByTime(100); // the window ends here, invoking with 'a'
    expect(func).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(50); // 50ms after the invocation above
    throttled('b');

    vi.advanceTimersByTime(49); // 99ms after the invocation
    expect(func).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    expect(func).toHaveBeenCalledTimes(2);
    expect(func).toHaveBeenLastCalledWith('b');

    vi.useRealTimers();
  });

  it('should treat a call exactly throttleMs after the window start as elapsed', () => {
    vi.useFakeTimers();

    const func = vi.fn();
    const throttled = throttle(func, 100, { edges: ['trailing'] });

    throttled('a');
    vi.advanceTimersByTime(50);
    throttled('b');
    vi.advanceTimersByTime(50);
    throttled('c');

    expect(func).toHaveBeenCalledTimes(1);
    expect(func).toHaveBeenLastCalledWith('b');

    vi.advanceTimersByTime(100);
    expect(func).toHaveBeenCalledTimes(2);
    expect(func).toHaveBeenLastCalledWith('c');

    vi.useRealTimers();
  });
});

describe('throttle execution times', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Calls a 100ms throttle with the call time as the argument and returns `[executed at, argument]` pairs. */
  function recordExecutions(callTimes: number[], edges?: Array<'leading' | 'trailing'>) {
    vi.setSystemTime(0);
    const executions: Array<[number, number]> = [];
    const throttled = throttle((calledAt: number) => executions.push([Date.now(), calledAt]), 100, { edges });

    for (const calledAt of callTimes) {
      vi.advanceTimersByTime(calledAt - Date.now());
      throttled(calledAt);
    }
    vi.advanceTimersByTime(1000);

    return executions;
  }

  const continuousCalls = Array.from({ length: 12 }, (_, index) => index * 30);

  it.each([
    {
      name: 'both edges',
      edges: undefined,
      spaced: [
        [0, 0],
        [100, 50],
        [200, 160],
      ],
      continuous: [
        [0, 0],
        [100, 90],
        [200, 180],
        [300, 270],
        [400, 330],
      ],
      paused: [
        [0, 0],
        [100, 50],
        [400, 400],
        [500, 420],
      ],
    },
    {
      name: 'leading edge only',
      edges: ['leading' as const],
      spaced: [
        [0, 0],
        [160, 160],
      ],
      continuous: [
        [0, 0],
        [120, 120],
        [240, 240],
      ],
      paused: [
        [0, 0],
        [400, 400],
      ],
    },
    {
      name: 'trailing edge only',
      edges: ['trailing' as const],
      spaced: [
        [100, 50],
        [200, 160],
      ],
      continuous: [
        [100, 90],
        [200, 180],
        [300, 270],
        [400, 330],
      ],
      paused: [
        [100, 50],
        [500, 420],
      ],
    },
  ])('should run at the window boundaries with $name', ({ edges, spaced, continuous, paused }) => {
    expect(recordExecutions([0, 50, 160], edges)).toEqual(spaced);
    expect(recordExecutions(continuousCalls, edges)).toEqual(continuous);
    expect(recordExecutions([0, 50, 400, 420], edges)).toEqual(paused);
  });

  it('should drop the waiting call and close the window on cancel', () => {
    const func = vi.fn();
    const throttled = throttle(func, 100);

    throttled('a');
    throttled('b');
    throttled.cancel();
    throttled('c');
    expect(func.mock.calls).toEqual([['a'], ['c']]);

    vi.advanceTimersByTime(1000);
    expect(func).toHaveBeenCalledTimes(2);
  });

  it('should run a call made from inside the callback at the end of the window', () => {
    const executions: Array<[number, number]> = [];
    const throttled = throttle((depth: number) => {
      executions.push([Date.now(), depth]);
      if (depth < 2) {
        throttled(depth + 1);
      }
    }, 100);

    throttled(0);
    vi.advanceTimersByTime(1000);

    expect(executions).toEqual([
      [0, 0],
      [100, 1],
      [200, 2],
    ]);
  });

  it('should keep the window open when the callback throws', () => {
    const func = vi.fn((value: string) => {
      if (value === 'a') {
        throw new Error('failed');
      }
    });
    const throttled = throttle(func, 100);

    expect(() => throttled('a')).toThrow('failed');
    throttled('b');
    expect(func.mock.calls).toEqual([['a']]);

    vi.advanceTimersByTime(1000);
    expect(func.mock.calls).toEqual([['a'], ['b']]);
  });

  it.each([{ edges: ['leading' as const] }, { edges: ['leading' as const, 'trailing' as const] }])(
    'should run a call right away when the window has elapsed but its timer is late with $edges',
    ({ edges }) => {
      const func = vi.fn();
      const throttled = throttle(func, 100, { edges });

      throttled('a');
      throttled('b');
      vi.advanceTimersByTime(50);
      // The clock moves on without running timers, like a blocked main thread.
      vi.setSystemTime(300);
      throttled('c');
      expect(func.mock.calls).toEqual([['a'], ['c']]);

      // The late timer of the first window must not end the new one.
      vi.advanceTimersByTime(60);
      throttled('d');
      expect(func.mock.calls).toEqual([['a'], ['c']]);
    }
  );

  it('should not run the waiting call after a newer call ran in its place', () => {
    const func = vi.fn();
    const throttled = throttle(func, 100);

    throttled('a');
    throttled('b');
    vi.setSystemTime(300);
    throttled('c');
    vi.advanceTimersByTime(1000);

    expect(func.mock.calls).toEqual([['a'], ['c']]);
  });
});
