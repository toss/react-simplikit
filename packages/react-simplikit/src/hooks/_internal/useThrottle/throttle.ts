// Simplified version of https://github.com/toss/es-toolkit/blob/main/src/function/throttle.ts

import type { CallerTypedArgs } from '../../../_internal/types.ts';

type ThrottleOptions = {
  /**
   * An optional array specifying whether the function should be invoked on the leading edge, trailing edge, or both.
   * If `edges` includes "leading", the function will be invoked at the start of the delay period.
   * If `edges` includes "trailing", the function will be invoked at the end of the delay period.
   * If both "leading" and "trailing" are included, the function will be invoked at both the start and end of the delay period.
   * @default ["leading", "trailing"]
   */
  edges?: Array<'leading' | 'trailing'>;
};

type ThrottledFunction<F extends (...args: CallerTypedArgs) => void> = {
  (...args: Parameters<F>): void;
  cancel: () => void;
};

export function throttle<F extends (...args: CallerTypedArgs) => void>(
  func: F,
  throttleMs: number,
  { edges = ['leading', 'trailing'] }: ThrottleOptions = {}
): ThrottledFunction<F> {
  const leading = edges.includes('leading');
  const trailing = edges.includes('trailing');

  // Set while a window is open.
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let windowOpenedAt = 0;
  // Runs the latest call that is waiting for the window to end.
  let invokePending: (() => void) | undefined;

  const openWindow = () => {
    clearTimeout(timeoutId);
    windowOpenedAt = Date.now();
    timeoutId = setTimeout(onWindowEnd, throttleMs);
  };

  const onWindowEnd = () => {
    timeoutId = undefined;

    if (invokePending !== undefined) {
      const invoke = invokePending;
      invokePending = undefined;
      openWindow();
      invoke();
    }
  };

  const throttled = function (this: ThisParameterType<F>, ...args: Parameters<F>) {
    // The timer can fire late, for example when the main thread is busy. es-toolkit only waits for the timer,
    // which drops leading-only calls made after the window has already elapsed.
    const isWindowElapsed = timeoutId === undefined || Date.now() - windowOpenedAt >= throttleMs;

    if (leading && isWindowElapsed) {
      invokePending = undefined;
      openWindow();
      func.apply(this, args);
      return;
    }

    if (timeoutId === undefined) {
      openWindow();
    }

    if (trailing) {
      invokePending = () => func.apply(this, args);
    }
  };

  throttled.cancel = () => {
    clearTimeout(timeoutId);
    timeoutId = undefined;
    invokePending = undefined;
  };

  return throttled;
}
