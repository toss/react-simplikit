import { useCallback, useSyncExternalStore } from 'react';

export type UseMediaQueryOptions = {
  defaultValue?: boolean;
};

/**
 * @description
 * `useMediaQuery` is a React hook that tells whether the document matches a CSS media query.
 * It re-renders only when the result changes, so it is cheaper than comparing the window size on every `resize` event.
 * Use it when the result decides what to render or run, such as a different component per screen size,
 * a touch-only interaction or an animation that respects `prefers-reduced-motion`. For styling alone, prefer CSS.
 *
 * @param {string} query - The media query to match, such as `'(max-width: 768px)'`.
 * @param {UseMediaQueryOptions} [options] - Options for the hook.
 * @param {boolean} [options.defaultValue=false] - The value returned where the query cannot be evaluated: during server-side rendering, during hydration and in environments without `window.matchMedia`.
 *
 * @returns {boolean} `true` if the document currently matches the media query, otherwise `false`.
 *
 * @example
 * <caption>Render a different component per screen size</caption>
 * import { useMediaQuery } from 'react-simplikit';
 *
 * function Menu() {
 *   const isMobile = useMediaQuery('(max-width: 768px)');
 *
 *   return isMobile ? <BottomSheetMenu /> : <DropdownMenu />;
 * }
 *
 * @example
 * <caption>Respect the reduced motion preference</caption>
 * import { useMediaQuery } from 'react-simplikit';
 *
 * function Confetti() {
 *   const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { defaultValue: true });
 *
 *   if (prefersReducedMotion) {
 *     return null;
 *   }
 *
 *   return <ConfettiAnimation />;
 * }
 *
 * @remarks
 * - **SSR safety**: The server and the hydration render both return `defaultValue`, so the markup always matches. The hook switches to the real value right after hydration.
 * - **No flash on later mounts**: A component that mounts after hydration, or in a client-only app, returns the real value from its first render.
 */
export function useMediaQuery(query: string, { defaultValue = false }: UseMediaQueryOptions = {}): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mediaQueryList = getMediaQueryList(query);

      if (mediaQueryList === undefined) {
        return () => {};
      }

      // Safari before 14 has no `addEventListener` on `MediaQueryList`, only the deprecated `addListener`.
      if (typeof mediaQueryList.addEventListener !== 'function') {
        mediaQueryList.addListener(onStoreChange);

        return () => {
          mediaQueryList.removeListener(onStoreChange);
        };
      }

      mediaQueryList.addEventListener('change', onStoreChange);

      return () => {
        mediaQueryList.removeEventListener('change', onStoreChange);
      };
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => getMediaQueryList(query)?.matches ?? defaultValue,
    () => defaultValue
  );
}

function getMediaQueryList(query: string): MediaQueryList | undefined {
  if (typeof window.matchMedia !== 'function') {
    return undefined;
  }

  return window.matchMedia(query);
}
