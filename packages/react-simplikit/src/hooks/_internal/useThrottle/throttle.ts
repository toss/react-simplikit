// Simplified version of https://github.com/toss/es-toolkit/blob/main/packages/es-toolkit/src/function/throttle.ts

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

  let pendingThis: ThisParameterType<F> | undefined = undefined;
  let pendingArgs: Parameters<F> | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const openWindow = () => {
    timeoutId = setTimeout(onWindowEnd, throttleMs);
  };

  const invoke = (thisArg: ThisParameterType<F> | undefined, args: Parameters<F>) => {
    openWindow();
    func.apply(thisArg, args);
  };

  const onWindowEnd = () => {
    timeoutId = null;

    if (pendingArgs === null) {
      return;
    }

    const thisArg = pendingThis;
    const args = pendingArgs;

    pendingThis = undefined;
    pendingArgs = null;
    invoke(thisArg, args);
  };

  const throttled = function (this: ThisParameterType<F>, ...args: Parameters<F>) {
    if (timeoutId === null) {
      if (leading) {
        invoke(this, args);
        return;
      }

      openWindow();
    }

    if (trailing) {
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      pendingThis = this;
      pendingArgs = args;
    }
  };

  throttled.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    pendingThis = undefined;
    pendingArgs = null;
  };

  return throttled;
}
