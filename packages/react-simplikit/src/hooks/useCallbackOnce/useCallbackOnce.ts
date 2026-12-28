import { DependencyList, useInsertionEffect, useRef } from 'react';

import type { CallerTypedArgs } from '../../_internal/types.ts';
import { usePreservedCallback } from '../usePreservedCallback/index.ts';

/**
 * @description
 * `useCallbackOnce` is a React hook that runs a callback only once until `deps` change, no matter how many times the returned function is called.
 *  This is useful for one-time operations that should not be repeated, even if the component re-renders.
 *  In v0 this hook was named `useCallbackOncePerRender`. The old name still works but is deprecated.
 *
 * @template {(...args: any[]) => void} F - The type of the callback function.
 * @param {F} callback - The callback function to be executed once. It receives the arguments passed to the returned function.
 * @param {DependencyList} deps - Dependencies array. When it changes, the returned function can run the callback once more.
 *
 * @returns {(...args: Parameters<F>) => void} A function whose reference never changes. It runs the callback only once until `deps` change.
 *
 * @example
 * import { useCallbackOnce } from 'react-simplikit';
 *
 * function Component() {
 *   const handleOneTimeEvent = useCallbackOnce(() => {
 *     console.log('This will only run once');
 *   }, []);
 *
 *   return <button onClick={handleOneTimeEvent}>Click me</button>;
 * }
 *
 * @example
 * // With dependencies
 * function TrackingComponent({ userId }: { userId: string }) {
 *   const trackUserVisit = useCallbackOnce(() => {
 *     analytics.trackVisit(userId);
 *   }, [userId]);
 *
 *   useEffect(() => {
 *     trackUserVisit();
 *   }, [trackUserVisit, userId]);
 *
 *   return <div>User page</div>;
 * }
 */
export function useCallbackOnce<F extends (...args: CallerTypedArgs) => void>(callback: F, deps: DependencyList) {
  const hasFired = useRef(false);

  useInsertionEffect(function resetHasFired() {
    hasFired.current = false;
  }, deps);

  return usePreservedCallback({
    callback: (...args: Parameters<F>) => {
      if (hasFired.current) {
        return;
      }

      // Set before the call, so a call made while the callback is running does not run it again.
      hasFired.current = true;

      try {
        callback(...args);
      } catch (error) {
        hasFired.current = false;
        throw error;
      }
    },
  });
}
