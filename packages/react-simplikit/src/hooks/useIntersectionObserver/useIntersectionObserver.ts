import { useMemo } from 'react';

import { usePreservedCallback } from '../usePreservedCallback/index.ts';
import { usePreservedReference } from '../usePreservedReference/index.ts';
import { useRefEffect } from '../useRefEffect/index.ts';

/**
 * @description
 * `useIntersectionObserver` is a React hook that detects whether a specific DOM element is visible on the screen.
 * It uses the `IntersectionObserver` API to execute a callback when the element enters or exits the viewport.
 *
 * @template {HTMLElement} Element - The type of the element being observed.
 * @param {Object} options - The options object. Every key except `onIntersect` is passed to the `IntersectionObserver`.
 * @param {(entry: IntersectionObserverEntry) => void} options.onIntersect - A callback function that is executed when the visibility of the element changes.
 *   You can check `entry.isIntersecting` to determine if the element is in view.
 * @param {Element | Document | null} [options.root] - The element that is used as the viewport for checking visibility of the target.
 * @param {string} [options.rootMargin] - Margin around the root.
 * @param {number | number[]} [options.threshold] - Either a single number or an array of numbers which indicate at what percentage of the target's visibility the observer's callback should be executed.
 *
 * @returns {(element: Element | null) => void} A function to set the element. Attach this function to the `ref` attribute, and `onIntersect` will be executed whenever the element's visibility changes.
 *
 * @example
 * import { useIntersectionObserver } from 'react-simplikit';
 *
 * function Component() {
 *   const ref = useIntersectionObserver<HTMLDivElement>({
 *     onIntersect: entry => {
 *       if (entry.isIntersecting) {
 *         console.log('Element is in view:', entry.target);
 *       } else {
 *         console.log('Element is out of view:', entry.target);
 *       }
 *     },
 *     threshold: 0.5,
 *   });
 *
 *   return <div ref={ref}>Observe me!</div>;
 * }
 */
export function useIntersectionObserver<Element extends HTMLElement>({
  onIntersect,
  ...options
}: IntersectionObserverInit & {
  onIntersect: (entry: IntersectionObserverEntry) => void;
}): (element: Element | null) => void {
  const preservedCallback = usePreservedCallback({ callback: onIntersect });
  const preservedOptions = usePreservedReference(options, { equalityFn: areIntersectionOptionsEqual });

  const observer = useMemo(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    return new IntersectionObserver(entries => {
      preservedCallback(entries[entries.length - 1]);
    }, preservedOptions);
  }, [preservedCallback, preservedOptions]);

  return useRefEffect<Element>(
    element => {
      observer?.observe(element);

      return () => {
        observer?.unobserve(element);
      };
    },
    [preservedCallback, preservedOptions]
  );
}

// `root` is a DOM node: `JSON.stringify` would collapse any node to `"{}"`, so it must be compared by reference.
// `threshold` can be an inline array (e.g. `threshold: [0, 0.5]`) that gets a new reference every render even
// though the values are unchanged, so it needs `JSON.stringify` instead of `===`. `rootMargin` is a plain
// string, so `===` already compares it by value.
function areIntersectionOptionsEqual(a: IntersectionObserverInit, b: IntersectionObserverInit): boolean {
  return (
    a.root === b.root && a.rootMargin === b.rootMargin && JSON.stringify(a.threshold) === JSON.stringify(b.threshold)
  );
}
