import { useEffect } from 'react';

import { usePreservedCallback } from '../usePreservedCallback/index.ts';

type Options = {
  onChange: (visibilityState: 'visible' | 'hidden') => void;
  immediate?: boolean;
};

/**
 * @description
 * `usePageVisibilityEffect` is a React hook that listens to changes in the document's visibility state and triggers a callback.
 * In v0 this hook was named `useVisibilityEvent`. The old name still works but is deprecated.
 *
 * @see `usePageVisibility` returns the visibility as state instead of running a callback.
 *
 * @param {object} options - Configuration for the hook.
 * @param {(visibilityState: 'visible' | 'hidden') => void} options.onChange - A function to be called
 * when the visibility state changes. It receives the current visibility state ('visible' or 'hidden') as an argument.
 * @param {boolean} [options.immediate=false] - If true, `onChange` is invoked immediately upon mounting
 * with the current visibility state.
 *
 * @example
 * import { usePageVisibilityEffect } from 'react-simplikit';
 *
 * function Component() {
 *   usePageVisibilityEffect({
 *     onChange: visibilityState => {
 *       console.log(`Document is now ${visibilityState}`);
 *     },
 *   });
 *
 *   return <p>Check the console for visibility changes.</p>;
 * }
 */

export function usePageVisibilityEffect({ onChange, immediate = false }: Options) {
  const handleVisibilityChange = usePreservedCallback({
    callback: () => {
      onChange(document.visibilityState);
    },
  });

  useEffect(
    function subscribeVisibilityChange() {
      if (immediate) {
        handleVisibilityChange();
      }

      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    },
    [handleVisibilityChange, immediate]
  );
}
